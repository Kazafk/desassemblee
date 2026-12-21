"""
Construit les matrices de votes du Sénat, par année civile, à partir de
l'open data officiel du Sénat (data.senat.fr, licence ouverte).

Deux bases, régénérées chaque nuit par le Sénat :
  - DOSLEG (dosleg.zip) : tables `scr` (un scrutin public par ligne) et
    `votsen` (le vote de chaque sénateur à chaque scrutin) ;
  - Sénateurs (export_sens.zip) : table `memgrppol` (appartenance de chaque
    sénateur à un groupe politique, avec dates de début et de fin).

Les deux sont des dumps PostgreSQL en texte : on lit directement les blocs
`COPY ... FROM stdin`, sans serveur PostgreSQL.

Le Sénat ne publie pas de décompte par groupe : on le reconstruit en
rattachant chaque vote au groupe du sénateur à la date du scrutin, puis on
agrège comme pour l'Assemblée (fetch_an_archives.py) : +1 / -1 / 0 avec un
seuil de majorité à ±0,3.

Sorties : data/raw/senat/annee_{AAAA}_vote_matrix.json
          data/raw/senat/annee_{AAAA}_scrutin_types.json
          (lues par compute_scores.py --chambre senat)
Toutes les années sont reconstruites à chaque run : les dumps sont
téléchargés en entier de toute façon (~25 Mo), et le calcul prend moins
d'une minute.
"""
import io
import json
import sys
import time
import zipfile
from collections import defaultdict
from pathlib import Path

import requests

sys.path.insert(0, str(Path(__file__).parent))
from common import ROOT, SENAT_FIRST_YEAR

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

RAW_DIR = ROOT / "data" / "raw" / "senat"

DOSLEG_URL = "https://data.senat.fr/data/dosleg/dosleg.zip"
SENATEURS_URL = "https://data.senat.fr/data/senateurs/export_sens.zip"

# posvotcod de la table votsen (table posvot de DOSLEG)
POSITIONS = {"1": "pour", "2": "contre", "3": "abstention"}   # "4" = non-votant, ignoré

# Le Sénat ne publie pas de type de scrutin (l'AN a SPO/SPS/MOC...).
# On le déduit de l'intitulé, qui commence toujours par « sur ... ».
TYPE_ENSEMBLE = "ENS"     # vote sur l'ensemble d'un texte
TYPE_MOTION = "MOT"       # motion (question préalable, irrecevabilité, renvoi...)
TYPE_DECLARATION = "DEC"  # déclaration du Gouvernement (art. 50-1 de la Constitution)
TYPE_ORDINAIRE = "ORD"    # amendement, article, sous-amendement...

# Un groupe qui n'a voté qu'une partie de l'année (créé ou dissous en cours
# d'année : Écologiste en 2017, GEST en 2020...) est retiré de la matrice de
# cette année : ses scrutins manquants seraient imputés à la médiane et
# fausseraient sa position.
MIN_PRESENCE = 0.5


def download(url: str, dest: Path, tries: int = 4) -> Path:
    """Télécharge un fichier, avec quelques nouvelles tentatives sur erreur réseau."""
    for attempt in range(1, tries + 1):
        try:
            print(f"  Téléchargement {url.rsplit('/', 1)[-1]} (essai {attempt})...")
            r = requests.get(url, timeout=300)
            r.raise_for_status()
            dest.write_bytes(r.content)
            print(f"  {len(r.content) / 1024 / 1024:.1f} Mo enregistrés")
            return dest
        except (requests.RequestException, OSError) as exc:
            if attempt == tries:
                raise
            wait = 5 * 2 ** (attempt - 1)
            print(f"  Échec ({exc.__class__.__name__}), nouvel essai dans {wait} s")
            time.sleep(wait)
    return dest


def clean_text(value: str) -> str:
    """Les intitulés contiennent des caractères Windows-1252 isolés (apostrophe \\x92...)."""
    return (value.replace("\x92", "’").replace("\x96", "–").replace("\x9c", "œ")
                 .replace("\x80", "€").replace("\x85", "…"))


def iter_copy_rows(lines, tables: set[str]):
    """
    Parcourt un dump PostgreSQL texte et produit (table, [colonnes]) pour
    chaque ligne des blocs `COPY <table> (...) FROM stdin;` demandés.
    \\N (NULL) devient None.
    """
    current = None
    for line in lines:
        if current is not None:
            if line.startswith("\\."):
                current = None
                continue
            row = line.rstrip("\n").split("\t")
            yield current, [None if v == "\\N" else v for v in row]
        elif line.startswith("COPY "):
            name = line.split()[1]
            if name in tables:
                current = name


def read_dump(zip_path: Path, tables: set[str]) -> dict[str, list[list]]:
    """Lit les tables demandées dans le premier .sql d'une archive zip."""
    out: dict[str, list[list]] = {t: [] for t in tables}
    with zipfile.ZipFile(zip_path) as zf:
        sql_name = next(n for n in zf.namelist() if n.endswith(".sql"))
        with zf.open(sql_name) as raw:
            text = io.TextIOWrapper(raw, encoding="utf-8", errors="replace")
            for table, row in iter_copy_rows(text, tables):
                out[table].append(row)
    return out


def classify_scrutin(intitule: str) -> str:
    """Type de scrutin déduit de l'intitulé (voir TYPE_*)."""
    t = clean_text(intitule or "").lower().replace("’", "'")
    if t.startswith("sur l'ensemble"):
        return TYPE_ENSEMBLE
    if t.startswith("sur la motion") or t.startswith("sur les motions"):
        return TYPE_MOTION
    if "déclaration du gouvernement" in t[:80]:
        return TYPE_DECLARATION
    return TYPE_ORDINAIRE


def build_memberships(memgrppol_rows: list[list]) -> dict[str, list[tuple[str, str, str]]]:
    """
    {senmat: [(debut, fin, code_groupe)]} à partir de la table memgrppol
    (colonnes : memgrppolid, grppolcod, typapppolcod, datdeb, datfin, ..., senmat en 11e).
    Dates au format AAAA-MM-JJ ; bornes absentes = ouvertes.
    """
    members: dict[str, list[tuple[str, str, str]]] = defaultdict(list)
    for r in memgrppol_rows:
        grp, debut, fin, senmat = r[1], r[3], r[4], r[10]
        members[senmat.strip()].append((
            (debut or "1900-01-01")[:10],
            (fin or "2100-01-01")[:10],
            grp,
        ))
    return dict(members)


def group_at(members: dict, senmat: str, day: str) -> str | None:
    """Groupe du sénateur à une date (AAAA-MM-JJ), None s'il n'en a pas."""
    for debut, fin, grp in members.get(senmat.strip(), ()):
        if debut <= day <= fin:
            return grp
    return None


def build_matrices(scr_rows: list[list], votsen_rows: list[list], members: dict,
                   first_year: int = SENAT_FIRST_YEAR) -> tuple[dict, dict, dict]:
    """
    Retourne ({année: {groupe: {clé: +1|-1|0}}}, {année: {clé: type}}, stats).
    Clé de scrutin : "sesann-scrnum|AAAA-MM-JJ" (même forme "x|date" que l'AN,
    dont compute_scores.py extrait l'année après le |).
    """
    scrutins: dict[tuple[str, str], tuple[str, str]] = {}
    for r in scr_rows:
        sesann, scrnum, intitule, date = r[0], r[1], r[3], r[4]
        if not date or int(date[:4]) < first_year:
            continue
        scrutins[(sesann, scrnum)] = (date[:10], classify_scrutin(intitule))

    counts: dict[tuple[str, str], dict[str, list[int]]] = defaultdict(lambda: defaultdict(lambda: [0, 0, 0]))
    stats = {"votes": 0, "sans_groupe": 0}
    for r in votsen_rows:
        key = (r[0], r[1])
        if key not in scrutins:
            continue
        pos = r[3]
        if pos not in POSITIONS:
            continue
        grp = group_at(members, r[2], scrutins[key][0])
        if grp is None:
            stats["sans_groupe"] += 1
            continue
        counts[key][grp][int(pos) - 1] += 1
        stats["votes"] += 1

    matrices: dict[int, dict[str, dict[str, int]]] = defaultdict(lambda: defaultdict(dict))
    types: dict[int, dict[str, str]] = defaultdict(dict)
    for (sesann, scrnum), groups in counts.items():
        date, kind = scrutins[(sesann, scrnum)]
        year = int(date[:4])
        key = f"{sesann}-{scrnum}|{date}"
        types[year][key] = kind
        for grp, (pour, contre, abst) in groups.items():
            exprimes = pour + contre + abst
            if exprimes == 0:
                continue
            avg = (pour - contre) / exprimes
            matrices[year][grp.lower()][key] = 1 if avg > 0.3 else (-1 if avg < -0.3 else 0)

    stats["retires"] = {}
    result: dict[int, dict[str, dict[str, int]]] = {}
    for year, groups in matrices.items():
        n = len(types[year])
        kept = {g: v for g, v in groups.items() if len(v) >= MIN_PRESENCE * n}
        removed = sorted(set(groups) - set(kept))
        if removed:
            stats["retires"][year] = removed
        result[year] = kept

    return (result, dict(types), stats)


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    print("--- Base DOSLEG (scrutins et votes) ---")
    dosleg = read_dump(download(DOSLEG_URL, RAW_DIR / "dosleg.zip"), {"scr", "votsen"})
    print(f"  {len(dosleg['scr'])} scrutins, {len(dosleg['votsen'])} votes individuels")

    print("--- Base Sénateurs (groupes politiques) ---")
    sens = read_dump(download(SENATEURS_URL, RAW_DIR / "export_sens.zip"), {"memgrppol"})
    members = build_memberships(sens["memgrppol"])
    print(f"  {len(members)} sénateurs avec un historique de groupe")

    matrices, types, stats = build_matrices(dosleg["scr"], dosleg["votsen"], members)
    print(f"  {stats['votes']} votes rattachés à un groupe, {stats['sans_groupe']} sans groupe (ignorés)")
    for year, removed in sorted(stats["retires"].items()):
        print(f"  {year} : groupes présents à moins de {MIN_PRESENCE:.0%} des scrutins, retirés : {removed}")

    for year in sorted(matrices):
        (RAW_DIR / f"annee_{year}_vote_matrix.json").write_text(
            json.dumps(matrices[year], ensure_ascii=False, sort_keys=True), encoding="utf-8")
        (RAW_DIR / f"annee_{year}_scrutin_types.json").write_text(
            json.dumps(types[year], ensure_ascii=False, sort_keys=True), encoding="utf-8")
        n_types = defaultdict(int)
        for kind in types[year].values():
            n_types[kind] += 1
        print(f"  {year} : {len(matrices[year])} groupes × {len(types[year])} scrutins "
              f"{dict(n_types)} — {sorted(matrices[year])}")


if __name__ == "__main__":
    main()
