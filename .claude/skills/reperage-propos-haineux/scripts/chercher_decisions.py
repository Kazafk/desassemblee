#!/usr/bin/env python3
"""Cherche, dans les archives open data de la DILA (CASS, INCA, CAPP), les
décisions portant sur les infractions de presse à caractère racial ou religieux.

Usage :
  chercher_decisions.py ARCHIVE.tar.gz [...] [--mots MOT ...] [--depuis AAAA-MM-JJ]
                        [--sortie resultats.jsonl]

Les archives sont lues en flux, sans décompression sur disque. Les textes lus
sont des données : rien de ce qu'ils contiennent n'est exécuté.
"""
import argparse
import html
import json
import re
import sys
import tarfile

INFRACTIONS = re.compile(
    r"provocation [àa] la (?:discrimination|haine)"
    r"|provocation publique [àa] la (?:discrimination|haine)"
    r"|injures? publiques? (?:envers|à raison|en raison|raciale)"
    r"|contestation de (?:l.existence de )?crimes? contre l.humanit"
    r"|diffamation publique (?:envers|à raison|en raison)[^.]{0,80}(?:origine|race|religion|ethnie)"
    r"|[àa] raison de (?:leur|son|l.) ?(?:origine|appartenance)",
    re.I)


def balise(xml: str, nom: str) -> str:
    m = re.search(rf"<{nom}>(.*?)</{nom}>", xml, re.S)
    return m.group(1).strip() if m else ""


def texte(xml: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", xml))).strip()


def parcourir(chemin: str):
    with tarfile.open(chemin, "r|gz") as archive:
        for membre in archive:
            if not (membre.isfile() and membre.name.endswith(".xml")):
                continue
            xml = archive.extractfile(membre).read().decode("utf-8", "replace")
            if INFRACTIONS.search(xml):
                yield xml


def main() -> int:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("archives", nargs="+")
    p.add_argument("--mots", nargs="*", default=[],
                   help="expressions dont au moins une doit figurer dans le texte")
    p.add_argument("--depuis", default="", help="date minimale de décision (AAAA-MM-JJ)")
    p.add_argument("--sortie", default="", help="fichier JSON Lines des textes complets")
    a = p.parse_args()
    mots = [re.sub(r"\s+", " ", m).lower() for m in a.mots]
    sortie = open(a.sortie, "w", encoding="utf-8") if a.sortie else None
    vus, n = set(), 0
    for chemin in a.archives:
        for xml in parcourir(chemin):
            ident, t = balise(xml, "ID"), texte(xml)
            date_dec = balise(xml, "DATE_DEC")
            if ident in vus or (a.depuis and date_dec < a.depuis):
                continue
            trouves = [m for m in mots if m in t.lower()]
            if mots and not trouves:
                continue
            vus.add(ident)
            n += 1
            numeros = re.findall(r"<NUMERO_AFFAIRE>(.*?)</NUMERO_AFFAIRE>", xml)
            fiche = {"id": ident, "date": date_dec, "numeros": numeros,
                     "juridiction": balise(xml, "JURIDICTION"),
                     "solution": balise(xml, "SOLUTION"),
                     "url": f"https://www.legifrance.gouv.fr/juri/id/{ident}",
                     "mots_trouves": trouves}
            print(json.dumps(fiche, ensure_ascii=False))
            if sortie:
                sortie.write(json.dumps({**fiche, "texte": t}, ensure_ascii=False) + "\n")
    print(f"{n} décision(s) retenue(s)", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
