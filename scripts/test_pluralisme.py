"""Tests du repérage du chapitre III (python -m unittest discover -s scripts -p "test_*.py")."""
import json
import re
import unittest
from datetime import date

import extraits_pluralisme as ep
from common import ROOT


class Dictionnaire(unittest.TestCase):
    def test_entrees_valides(self):
        d = json.loads((ROOT / "data" / "pluralisme" / "dictionnaire.json").read_text(encoding="utf-8"))
        ids = [e["id"] for e in d["entrees"]]
        self.assertEqual(len(ids), len(set(ids)), "identifiants en double")
        for e in d["entrees"]:
            self.assertIn(e["critere"], {"C1b", "C2b", "C3a", "C4b"})
            re.compile(e["motif"], re.I)

    def test_grille_figee(self):
        grille = (ROOT / "data" / "pluralisme" / "GRILLE.md").read_text(encoding="utf-8")
        self.assertRegex(grille, r"Statut : v\d")


class Nettoyage(unittest.TestCase):
    def test_didascalies_retirees(self):
        t = "Vous êtes des menteurs ! (Exclamations sur les bancs du groupe RN (vives).) Je reprends."
        self.assertEqual(ep.nettoyer(t), "Vous êtes des menteurs ! Je reprends.")

    def test_presidence_exclue(self):
        for nom in ["M. le président", "Mme la présidente", "Mme la présidente."]:
            self.assertTrue(ep.PRESIDENCE.match(nom))
        self.assertFalse(ep.PRESIDENCE.match("M. Jean Président"))


class Masquage(unittest.TestCase):
    def setUp(self):
        noms = {"Marine Le Pen", "§Le Pen", "Jean Petit", "§Petit"}
        groupes = {"PO1": ("RN", "Rassemblement National"), "PO2": ("LFI-NFP", "La France insoumise - Nouveau Front Populaire")}
        self.m = ep.construire_masque(noms, groupes)

    def test_personnes_groupes_partis(self):
        t = self.m("Madame Le Pen, Marine Le Pen et la France insoumise, le RN et le Modem.")
        for mot in ["Le Pen", "Marine", "insoumise", "RN", "Modem"]:
            self.assertNotIn(mot, t)
        self.assertIn("[PERSONNE]", t)
        self.assertIn("[PARTI]", t)

    def test_nom_commun_preserve(self):
        # un nom de famille qui est aussi un mot n'est masqué qu'après une civilité
        self.assertEqual(self.m("Un Petit pas. M. Petit répond."), "Un Petit pas. [PERSONNE] répond.")

    def test_mots_courants_preserves(self):
        t = "Ensemble, avec les militants de terrain, nous avancerons pour la France."
        self.assertEqual(self.m(t), t)


class LectureDila(unittest.TestCase):
    XML = ("<PublicationDANBlanc><Metadonnees><LegislatureNumero>15</LegislatureNumero></Metadonnees>"
           "<CompteRendu><Metadonnees><dateSeance>2018-01-16</dateSeance><numSeanceJour>1</numSeanceJour></Metadonnees>"
           "<Para><Orateur href='http://x/15/tribun/fiches_id/123.asp'><Nom>M. Jean Test.</Nom></Orateur> Premier.</Para>"
           "<Para>Suite de la même intervention.</Para>"
           "<Para><Orateur href='http://x/15/tribun/fiches_id/456.asp'><Nom>Mme Autre.</Nom></Orateur> Réponse.</Para>"
           "</CompteRendu></PublicationDANBlanc>").encode()

    def test_continuation_rattachee(self):
        (uid, jour, _, paras), = list(ep.lire_cri_dila(self.XML, "CRI_20180117_001.xml"))
        self.assertEqual(jour, date(2018, 1, 16))
        self.assertEqual(len(paras), 2)
        self.assertEqual(paras[0][0], "123")
        self.assertIn("Suite de la même intervention", paras[0][2])
        self.assertNotIn("Jean Test", paras[0][2])


class Groupes(unittest.TestCase):
    def test_groupe_a_date(self):
        mandats = {"123": [(date(2024, 7, 8), date(2024, 7, 18), "X"), (date(2024, 7, 19), date(2100, 1, 1), "Y")]}
        self.assertEqual(ep.groupe_a_date(mandats, "123", date(2024, 7, 10)), "X")
        self.assertEqual(ep.groupe_a_date(mandats, "123", date(2025, 1, 1)), "Y")
        self.assertIsNone(ep.groupe_a_date(mandats, "999", date(2025, 1, 1)))


if __name__ == "__main__":
    unittest.main()
