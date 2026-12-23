"""Tests du registre des condamnations (python -m unittest discover -s scripts -p "test_*.py")."""
import copy
import json
import unittest

import build_condamnations as bc

SRC = {"url": "https://www.franceinfo.fr/exemple", "titre": "Titre", "editeur": "franceinfo.fr",
       "type": "presse", "date": "2026-07-07"}
REG = {
    "verifie_le": "2026-12-21",
    "partis": {"tst": {"nom": "Parti test", "anciens_noms": [], "collecte": "partielle"}},
    "entrees": [{
        "id": "tst-affaire-a", "personne": "Personne A", "type_personne": "personne_physique",
        "rattachement": {"parti": "tst", "role_au_moment_des_faits": "député",
                         "role_etabli_par": "source_presse", "periode_des_faits": "2004-2016"},
        "affaire": "Affaire test", "infractions": ["détournement de fonds publics"],
        "categorie": "probite", "anterieur_au_parti": False, "prochaine_echeance": None,
        "etat": "condamnation_definitive", "definitif": True,
        "parcours": [{"date": "2026-07-07", "juridiction": "Cour d'appel", "issue": "condamnation", "peine": None}],
        "resume": "Résumé.", "reponse": None,
        "citations": [{"texte": "Passage exact.", "source": SRC}],
        "a_verifier": [], "verifie_le": "2026-12-21",
    }],
    "ecartees": [],
}
SCORES = {"parties": [{"slug": "tst", "name": "Parti test", "name_short": "TST", "color": "#000",
                       "scores": [{"year": 2099, "score": 3.1, "source": "pca_calibrated", "scope": "tous"}]}]}


class TestRegistre(unittest.TestCase):
    def _err(self, modif):
        r = copy.deepcopy(REG)
        modif(r)
        return bc.valider(r, {"cnews.fr": "CNews"})

    def test_conforme(self):
        self.assertEqual(bc.valider(REG), [])

    def test_definitive_sans_source_du_definitif(self):
        self.assertTrue(self._err(lambda r: r["entrees"][0].update(definitif=None)))

    def test_definitif_incompatible_avec_appel(self):
        self.assertTrue(self._err(lambda r: r["entrees"][0].update(etat="condamnation_frappee_d_appel")))

    def test_etat_inconnu(self):
        self.assertTrue(self._err(lambda r: r["entrees"][0].update(etat="soupcon")))

    def test_sans_citation(self):
        self.assertTrue(self._err(lambda r: r["entrees"][0].update(citations=[])))

    def test_media_engage_refuse(self):
        self.assertTrue(self._err(lambda r: r["entrees"][0]["citations"][0]["source"].update(url="https://www.cnews.fr/x")))

    def test_parti_inconnu(self):
        self.assertTrue(self._err(lambda r: r["entrees"][0]["rattachement"].update(parti="autre")))

    def test_role_a_etablir_non_publie(self):
        r = copy.deepcopy(REG)
        r["entrees"][0]["rattachement"]["role_etabli_par"] = "a_etablir"
        out = bc.construire(r, SCORES)
        self.assertEqual(out["entrees"], [])
        self.assertEqual(out["en_verification"], {"tst": 1})

    def test_position_et_groupe(self):
        out = bc.construire(REG, SCORES)
        self.assertEqual(out["partis"]["tst"]["x"], 3.1)
        self.assertEqual(out["entrees"][0]["groupe"], "definitive")

    def test_source_officielle_exige_fiche(self):
        self.assertTrue(self._err(lambda r: r["entrees"][0]["rattachement"].update(role_etabli_par="source_officielle")))

        def avec_fiche(r):
            r["entrees"][0]["rattachement"]["role_etabli_par"] = "source_officielle"
            r["entrees"][0]["citations"][0]["source"]["type"] = "texte_officiel"
        self.assertFalse(self._err(avec_fiche))

    def test_registre_du_depot_conforme(self):
        reg = json.loads(bc.SRC.read_text(encoding="utf-8"))
        self.assertEqual(bc.valider(reg, bc.charger_medias()), [])


if __name__ == "__main__":
    unittest.main()
