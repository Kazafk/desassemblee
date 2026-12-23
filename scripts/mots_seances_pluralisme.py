"""
Chapitre III : mots prononcés par groupe et par séance, pour le bootstrap sur les séances
(test 5 de la grille). Mêmes règles de comptage que extraits_pluralisme.traiter.
Sortie : data/pluralisme/extraits/mots_seances_<leg>.json

Usage : python scripts/mots_seances_pluralisme.py 15|17 [--jusquau AAAA-MM-JJ]
"""
import argparse
import json
import sys
from collections import defaultdict
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import extraits_pluralisme as E  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("leg", choices=("15", "17"))
    ap.add_argument("--jusquau", type=date.fromisoformat)
    a = ap.parse_args()
    mandats, _, _ = E.charger_referentiel()
    debut, fin = E.LEGISLATURES[a.leg]
    if a.jusquau:
        fin = min(fin, a.jusquau)
    lecteur = E.seances_17 if a.leg == "17" else E.seances_15
    out = {}
    for uid, jour, _, paras in lecteur():
        if not (debut <= jour <= fin):
            continue
        v = defaultdict(int)
        for num, nom, t in paras:
            t = E.nettoyer(t)
            if not t or E.PRESIDENCE.match(nom):
                continue
            g = E.groupe_a_date(mandats, num, jour)
            if g is not None:
                v[g] += len(t.split())
        out[uid] = {"date": jour.isoformat(), "mots": dict(v)}
    p = E.DOSSIER / "extraits" / f"mots_seances_{a.leg}.json"
    p.write_text(json.dumps(out, ensure_ascii=False) + "\n", encoding="utf-8")
    print(a.leg, len(out), "séances")


if __name__ == "__main__":
    main()
