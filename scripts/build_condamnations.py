"""Registre des condamnations et affaires judiciaires par parti.

Valide data/condamnations/registre.json (protocole : data/condamnations/PROTOCOLE.md)
et écrit docs/justice/data/registre.json, lu par docs/justice/.

    python scripts/build_condamnations.py
"""
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "condamnations" / "registre.json"
SCORES = ROOT / "docs" / "data" / "scores.json"
MEDIAS = ROOT / "data" / "presidentielle" / "medias_prudence.json"
OUT = ROOT / "docs" / "justice" / "data" / "registre.json"

# États de procédure (protocole, règle 2), regroupés pour l'affichage
ETATS = {
    "condamnation_definitive": "definitive",
    "condamnation_frappee_d_appel": "non_definitive",
    "condamnation_frappee_de_pourvoi": "non_definitive",
    "condamnation_non_definitive": "non_definitive",
    "condamnation_premiere_instance_sans_appel_annonce": "non_definitive",
    "enquete_ouverte": "en_cours",
    "garde_a_vue": "en_cours",
    "mise_en_examen": "en_cours",
    "renvoi_devant_tribunal": "en_cours",
    "proces_en_cours": "en_cours",
    "delibere_attendu": "en_cours",
    "relaxe": "favorable",
    "acquittement": "favorable",
    "non_lieu": "favorable",
    "prescription": "favorable",
    "classement": "favorable",
}
CATEGORIES = ["probite", "financement_politique", "fraude_fiscale", "violences",
              "violences_sexuelles", "haine_discrimination", "atteinte_autorite",
              "diffamation_injure", "routiere", "autre"]
TYPES_PERSONNE = ["personne_physique", "personne_morale"]
ROLES_ETABLIS = ["decision", "source_presse", "source_officielle", "a_etablir"]
COLLECTE = ["faite", "partielle", "a_faire"]
DATE_PARTIELLE = re.compile(r"^\d{4}(-\d{2}(-\d{2})?)?$")
PERIODE = re.compile(r"^\d{4}(-\d{2}(-\d{2})?)?(-\d{4})?$")


def _texte(v) -> bool:
    return isinstance(v, str) and v.strip() != ""


def _date_ok(v, partielle=True) -> bool:
    if v is None:
        return True
    if not isinstance(v, str) or not DATE_PARTIELLE.match(v):
        return False
    if len(v) == 10:
        try:
            date.fromisoformat(v)
        except ValueError:
            return False
    return True


def charger_medias() -> dict:
    try:
        return json.loads(MEDIAS.read_text(encoding="utf-8")).get("domaines", {})
    except FileNotFoundError:
        return {}


def valider(reg: dict, medias: dict | None = None) -> list[str]:
    """Liste des erreurs du registre (vide si conforme)."""
    medias = medias or {}
    err = []
    partis = reg.get("partis")
    if not isinstance(partis, dict) or not partis:
        return ["« partis » doit être un objet non vide"]
    for slug, p in partis.items():
        if not _texte(p.get("nom")):
            err.append(f"parti {slug}: nom manquant")
        if p.get("collecte") not in COLLECTE:
            err.append(f"parti {slug}: collecte doit valoir {COLLECTE}")
        pm = p.get("position_manuelle")
        if pm is not None and not (isinstance(pm, dict) and isinstance(pm.get("valeur"), (int, float))
                                   and -10 <= pm["valeur"] <= 10 and _texte(pm.get("motif"))):
            err.append(f"parti {slug}: position_manuelle = {{valeur entre -10 et 10, motif}}")
    if not _date_ok(reg.get("verifie_le")) or not reg.get("verifie_le"):
        err.append("verifie_le doit être une date ISO")
    ids = set()
    for i, e in enumerate(reg.get("entrees", [])):
        ref = e.get("id") or f"entrée {i + 1}"
        if not e.get("id") or e["id"] in ids:
            err.append(f"{ref}: id manquant ou en double")
        ids.add(e.get("id"))
        for champ in ("personne", "affaire", "resume"):
            if not _texte(e.get(champ)):
                err.append(f"{ref}: « {champ} » vide")
        if e.get("type_personne") not in TYPES_PERSONNE:
            err.append(f"{ref}: type_personne inconnu")
        r = e.get("rattachement") or {}
        if r.get("parti") not in partis:
            err.append(f"{ref}: parti « {r.get('parti')} » absent de « partis »")
        if not _texte(r.get("role_au_moment_des_faits")):
            err.append(f"{ref}: rôle au moment des faits obligatoire")
        if r.get("role_etabli_par") not in ROLES_ETABLIS:
            err.append(f"{ref}: role_etabli_par doit valoir {ROLES_ETABLIS}")
        elif r.get("role_etabli_par") == "source_officielle" and not any(
            (c.get("source") or {}).get("type") == "texte_officiel" for c in e.get("citations") or []
        ):
            err.append(f"{ref}: rôle établi par source officielle : citer la fiche officielle (type « texte_officiel »)")
        pf = r.get("periode_des_faits")
        if pf is not None and not (isinstance(pf, str) and PERIODE.match(pf)):
            err.append(f"{ref}: periode_des_faits doit être AAAA[-MM[-JJ]] ou AAAA-AAAA")
        if not (isinstance(e.get("infractions"), list) and e["infractions"]):
            err.append(f"{ref}: au moins une infraction")
        if e.get("categorie") not in CATEGORIES:
            err.append(f"{ref}: categorie inconnue « {e.get('categorie')} »")
        etat = e.get("etat")
        if etat not in ETATS:
            err.append(f"{ref}: état inconnu « {etat} »")
        d = e.get("definitif")
        if d not in (True, False, None):
            err.append(f"{ref}: definitif doit être true, false ou null")
        if etat == "condamnation_definitive" and d is not True:
            err.append(f"{ref}: une condamnation définitive exige definitif = true (dit par une source)")
        if etat != "condamnation_definitive" and ETATS.get(etat) != "favorable" and d is True:
            err.append(f"{ref}: definitif = true incompatible avec l'état « {etat} »")
        if not isinstance(e.get("anterieur_au_parti"), bool):
            err.append(f"{ref}: anterieur_au_parti (true/false) obligatoire")
        for k, etape in enumerate(e.get("parcours") or []):
            if not _date_ok(etape.get("date")) or not _texte(etape.get("issue")):
                err.append(f"{ref}: parcours[{k}] : date ISO (ou null) et issue obligatoires")
        cits = e.get("citations")
        if not (isinstance(cits, list) and cits):
            err.append(f"{ref}: au moins une citation exacte d'une page lue")
            cits = []
        for c in cits:
            s = c.get("source") or {}
            url = s.get("url")
            if not _texte(c.get("texte")):
                err.append(f"{ref}: citation vide")
            if not (isinstance(url, str) and url.startswith("https://") and " " not in url):
                err.append(f"{ref}: source.url https obligatoire")
                continue
            if any(dom in url for dom in medias):
                err.append(f"{ref}: média à ligne engagée non admis ({url})")
            if not _date_ok(s.get("date")):
                err.append(f"{ref}: source.date invalide")
        if not _date_ok(e.get("verifie_le")) or not e.get("verifie_le"):
            err.append(f"{ref}: verifie_le obligatoire")
    return err


def positions(scores: dict, partis: dict) -> dict:
    """Dernier score gauche-droite (votes AN, tous scrutins) de chaque parti."""
    pos = {}
    for p in scores.get("parties", []):
        s = [x for x in p.get("scores", []) if x.get("source") == "pca_calibrated"
             and x.get("scope", "tous") == "tous" and not x.get("axis")]
        if not s or s[-1]["year"] < date.today().year - 2:
            continue
        pos[p["slug"]] = {"x": s[-1]["score"], "annee": s[-1]["year"], "mesure": True,
                          "couleur": p.get("color"), "court": p.get("name_short"), "nom": p.get("name")}
    for slug, p in partis.items():
        if slug not in pos and p.get("position_manuelle"):
            pos[slug] = {"x": p["position_manuelle"]["valeur"], "annee": None, "mesure": False,
                         "couleur": "#2B2B6B", "court": p["nom"], "nom": p["nom"],
                         "motif_position": p["position_manuelle"]["motif"]}
    for slug, v in pos.items():
        meta = partis.get(slug, {})
        v["collecte"] = meta.get("collecte", "a_faire")
        if meta.get("nom"):
            v["nom"] = meta["nom"]
        v["anciens_noms"] = meta.get("anciens_noms", [])
    return pos


def construire(reg: dict, scores: dict) -> dict:
    pubs = [e for e in reg["entrees"] if e["rattachement"]["role_etabli_par"] != "a_etablir"]
    attente = {}
    for e in reg["entrees"]:
        if e["rattachement"]["role_etabli_par"] == "a_etablir":
            p = e["rattachement"]["parti"]
            attente[p] = attente.get(p, 0) + 1
    pos = positions(scores, reg["partis"])
    sans_position = sorted({e["rattachement"]["parti"] for e in pubs} - set(pos))
    return {
        "verifie_le": reg["verifie_le"],
        "etats": ETATS,
        "partis": pos,
        "partis_sans_position": sans_position,
        "en_verification": attente,
        "entrees": [{**e, "groupe": ETATS[e["etat"]]} for e in pubs],
    }


def main() -> int:
    reg = json.loads(SRC.read_text(encoding="utf-8"))
    err = valider(reg, charger_medias())
    if err:
        print("Registre non conforme :", *err, sep="\n  - ")
        return 1
    out = construire(reg, json.loads(SCORES.read_text(encoding="utf-8")))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    n = len(out["entrees"])
    print(f"{n} entrées publiées, {sum(out['en_verification'].values())} en vérification → {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
