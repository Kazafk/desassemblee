#!/usr/bin/env python3
"""Vérifie qu'une citation figure mot pour mot dans un texte téléchargé.

Usage : verifier_citation.py FICHIER "citation exacte"
Les espaces et retours à la ligne sont normalisés ; rien d'autre ne l'est
(ni guillemets, ni apostrophes, ni accents) : une citation doit être copiée.
Code de sortie 0 si elle y figure, 1 sinon.
"""
import html
import re
import sys


def normaliser(s: str) -> str:
    return re.sub(r"\s+", " ", s).strip()


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__, file=sys.stderr)
        return 2
    brut = open(sys.argv[1], encoding="utf-8", errors="replace").read()
    sans_balises = html.unescape(re.sub(r"<[^>]+>", " ", brut))
    citation = normaliser(sys.argv[2])
    ok = citation in normaliser(brut) or citation in normaliser(sans_balises)
    print("présente" if ok else "ABSENTE : ne pas utiliser cette citation")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
