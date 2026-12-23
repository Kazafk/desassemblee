"""
Chapitre III : calcule les notes par groupe et par année, selon la grille figée v2
(data/pluralisme/GRILLE.md). Brouillon : rien n'est publié sur le site.

Entrées (data/pluralisme/) :
  codage/final_{leg}.csv, codage/accord_{leg}.json   propos (C1b, C2b, C3a, C4b)
  extraits/cle_{leg}.jsonl, extraits/volumes_{leg}.json  groupe, date, mots prononcés
  sanctions/sanctions.csv                            sanctions (C2a, C3b, C4b)
  votes/censures.json                                votes (C1a, C4a)
Sortie : notes/notes_<grille>_brouillon.json

Deux grilles sont calculées côte à côte :
  v2 : étalonnage sur la 15e seule, tous les motifs de censure de la liste v2 ;
  v3 : étalonnage sur la 15e et la 17e réunies, motifs de censure restreints au
       pluralisme (champ criteres_v3 de votes/censures.json). L'échelle a changé
       après avoir vu les résultats v2 : la v2 reste publiée pour comparaison.

Usage : python scripts/notes_pluralisme.py [--grille v2|v3|toutes]
"""
import argparse
import csv
import json
import sys
import zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import extraits_pluralisme as E  # noqa: E402

D = E.DOSSIER
LEGS = ("15", "17")
SEUIL_RARE = 10          # moins de 10 « oui » (passes A et B réunies) : critère trop rare
MOTS_MIN = 50_000        # mots prononcés par le groupe dans l'année
SCRUTINS_MIN = 5         # scrutins éligibles où le groupe a pris part au vote
URL_SCRUTINS = {"15": f"{E.BASE_AN}/15/loi/scrutins/Scrutins_XV.json.zip",
                "17": f"{E.BASE_AN}/17/loi/scrutins/Scrutins.json.zip"}
CRITERES = {"C1": ("C1a", "C1b"), "C2": ("C2a", "C2b"), "C3": ("C3a", "C3b"), "C4": ("C4a", "C4b")}
SANCTIONS = {"C2a", "C3b", "C4b_s"}  # C4b des sanctions, distinct de C4b des propos


def propos():
    """taux[ind][(leg, groupe, an)] = (oui sûrs, oui en comptant une seule passe, mots)."""
    taux, rares = defaultdict(dict), {}
    for leg in LEGS:
        cle = {}
        with open(D / "extraits" / f"cle_{leg}.jsonl", encoding="utf-8") as f:
            for line in f:
                e = json.loads(line)
                cle[e["id"]] = (e["groupe"], e["date"][:4])
        accord = json.loads((D / "codage" / f"accord_{leg}.json").read_text(encoding="utf-8"))
        for crit in ("C1b", "C2b", "C3a", "C4b"):
            a = accord.get(crit, {})
            rares[(leg, crit)] = (a.get("oui_A", 0) + a.get("oui_B", 0)) < SEUIL_RARE
        mots = json.loads((D / "extraits" / f"volumes_{leg}.json").read_text(encoding="utf-8"))
        mots = mots["mots_par_groupe_et_annee"]
        n = defaultdict(lambda: [0, 0])
        with open(D / "codage" / f"final_{leg}.csv", encoding="utf-8-sig") as f:
            for r in csv.DictReader(f, delimiter=";"):
                g, an = cle[r["id"]]
                n[(r["critere"], g, an)][0] += r["final"] == "oui"
                n[(r["critere"], g, an)][1] += r["final"] == "oui" or r["une_seule_passe_oui"] == "1"
        for g, annees in mots.items():
            for an, m in annees.items():
                for crit in ("C1b", "C2b", "C3a", "C4b"):
                    s, h = n.get((crit, g, an), (0, 0))
                    taux[crit][(leg, g, an)] = (s, h, m)
    return taux, rares


def effectifs(mandats):
    """Députés ayant appartenu au groupe pendant l'année (dénominateur des sanctions)."""
    eff = defaultdict(set)
    for num, ms in mandats.items():
        for debut, fin, sigle in ms:
            for leg, (d0, d1) in E.LEGISLATURES.items():
                for an in range(max(debut, d0).year, min(fin, d1, date.today()).year + 1):
                    if max(debut, d0) <= min(fin, d1):
                        eff[(leg, sigle, str(an))].add(num)
    return {k: len(v) for k, v in eff.items()}


def sanctions(mandats):
    eff = effectifs(mandats)
    poids = defaultdict(float)
    with open(D / "sanctions" / "sanctions.csv", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f, delimiter=";"):
            if r["retenue"] != "oui" or r["motif"] not in ("C2a", "C3b", "C4b") or not r["groupe"]:
                continue
            ind = "C4b_s" if r["motif"] == "C4b" else r["motif"]
            poids[(ind, r["leg"], r["groupe"], r["date"][:4])] += int(r["poids"])
    taux = defaultdict(dict)
    for (leg, g, an), n in eff.items():
        for ind in SANCTIONS:
            taux[ind][(leg, g, an)] = poids.get((ind, leg, g, an), 0) / n if n else None
    return taux


def votes(mandats, grille):
    cens = json.loads((D / "votes" / "censures.json").read_text(encoding="utf-8"))
    besoin = defaultdict(set)  # uid -> critères
    for d in cens["dispositions"]:
        for s in d["scrutins"]:
            besoin[s["uid"]].update(d["criteres"] if grille == "v2" else d.get("criteres_v3", []))
    organes = {}
    zf = zipfile.ZipFile(E.telecharger(E.URL_AMO, E.RAW / "amo30.zip"))
    for n in zf.namelist():
        if "/organe/" in n:
            o = json.loads(zf.read(n))["organe"]
            if o.get("codeType") == "GP":
                organes[o["uid"]] = o.get("libelleAbrev") or ""
    pos = defaultdict(lambda: defaultdict(list))  # crit -> (leg, g, an) -> [1/0]
    for leg in LEGS:
        z = zipfile.ZipFile(E.telecharger(URL_SCRUTINS[leg], E.RAW / f"scrutins_{leg}.zip"))
        for n in z.namelist():
            uid = Path(n).stem
            if uid not in besoin:
                continue
            s = json.loads(z.read(n))["scrutin"]
            an = s["dateScrutin"][:4]
            for g in E.as_list(s["ventilationVotes"]["organe"]["groupes"]["groupe"]):
                dv = (g.get("vote") or {}).get("decompteVoix") or {}
                p, c = int(dv.get("pour") or 0), int(dv.get("contre") or 0)
                a = int(dv.get("abstention") or dv.get("abstentions") or 0)
                if p + c + a == 0:
                    continue
                m = (p - c) / (p + c + a)
                for crit in besoin[uid]:
                    pos[crit][(leg, organes.get(g["organeRef"], "?"), an)].append(1 if m > 0.3 else 0)
    taux = defaultdict(dict)
    for crit, d in pos.items():
        for k, v in d.items():
            taux[crit][k] = (sum(v), len(v))
    return taux, sorted(besoin)


def calculer(grille, mandats, tp, rares, ts):
    tv, uids = votes(mandats, grille)
    etalonnage = ("15",) if grille == "v2" else ("15", "17")

    brut = defaultdict(dict)  # ind -> (leg, g, an) -> {taux, haut, raison}
    for crit, d in tp.items():
        for (leg, g, an), (s, h, m) in d.items():
            if rares[(leg, crit)]:
                brut[crit][(leg, g, an)] = {"taux": None, "raison": "trop rare pour être mesuré"}
            elif m < MOTS_MIN:
                brut[crit][(leg, g, an)] = {"taux": None, "raison": f"moins de {MOTS_MIN} mots"}
            else:
                brut[crit][(leg, g, an)] = {"taux": s / m * 10_000, "haut": h / m * 10_000,
                                            "oui": s, "mots": m}
    for ind, d in ts.items():
        for k, v in d.items():
            brut[ind][k] = {"taux": v}
    for crit, d in tv.items():
        for k, (p, n) in d.items():
            brut[crit][k] = ({"taux": p / n, "scrutins": n} if n >= SCRUTINS_MIN else
                             {"taux": None, "scrutins": n, "raison": f"moins de {SCRUTINS_MIN} scrutins éligibles"})

    # Étalonnage : 1 = une fois et demie le taux le plus élevé observé sur la période
    bornes = {}
    for ind, d in brut.items():
        v = [x["taux"] for (leg, _, _), x in d.items() if leg in etalonnage and x.get("taux") is not None]
        bornes[ind] = 1.5 * max(v) if v and max(v) > 0 else None

    notes = defaultdict(dict)
    cles = {k for d in brut.values() for k in d}
    for k in sorted(cles):
        leg, g, an = k
        ligne = {}
        for c, (vote_ou_sanction, propos_ind) in CRITERES.items():
            inds = [vote_ou_sanction, propos_ind] + (["C4b_s"] if c == "C4" else [])
            vals, detail = [], {}
            for ind in inds:
                x = brut.get(ind, {}).get(k)
                if x is None:
                    continue
                b = bornes.get(ind)
                n = None if x.get("taux") is None or not b else min(1.0, x["taux"] / b)
                detail[ind] = {**x, "note": n, "plafonne": bool(n == 1.0)}
                if n is not None:
                    vals.append((ind, n))
            seules_sanctions = vals and all(i in SANCTIONS for i, _ in vals)
            ligne[c] = {"note": None if not vals or seules_sanctions else sum(v for _, v in vals) / len(vals),
                        "indicateurs": detail}
            if seules_sanctions:
                ligne[c]["raison"] = "repose sur les seules sanctions"
        notes[f"{leg}|{g}|{an}"] = ligne

    sortie = {"statut": "brouillon, non publié", "grille": grille,
              "periode_etalonnage": [f"{l}e législature" for l in etalonnage],
              "bornes": bornes, "scrutins_eligibles": uids, "notes": notes}
    (D / "notes").mkdir(exist_ok=True)
    (D / "notes" / f"notes_{grille}_brouillon.json").write_text(
        json.dumps(sortie, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{grille} : {len(notes)} groupes-années, bornes : "
          f"{ {k: round(v, 4) if v else v for k, v in bornes.items()} }")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--grille", choices=("v2", "v3", "toutes"), default="toutes")
    grilles = ("v2", "v3") if ap.parse_args().grille == "toutes" else (ap.parse_args().grille,)
    mandats, _, _ = E.charger_referentiel()
    tp, rares = propos()
    ts = sanctions(mandats)
    for g in grilles:
        calculer(g, mandats, tp, rares, ts)


if __name__ == "__main__":
    main()
