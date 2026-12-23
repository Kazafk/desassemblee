"""
Chapitre III : repère, masque et mélange les extraits à coder, selon la grille figée
(data/pluralisme/GRILLE.md, v1) et son dictionnaire (data/pluralisme/dictionnaire.json).

Sources :
  - 17e législature : comptes rendus XML de l'open data AN (syseron.xml.zip) ;
  - 15e législature : archives DILA des débats (un .taz par journée de séance) ;
  - groupe de chaque orateur à la date de la séance : référentiel AMO30 de l'AN.

Sorties (data/pluralisme/) :
  extraits/cle_{leg}.jsonl   clé de levée de l'aveugle : orateur, groupe, date, lien.
                             À NE PAS OUVRIR par un codeur avant d'avoir déposé son codage.
  extraits/volumes_{leg}.json  mots prononcés par groupe et par année (dénominateur des taux)
  codage/a_coder_{leg}.csv   extraits masqués, ordre tiré au sort ; modèle que chaque
                             codeur copie en codage/<nom>_{leg}.csv

Usage : python scripts/extraits_pluralisme.py --leg 17 [--leg 15] [--force]
"""
import argparse
import csv
import hashlib
import io
import json
import random
import re
import sys
import tarfile
import zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path
from xml.etree import ElementTree as ET

import requests

sys.path.insert(0, str(Path(__file__).parent))
from common import ROOT

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

DOSSIER = ROOT / "data" / "pluralisme"
RAW = ROOT / "data" / "raw" / "an_archives"
GRAINE = 20261221  # graine du tirage de l'ordre des extraits, publiée (GRILLE.md, « Masquage »)

BASE_AN = "https://data.assemblee-nationale.fr/static/openData/repository"
URL_CR17 = f"{BASE_AN}/17/vp/syceronbrut/syseron.xml.zip"
URL_AMO = (f"{BASE_AN}/17/amo/tous_acteurs_mandats_organes_xi_legislature/"
           "AMO30_tous_acteurs_tous_mandats_tous_organes_historique.json.zip")
URL_DILA = "https://echanges.dila.gouv.fr/OPENDATA/Debats/AN"
LEGISLATURES = {"15": (date(2017, 6, 27), date(2022, 6, 21)), "17": (date(2024, 7, 18), date(2030, 12, 31))}

NS = "{http://schemas.assemblee-nationale.fr/referentiel}"
PRESIDENCE = re.compile(r"^\s*(M\.|Mme)\s+l[ea]\s+(président|présidente|vice-président)", re.I)
DIDASCALIE = re.compile(r"\([^()]*\)")
PHRASES = re.compile(r"(?<=[.!?…])\s+")


# ── Téléchargement ────────────────────────────────────────────────────────────

def telecharger(url: str, dest: Path, force: bool = False, essais: int = 5) -> Path:
    """Téléchargement avec reprise : les archives de l'AN se coupent parfois en route."""
    if dest.exists() and not force:
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    if force and tmp.exists():
        tmp.unlink()
    for essai in range(1, essais + 1):
        deja = tmp.stat().st_size if tmp.exists() else 0
        try:
            with requests.get(url, headers={"Range": f"bytes={deja}-"} if deja else {},
                              stream=True, timeout=300) as r:
                if r.status_code == 416:  # rien à ajouter : fichier complet
                    break
                r.raise_for_status()
                reprise = deja and r.status_code == 206
                total = r.headers.get("Content-Range", "").rsplit("/", 1)[-1] if reprise \
                    else r.headers.get("Content-Length", "")
                with open(tmp, "ab" if reprise else "wb") as f:
                    for bloc in r.iter_content(1 << 20):
                        f.write(bloc)
            if not total.isdigit() or tmp.stat().st_size >= int(total):
                break
            raise IOError(f"{tmp.stat().st_size} octets sur {total}")
        except (requests.RequestException, IOError) as e:
            print(f"  essai {essai}/{essais} interrompu ({e}), reprise…")
            if essai == essais:
                raise
    tmp.replace(dest)
    return dest


# ── Référentiel : qui siège dans quel groupe, à quelle date ──────────────────

def as_list(x):
    if x is None:
        return []
    return x if isinstance(x, list) else [x]


def charger_referentiel(force: bool = False):
    """Retourne (mandats_gp, noms, groupes) :
    mandats_gp[num] = [(debut, fin, sigle)], noms = noms complets de tous les acteurs,
    groupes[uid] = (sigle, libellé)."""
    zf = zipfile.ZipFile(telecharger(URL_AMO, RAW / "amo30.zip", force))
    groupes = {}
    for n in zf.namelist():
        if "/organe/" not in n:
            continue
        o = json.loads(zf.read(n))["organe"]
        if o.get("codeType") == "GP":
            groupes[o["uid"]] = (o.get("libelleAbrev") or "", o.get("libelle") or "")
    mandats, noms = defaultdict(list), set()
    for n in zf.namelist():
        if "/acteur/" not in n:
            continue
        a = json.loads(zf.read(n))["acteur"]
        uid = a["uid"]["#text"] if isinstance(a["uid"], dict) else a["uid"]
        ident = a["etatCivil"]["ident"]
        noms.add(f"{ident['prenom']} {ident['nom']}".strip())
        noms.add("§" + ident["nom"].strip())  # nom seul : masqué seulement après une civilité
        for m in as_list((a.get("mandats") or {}).get("mandat")):
            if m.get("typeOrgane") != "GP":
                continue
            ref = as_list(m["organes"]["organeRef"])[0]
            if ref in groupes:
                debut = date.fromisoformat(m["dateDebut"][:10])
                fin = date.fromisoformat(m["dateFin"][:10]) if m.get("dateFin") else date(2100, 1, 1)
                mandats[uid.removeprefix("PA")].append((debut, fin, groupes[ref][0]))
    return mandats, noms, groupes


def groupe_a_date(mandats, num: str, jour: date):
    for debut, fin, sigle in mandats.get(num, []):
        if debut <= jour <= fin:
            return sigle
    return None


# ── Lecture des comptes rendus ───────────────────────────────────────────────
# Chaque lecteur produit des séances : (uid_seance, date, lien, [(num_orateur, nom, texte)])

def seances_17(force: bool = False):
    zf = zipfile.ZipFile(telecharger(URL_CR17, RAW / "syseron_17.zip", force))
    for n in sorted(zf.namelist()):
        if not n.endswith(".xml"):
            continue
        root = ET.fromstring(zf.read(n))
        uid = root.findtext(NS + "uid")
        j = root.findtext(f"{NS}metadonnees/{NS}dateSeance") or ""
        jour = date(int(j[:4]), int(j[4:6]), int(j[6:8]))
        paras = []
        for p in root.iter(NS + "paragraphe"):
            o = p.find(f"{NS}orateurs/{NS}orateur")
            t = p.find(NS + "texte")
            if o is None or t is None:
                continue
            paras.append((o.findtext(NS + "id") or "", o.findtext(NS + "nom") or "", " ".join(t.itertext())))
        yield uid, jour, f"https://www.assemblee-nationale.fr/dyn/17/comptes-rendus/seance/{uid}", paras


def lister_dila(annee: int):
    html = requests.get(f"{URL_DILA}/{annee}/", timeout=60).text
    return sorted(set(re.findall(r'href="(AN_\d+\.taz)"', html)))


def seances_15(force: bool = False):
    debut, fin = LEGISLATURES["15"]
    for annee in range(debut.year, fin.year + 1):
        for nom in lister_dila(annee):
            chemin = telecharger(f"{URL_DILA}/{annee}/{nom}", RAW / "dila" / str(annee) / nom, force)
            externe = tarfile.open(chemin)
            for m in externe.getmembers():
                interne = tarfile.open(fileobj=io.BytesIO(externe.extractfile(m).read()))
                for x in interne.getmembers():
                    if not re.match(r"CRI_\d{8}_\d+\.xml$", Path(x.name).name):
                        continue
                    yield from lire_cri_dila(interne.extractfile(x).read(), x.name)


def lire_cri_dila(contenu: bytes, nom: str):
    root = ET.fromstring(contenu)
    if (root.findtext("Metadonnees/LegislatureNumero") or "").strip() != "15":
        return
    for cr in root.iter("CompteRendu"):
        meta = cr.find("Metadonnees")
        jour = date.fromisoformat(meta.findtext("dateSeance"))
        uid = f"L15-{jour.isoformat()}-{meta.findtext('numSeanceJour') or '1'}"
        paras = []
        for p in cr.iter("Para"):
            o = p.find("Orateur")
            if o is None:
                # paragraphe suivant d'une même intervention : rattaché à l'orateur précédent,
                # pour que l'unité soit l'intervention, comme dans le XML de la 17e
                if paras:
                    num_p, nom_p, texte_p = paras[-1]
                    paras[-1] = (num_p, nom_p, texte_p + " " + "".join(p.itertext()))
                continue
            num = re.search(r"/(\d+)\.asp", o.get("href", ""))
            nom_o = " ".join(o.find("Nom").itertext()) if o.find("Nom") is not None else ""
            texte = "".join(p.itertext())
            texte = texte.replace("".join(o.itertext()), "", 1)
            paras.append((num.group(1) if num else "", nom_o, texte))
        yield uid, jour, f"{URL_DILA}/{jour.year}/ ({Path(nom).name})", paras


# ── Repérage et masquage ─────────────────────────────────────────────────────

def nettoyer(texte: str) -> str:
    """Retire les didascalies (interjections non attribuées, mentions de bancs)."""
    t = texte
    while True:
        u = DIDASCALIE.sub(" ", t)
        if u == t:
            break
        t = u
    return re.sub(r"\s+", " ", t).strip()


def charger_dictionnaire():
    d = json.loads((DOSSIER / "dictionnaire.json").read_text(encoding="utf-8"))
    return d["version"], [(e["id"], e["critere"], re.compile(e["motif"], re.I)) for e in d["entrees"]]


# Partis et familles politiques : noms (insensibles à la casse) et sigles (sensibles).
PARTIS_NOMS = [
    "Rassemblement national", "Front national", r"lepénistes?", "La France insoumise", r"insoumis(es?)?",
    r"mélenchonistes?", "Parti socialiste", r"socialistes?", "Les Républicains", "Droite républicaine",
    "Renaissance", "La République en marche", r"macronistes?", "Mouvement démocrate", "Modem",
    "Horizons", "Europe Écologie", r"Les Écologistes", "Parti communiste", r"communistes?", r"ciottistes?",
    "Agir ensemble", "Libertés et territoires", "Reconquête", r"zemmouristes?", "Nouveau Front populaire",
    "Ensemble pour la République",
]
PARTIS_SIGLES = ["RN", "FN", "LFI", "FI", "PS", "SOC", "SER", "LR", "DR", "LaREM", "LREM", "EPR", "HOR", "DEM",
                 "EELV", "EcoS", "ECOS", "PCF", "GDR", "UDR", "LIOT", "UDI", "NFP", "NUPES", "LFI-NFP", "LT", "UAI"]


def construire_masque(noms: set, groupes: dict):
    # noms longs d'abord, pour que « Marine Le Pen » passe avant « Le Pen »
    # Chefs de l'État, absents du référentiel des députés mais très cités, masqués même seuls
    autres = {"Emmanuel Macron", "Macron", "Nicolas Sarkozy", "Sarkozy", "Mélenchon", "Le Pen", "Bardella", "Zemmour"}
    complets = sorted({n for n in noms if not n.startswith("§") and len(n) >= 4} | autres, key=len, reverse=True)
    seuls = sorted((n[1:] for n in noms if n.startswith("§") and len(n) >= 3), key=len, reverse=True)
    motif_noms = re.compile(r"(?<![\w-])(" + "|".join(map(re.escape, complets)) + r")(?![\w-])")
    motif_civ_nom = re.compile(r"\b(M\.|Mme|monsieur|madame|messieurs|mesdames|MM\.)\s+(" +
                               "|".join(map(re.escape, seuls)) + r")(?![\w-])", re.I)
    libelles = sorted({l for s, l in groupes.values() if len(l) > 6} | {s for s, l in groupes.values() if len(s) >= 2},
                      key=len, reverse=True)
    motif_groupes = re.compile(r"(?<![\w-])(" + "|".join(map(re.escape, libelles)) + r")(?![\w-])")
    motif_partis = re.compile(r"(?<![\w-])(" + "|".join(PARTIS_NOMS) + r")(?![\w-])", re.I)
    motif_sigles = re.compile(r"(?<![\w-])(" + "|".join(sorted(map(re.escape, PARTIS_SIGLES), key=len, reverse=True))
                              + r")(?![\w-])")
    civilite = re.compile(r"\b(M\.|Mme|monsieur|madame|messieurs|mesdames)\s+(\[PERSONNE\])", re.I)

    def masquer(t: str) -> str:
        t = motif_groupes.sub("[GROUPE]", t)
        t = motif_noms.sub("[PERSONNE]", t)
        t = motif_civ_nom.sub("[PERSONNE]", t)
        t = motif_partis.sub("[PARTI]", t)
        t = motif_sigles.sub("[PARTI]", t)
        t = civilite.sub(r"\2", t)
        return re.sub(r"(\[(PERSONNE|GROUPE|PARTI)\])(\s*\1)+", r"\1", t)

    return masquer


def derniere_phrase(t: str) -> str:
    p = PHRASES.split(t)
    return p[-1] if p else ""


def premiere_phrase(t: str) -> str:
    p = PHRASES.split(t)
    return p[0] if p else ""


def traiter(leg: str, force: bool = False, jusquau: date | None = None):
    version, entrees = charger_dictionnaire()
    mandats, noms, groupes = charger_referentiel(force)
    masquer = construire_masque(noms, groupes)
    lecteur = seances_17 if leg == "17" else seances_15
    debut, fin = LEGISLATURES[leg]
    if jusquau:
        fin = min(fin, jusquau)
    derniere = None

    volumes = defaultdict(lambda: defaultdict(int))
    extraits, sans_groupe = [], 0
    for uid, jour, lien, paras in lecteur(force):
        if not (debut <= jour <= fin):
            continue
        derniere = max(derniere or jour, jour)
        textes = [nettoyer(t) for _, _, t in paras]
        for i, (num, nom, _) in enumerate(paras):
            texte = textes[i]
            if not texte or PRESIDENCE.match(nom):
                continue
            groupe = groupe_a_date(mandats, num, jour)
            if groupe is None:  # membre du gouvernement, orateur non identifié…
                sans_groupe += 1
                continue
            volumes[groupe][jour.year] += len(texte.split())
            touches = defaultdict(list)
            for eid, crit, motif in entrees:
                if motif.search(texte):
                    touches[crit].append(eid)
            for crit, ids in touches.items():
                avant = derniere_phrase(textes[i - 1]) if i > 0 else ""
                apres = premiere_phrase(textes[i + 1]) if i + 1 < len(textes) else ""
                ident = hashlib.sha1(f"{uid}|{i}|{crit}".encode()).hexdigest()[:10]
                extraits.append({
                    "id": f"{leg}-{ident}", "critere": crit, "entrees": ids,
                    "date": jour.isoformat(), "seance": uid, "paragraphe": i, "lien": lien,
                    "orateur": nom, "orateur_id": num, "groupe": groupe,
                    "avant": avant, "texte": texte, "apres": apres,
                })

    random.Random(GRAINE + int(leg)).shuffle(extraits)
    (DOSSIER / "extraits").mkdir(parents=True, exist_ok=True)
    (DOSSIER / "codage").mkdir(parents=True, exist_ok=True)
    with open(DOSSIER / "extraits" / f"cle_{leg}.jsonl", "w", encoding="utf-8") as f:
        for e in extraits:
            f.write(json.dumps(e, ensure_ascii=False) + "\n")
    (DOSSIER / "extraits" / f"volumes_{leg}.json").write_text(json.dumps(
        {"dictionnaire": version, "seances_jusqu_au": derniere.isoformat() if derniere else None,
         "mots_par_groupe_et_annee": {g: dict(sorted(v.items())) for g, v in sorted(volumes.items())},
         "paragraphes_sans_groupe": sans_groupe}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    # CSV pour tableur (séparateur ;, BOM pour Excel)
    with open(DOSSIER / "codage" / f"a_coder_{leg}.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, delimiter=";")
        w.writerow(["id", "critere", "extrait", "code (oui/non/incertain)", "note"])
        for e in extraits:
            bloc = " ".join(x for x in (f"[…] {masquer(e['avant'])}" if e["avant"] else "",
                                        f"« {masquer(e['texte'])} »",
                                        f"{masquer(e['apres'])} […]" if e["apres"] else "") if x)
            w.writerow([e["id"], e["critere"], bloc, "", ""])
    par_crit = defaultdict(int)
    for e in extraits:
        par_crit[e["critere"]] += 1
    print(f"Législature {leg} : {len(extraits)} extraits {dict(sorted(par_crit.items()))}, "
          f"{sans_groupe} paragraphes sans groupe écartés")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--leg", action="append", choices=sorted(LEGISLATURES), required=True)
    ap.add_argument("--force", action="store_true", help="retélécharger les archives")
    ap.add_argument("--jusquau", type=date.fromisoformat,
                    help="dernière date de séance prise (AAAA-MM-JJ), pour reproduire un tirage")
    args = ap.parse_args()
    for leg in args.leg:
        traiter(leg, args.force, args.jusquau)
