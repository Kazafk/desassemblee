"""Assemble docs/presidentielle/data/candidats.json.

Lit les fiches data/presidentielle/candidats/*.json (une par candidat), les valide
contre le protocole (data/presidentielle/PROTOCOLE.md), calcule les scores par axe
et y rattache, pour le parti du candidat, les scores de votes et d'experts déjà
produits par le pipeline Désassemblée (docs/data/scores.json).

Aucune dépendance hors bibliothèque standard.

    python scripts/build_presidentielle.py            # construit
    python scripts/build_presidentielle.py --check    # valide sans écrire
"""
from __future__ import annotations

import json
import random
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).parent.parent
SRC_DIR = ROOT / "data" / "presidentielle" / "candidats"
SCORES_PATH = ROOT / "docs" / "data" / "scores.json"
OUT_PATH = ROOT / "docs" / "presidentielle" / "data" / "candidats.json"
PRUDENCE_PATH = ROOT / "data" / "presidentielle" / "medias_prudence.json"

AXES = ["economie", "societe", "europe", "ecologie", "institutions"]
STATUTS = ["declare", "investi", "pressenti", "retire", "empeche"]
SOURCE_TYPES = ["programme", "texte_parlementaire", "declaration", "presse"]
VERIFICATIONS = ["source_lue", "extrait_recherche", "non_verifiee"]
FAMILLES = ["gauche_radicale", "gauche", "centre", "droite", "droite_radicale", "divers"]
# Familles de docs/data/scores.json → blocs utilisés pour la couleur des points
BLOC_DE_FAMILLE = {
    "gauche_radicale": "gauche_radicale", "gauche": "gauche", "centre_gauche": "gauche",
    "centre": "centre", "centre_droit": "centre", "droite": "droite",
    "droite_radicale": "droite_radicale",
}

# Sources refusées comme preuve d'une position (protocole, principe 3)
DOMAINES_INTERDITS = [
    "wikipedia.org", "poligraph.fr", "candidator.fr", "presidentielle-france.fr",
    "liste-candidats-2027.fr", "candidatselysee2027.fr", "touslescandidats2027.fr",
    "electionpresidentielle2027.com",
]

# Registres factuels (protocole, section dédiée) : des faits, pas un score
REGISTRES = ["antisemitisme", "racisme"]
NATURES_REGISTRE = ["engagement", "condamnation", "procedure", "decision_favorable",
                    "sanction", "propos_mis_en_cause", "entourage"]
TYPES_REGISTRE = ["texte_officiel", "programme", "declaration", "presse"]
# Un engagement n'est ni à charge ni à décharge : on dit de quel type il est
# (acte accompli, promesse, présence ou discours) et s'il a été contesté.
TYPES_ENGAGEMENT = ["acte", "promesse", "presence"]
DATE_FAIT = re.compile(r"^\d{4}(-\d{2}(-\d{2})?)?$")

MIN_MESURES = 3        # en dessous, pas de score affiché sur l'axe
N_BOOTSTRAP = 1000
ISO_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

# Correspondance axes Désassemblée (CHES) → axes du site
AXES_PARTI = {"lrgen": "general", "lrecon": "economie", "galtan": "societe"}


def _url_ok(url) -> bool:
    return isinstance(url, str) and url.startswith(("https://", "http://")) and " " not in url


def _date_ok(value) -> bool:
    if value is None:
        return True
    if not (isinstance(value, str) and ISO_DATE.match(value)):
        return False
    try:
        date.fromisoformat(value)
    except ValueError:
        return False
    return True


def valider_registre(reg, e, domaines: dict, nom: str = "antisemitisme") -> None:
    """Contrôle un registre factuel d'une fiche (e : fonction d'erreur)."""
    if not isinstance(reg, dict) or not isinstance(reg.get("entrees"), list):
        e(f"{nom} doit être un objet avec une liste « entrees »")
        return
    if not (isinstance(reg.get("verifie_le"), str) and _date_ok(reg["verifie_le"])):
        e(f"{nom}.verifie_le doit être une date ISO")
    ids = set()
    for i, x in enumerate(reg["entrees"]):
        ref = f"{nom}/{x.get('id') or i + 1}"
        if not x.get("id") or x["id"] in ids:
            e(f"{ref}: id manquant ou en double")
        ids.add(x.get("id"))
        nature = x.get("nature")
        if nature not in NATURES_REGISTRE:
            e(f"{ref}: nature inconnue « {nature} »")
        if not (isinstance(x.get("resume"), str) and x["resume"].strip()):
            e(f"{ref}: résumé vide")
        if not (isinstance(x.get("citation"), str) and x["citation"].strip()):
            e(f"{ref}: citation exacte obligatoire (la source doit avoir été lue)")
        if nature != "engagement" and not (isinstance(x.get("qualifie_par"), str)
                                           and x["qualifie_par"].strip()):
            e(f"{ref}: « qualifie_par » obligatoire (qui juge ou met en cause)")
        if nature == "engagement":
            if x.get("type_engagement") not in TYPES_ENGAGEMENT:
                e(f"{ref}: « type_engagement » obligatoire ({', '.join(TYPES_ENGAGEMENT)})")
        elif "type_engagement" in x or "contestation" in x:
            e(f"{ref}: « type_engagement » et « contestation » sont réservés aux engagements")
        k = x.get("contestation")
        if k is not None:
            if not isinstance(k, dict):
                e(f"{ref}: « contestation » doit être un objet")
            else:
                for champ in ("par", "motif", "citation"):
                    if not (isinstance(k.get(champ), str) and k[champ].strip()):
                        e(f"{ref}: contestation.{champ} obligatoire")
                ks = k.get("source")
                if not (isinstance(ks, dict) and _url_ok(ks.get("url"))):
                    e(f"{ref}: contestation.source.url manquante ou invalide")
                elif media_prudence(ks["url"], domaines) or any(d in ks["url"] for d in DOMAINES_INTERDITS):
                    e(f"{ref}: source de contestation non admise ({ks['url']})")
        if nature == "entourage":
            for champ in ("personne", "decision_candidat"):
                if not (isinstance(x.get(champ), str) and x[champ].strip()):
                    e(f"{ref}: « {champ} » obligatoire pour une entrée sur l'entourage")
        if nature == "condamnation" and not isinstance(x.get("definitif"), bool):
            e(f"{ref}: « definitif » (true/false) obligatoire pour une condamnation")
        df = x.get("date_fait")
        if df is not None and not (isinstance(df, str) and DATE_FAIT.match(df)):
            e(f"{ref}: date_fait doit être AAAA, AAAA-MM ou AAAA-MM-JJ")
        s = x.get("source")
        if not isinstance(s, dict) or not _url_ok(s.get("url")):
            e(f"{ref}: source.url manquante ou invalide")
            continue
        if any(dom in s["url"] for dom in DOMAINES_INTERDITS):
            e(f"{ref}: source refusée par le protocole ({s['url']})")
        if media_prudence(s["url"], domaines):
            e(f"{ref}: un média à ligne engagée n'est pas admis dans ce registre")
        if s.get("type") not in TYPES_REGISTRE:
            e(f"{ref}: source.type inconnu « {s.get('type')} »")
        if not _date_ok(s.get("date")):
            e(f"{ref}: source.date n'est pas une date ISO")
        r = x.get("source_reponse")
        if r is not None and not (isinstance(r, dict) and _url_ok(r.get("url"))):
            e(f"{ref}: source_reponse doit porter une url")
        decisions = x.get("decisions", [])
        if not isinstance(decisions, list):
            e(f"{ref}: « decisions » doit être une liste")
            continue
        for d in decisions:
            if not isinstance(d, dict) or not _url_ok(d.get("url")):
                e(f"{ref}: chaque décision doit porter une url")
                continue
            for champ in ("juridiction", "numero", "solution", "citation", "lu_dans"):
                if not (isinstance(d.get(champ), str) and d[champ].strip()):
                    e(f"{ref}: décision sans « {champ} » ({d['url']})")
            if not (isinstance(d.get("date"), str) and _date_ok(d["date"])):
                e(f"{ref}: décision sans date ISO ({d['url']})")


def valider(c: dict, fichier: str, domaines: dict | None = None) -> list[str]:
    """Retourne la liste des erreurs de la fiche (vide si conforme)."""
    err = []

    def e(msg):
        err.append(f"{fichier}: {msg}")

    for champ in ("slug", "nom", "parti", "statut", "mesures"):
        if champ not in c:
            e(f"champ manquant « {champ} »")
    if err:
        return err

    if fichier != f"{c['slug']}.json":
        e(f"le slug « {c['slug']} » ne correspond pas au nom du fichier")
    if c["statut"] not in STATUTS:
        e(f"statut inconnu « {c['statut']} »")
    if not _date_ok(c.get("statut_date")):
        e("statut_date n'est pas une date ISO")
    src = c.get("statut_source")
    if not (isinstance(src, dict) and _url_ok(src.get("url"))):
        e("statut_source.url manquante : le statut doit être sourcé")
    if c.get("famille") is not None and c["famille"] not in FAMILLES:
        e(f"famille inconnue « {c['famille']} »")
    prog = c.get("programme_officiel")
    if prog is not None and not (isinstance(prog, dict) and _url_ok(prog.get("url"))):
        e("programme_officiel doit être null ou porter une url")

    ids = set()
    for i, m in enumerate(c["mesures"]):
        ref = m.get("id") or f"mesure n°{i + 1}"
        if not m.get("id"):
            e(f"{ref}: id manquant")
        elif m["id"] in ids:
            e(f"{ref}: id en double")
        ids.add(m.get("id"))
        if m.get("axe") not in AXES:
            e(f"{ref}: axe inconnu « {m.get('axe')} »")
        d = m.get("direction")
        if not (isinstance(d, int) and not isinstance(d, bool) and -2 <= d <= 2):
            e(f"{ref}: direction doit être un entier de -2 à +2")
        if not (isinstance(m.get("resume"), str) and m["resume"].strip()):
            e(f"{ref}: résumé vide")
        if m.get("verification") not in VERIFICATIONS:
            e(f"{ref}: verification inconnue « {m.get('verification')} »")
        if m.get("citation") and m.get("verification") == "non_verifiee":
            e(f"{ref}: une citation exige une source lue ou un extrait de recherche")
        s = m.get("source")
        if not isinstance(s, dict):
            e(f"{ref}: source manquante")
            continue
        if not _url_ok(s.get("url")):
            e(f"{ref}: source.url manquante ou invalide")
        elif any(dom in s["url"] for dom in DOMAINES_INTERDITS):
            e(f"{ref}: source refusée par le protocole ({s['url']})")
        if s.get("type") not in SOURCE_TYPES:
            e(f"{ref}: source.type inconnu « {s.get('type')} »")
        if not _date_ok(s.get("date")):
            e(f"{ref}: source.date n'est pas une date ISO")
    for nom in REGISTRES:
        if c.get(nom) is not None:
            valider_registre(c[nom], e, domaines or {}, nom)
    return err


def charger_prudence() -> dict:
    """Domaines des médias à ligne engagée → nom affiché (protocole, principe 6)."""
    if not PRUDENCE_PATH.exists():
        return {}
    return json.loads(PRUDENCE_PATH.read_text(encoding="utf-8")).get("domaines", {})


def media_prudence(url: str, domaines: dict) -> str | None:
    """Nom du média si l'URL relève d'un domaine de la liste (sous-domaines compris)."""
    hote = (urlparse(url).hostname or "").lower()
    for dom, nom in domaines.items():
        if hote == dom or hote.endswith("." + dom):
            return nom
    return None


def annoter_prudence(m: dict, domaines: dict) -> dict:
    """Marque la mesure et décide si elle compte dans le score.

    Une mesure sourcée par un média à ligne engagée n'est comptée que s'il s'agit
    des propos du candidat lui-même (type « declaration ») et que la page a été lue.
    """
    media = media_prudence(m["source"]["url"], domaines)
    m = dict(m)
    m["prudence"] = media
    m["comptee"] = media is None or (
        m["source"]["type"] == "declaration" and m["verification"] == "source_lue")
    return m


def score_axe(directions: list[int], rng: random.Random) -> dict | None:
    """Moyenne des directions × 5 → [-10, +10], avec IC bootstrap à 95 %."""
    n = len(directions)
    if n < MIN_MESURES:
        return None
    score = sum(directions) / n * 5
    reps = sorted(
        sum(rng.choices(directions, k=n)) / n * 5 for _ in range(N_BOOTSTRAP)
    )
    lo = reps[int(0.025 * N_BOOTSTRAP)]
    hi = reps[int(0.975 * N_BOOTSTRAP) - 1]
    return {"score": round(score, 2), "ci": [round(lo, 2), round(hi, 2)], "n": n}


def scores_candidat(mesures: list[dict], slug: str) -> dict:
    rng = random.Random(f"presidentielle-2027:{slug}")   # reproductible
    out = {}
    for axe in AXES:
        dirs = [m["direction"] for m in mesures if m["axe"] == axe and m.get("comptee", True)]
        out[axe] = score_axe(dirs, rng)
    eco, soc = out["economie"], out["societe"]
    if eco and soc:
        out["general"] = {
            "score": round((eco["score"] + soc["score"]) / 2, 2),
            "ci": [
                round((eco["ci"][0] + soc["ci"][0]) / 2, 2),
                round((eco["ci"][1] + soc["ci"][1]) / 2, 2),
            ],
            "n": eco["n"] + soc["n"],
        }
    else:
        out["general"] = None
    return out


def couches_parti(scores_json: dict) -> dict:
    """Pour chaque parti : dernier score de votes (ACP) et dernière ancre CHES par axe."""
    partis = {}
    for p in scores_json.get("parties", []):
        votes, experts = {}, {}
        for s in p["scores"]:
            axe = AXES_PARTI[s.get("axis", "lrgen")]
            if s["source"] == "pca_calibrated" and s.get("scope", "tous") == "tous":
                if axe not in votes or s["year"] >= votes[axe]["annee"]:
                    votes[axe] = {"score": s["score"], "ci": s.get("ci"), "annee": s["year"],
                                  "n_scrutins": s.get("n_scrutins")}
            elif s["source"] == "ches_anchor":
                if axe not in experts or s["year"] >= experts[axe]["annee"]:
                    experts[axe] = {"score": s["score"], "annee": s["year"]}
        partis[p["slug"]] = {
            "nom": p["name"], "nom_court": p["name_short"], "couleur": p["color"],
            "famille": p["family"], "votes": votes, "experts": experts,
        }
    return partis


def bilan_registre(reg: dict | None) -> dict | None:
    """Nombre d'entrées par nature ; None si le registre n'a pas été instruit."""
    if reg is None:
        return None
    bilan = {n: 0 for n in NATURES_REGISTRE}
    types = {t: 0 for t in TYPES_ENGAGEMENT}
    contestes = 0
    for x in reg["entrees"]:
        bilan[x["nature"]] += 1
        if x["nature"] == "engagement":
            types[x["type_engagement"]] += 1
            contestes += x.get("contestation") is not None
    bilan["engagements"] = {**types, "contestes": contestes}
    return bilan


def charger_fiches() -> tuple[list[dict], list[str]]:
    fiches, erreurs = [], []
    domaines = charger_prudence()
    for path in sorted(SRC_DIR.glob("*.json")):
        try:
            c = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            erreurs.append(f"{path.name}: JSON invalide ({exc})")
            continue
        errs = valider(c, path.name, domaines)
        erreurs.extend(errs)
        if not errs:
            fiches.append(c)
    return fiches, erreurs


def construire(fiches: list[dict], scores_json: dict, domaines: dict | None = None) -> dict:
    partis = couches_parti(scores_json)
    domaines = domaines or {}
    candidats = []
    for c in fiches:
        groupe = c.get("groupe_an")
        verif = {v: 0 for v in VERIFICATIONS}
        for m in c["mesures"]:
            verif[m["verification"]] += 1
        couches = partis.get(groupe) if groupe else None
        famille = c.get("famille") or (
            BLOC_DE_FAMILLE.get(couches["famille"]) if couches else None) or "divers"
        mesures = [annoter_prudence(m, domaines) for m in c["mesures"]]
        candidats.append({
            **c,
            "mesures": mesures,
            "famille": famille,
            "scores": scores_candidat(mesures, c["slug"]),
            "parti_couches": couches,
            "verification_bilan": verif,
            **{f"{nom}_bilan": bilan_registre(c.get(nom)) for nom in REGISTRES},
        })
    ordre = {s: i for i, s in enumerate(STATUTS)}
    candidats.sort(key=lambda c: (ordre[c["statut"]], c["nom"].split()[-1]))
    return {
        "meta": {
            "genere_le": date.today().isoformat(),
            "donnees_au": max((c.get("maj") or "" for c in fiches), default="") or None,
            "scores_partis_au": scores_json.get("meta", {}).get("updated"),
            "axes": AXES,
            "min_mesures": MIN_MESURES,
            "n_candidats": len(candidats),
            "n_mesures": sum(len(c["mesures"]) for c in candidats),
            "n_non_comptees": sum(1 for c in candidats for m in c["mesures"] if not m["comptee"]),
            "medias_prudence": sorted(set(domaines.values())),
            "natures_registre": NATURES_REGISTRE,
            "registres": REGISTRES,
            "n_registre": {nom: sum(len((c.get(nom) or {}).get("entrees", []))
                                    for c in candidats) for nom in REGISTRES},
        },
        "candidats": candidats,
    }


def main(argv: list[str]) -> int:
    fiches, erreurs = charger_fiches()
    for msg in erreurs:
        print("ERREUR", msg, file=sys.stderr)
    if erreurs:
        print(f"{len(erreurs)} erreur(s) : rien n'a été écrit.", file=sys.stderr)
        return 1
    scores_json = json.loads(SCORES_PATH.read_text(encoding="utf-8"))
    data = construire(fiches, scores_json, charger_prudence())
    if "--check" in argv:
        print(f"OK : {data['meta']['n_candidats']} fiches, {data['meta']['n_mesures']} mesures.")
        return 0
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Écrit {OUT_PATH.relative_to(ROOT)} : {data['meta']['n_candidats']} candidats, "
          f"{data['meta']['n_mesures']} mesures.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
