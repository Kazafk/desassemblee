"""Tests du pipeline présidentielle (python -m unittest discover -s scripts -p "test_*.py")."""
import copy
import random
import unittest

import build_presidentielle as bp

FICHE = {
    "slug": "jeanne-test",
    "nom": "Jeanne Test",
    "parti": "Parti test",
    "groupe_an": None,
    "statut": "declare",
    "statut_date": "2026-05-12",
    "statut_source": {"url": "https://exemple.fr/annonce"},
    "programme_officiel": None,
    "maj": "2026-12-18",
    "mesures": [
        {
            "id": f"jeanne-test-eco-{i}",
            "axe": "economie",
            "resume": "Mesure d'essai.",
            "citation": None,
            "direction": d,
            "source": {"url": "https://exemple.fr/p", "type": "programme", "date": None},
            "verification": "non_verifiee",
        }
        for i, d in enumerate([-2, -2, -1, 0])
    ],
}


class TestValidation(unittest.TestCase):
    def test_fiche_conforme(self):
        self.assertEqual(bp.valider(FICHE, "jeanne-test.json"), [])

    def _erreurs(self, modif):
        c = copy.deepcopy(FICHE)
        modif(c)
        return bp.valider(c, "jeanne-test.json")

    def test_mesure_sans_source_refusee(self):
        self.assertTrue(self._erreurs(lambda c: c["mesures"][0].pop("source")))

    def test_url_invalide_refusee(self):
        self.assertTrue(self._erreurs(lambda c: c["mesures"][0]["source"].update(url="exemple.fr")))

    def test_source_interdite_refusee(self):
        self.assertTrue(self._erreurs(
            lambda c: c["mesures"][0]["source"].update(url="https://fr.wikipedia.org/wiki/X")))

    def test_direction_hors_bareme_refusee(self):
        self.assertTrue(self._erreurs(lambda c: c["mesures"][0].update(direction=3)))
        self.assertTrue(self._erreurs(lambda c: c["mesures"][0].update(direction=0.5)))

    def test_citation_sans_verification_refusee(self):
        self.assertTrue(self._erreurs(lambda c: c["mesures"][0].update(citation="« texte »")))

    def test_statut_non_source_refuse(self):
        self.assertTrue(self._erreurs(lambda c: c.pop("statut_source")))

    def test_date_fantaisiste_refusee(self):
        self.assertTrue(self._erreurs(lambda c: c.update(statut_date="mai 2026")))
        self.assertTrue(self._erreurs(lambda c: c.update(statut_date="2026-02-31")))

    def test_slug_different_du_fichier(self):
        self.assertTrue(bp.valider(FICHE, "autre.json"))


class TestScores(unittest.TestCase):
    def test_echelle(self):
        rng = random.Random(0)
        self.assertEqual(bp.score_axe([2, 2, 2], rng)["score"], 10)
        self.assertEqual(bp.score_axe([-2, -2, -2], rng)["score"], -10)
        self.assertEqual(bp.score_axe([-2, 0, 2], rng)["score"], 0)

    def test_seuil_minimal(self):
        self.assertIsNone(bp.score_axe([2, 2], random.Random(0)))

    def test_intervalle_encadre_le_score(self):
        s = bp.score_axe([-2, -1, -1, 0, 1, -2, -1], random.Random(0))
        self.assertLessEqual(s["ci"][0], s["score"])
        self.assertGreaterEqual(s["ci"][1], s["score"])

    def test_scores_candidat(self):
        s = bp.scores_candidat(FICHE["mesures"], FICHE["slug"])
        self.assertEqual(s["economie"]["score"], -6.25)
        self.assertIsNone(s["societe"])
        self.assertIsNone(s["general"])          # il faut économie ET société
        self.assertEqual(s, bp.scores_candidat(FICHE["mesures"], FICHE["slug"]))  # reproductible


class TestCouchesParti(unittest.TestCase):
    SCORES = {"parties": [{
        "slug": "xx", "name": "Parti X", "name_short": "X", "color": "#000", "family": "centre",
        "scores": [
            {"year": 2024, "score": 1.0, "source": "ches_anchor"},
            {"year": 2025, "score": 2.0, "source": "pca_calibrated", "scope": "tous", "ci": [1, 3]},
            {"year": 2026, "score": 2.5, "source": "pca_calibrated", "scope": "tous", "ci": [2, 3]},
            {"year": 2026, "score": 9.9, "source": "pca_calibrated", "scope": "solennels"},
            {"year": 2026, "score": -1.0, "source": "pca_calibrated", "scope": "tous", "axis": "galtan"},
        ],
    }]}

    def test_dernier_score_tous_scrutins(self):
        p = bp.couches_parti(self.SCORES)["xx"]
        self.assertEqual(p["votes"]["general"]["score"], 2.5)
        self.assertEqual(p["votes"]["societe"]["score"], -1.0)
        self.assertEqual(p["experts"]["general"]["score"], 1.0)

    def test_construire(self):
        c = copy.deepcopy(FICHE)
        c["groupe_an"] = "xx"
        data = bp.construire([c], self.SCORES)
        self.assertEqual(data["meta"]["n_mesures"], 4)
        self.assertEqual(data["candidats"][0]["parti_couches"]["nom_court"], "X")
        self.assertEqual(data["candidats"][0]["verification_bilan"]["non_verifiee"], 4)


class TestPrudence(unittest.TestCase):
    DOM = {"exemple-tv.fr": "Exemple TV"}

    def _m(self, url, type_, verif):
        return {"axe": "economie", "direction": 2, "verification": verif,
                "source": {"url": url, "type": type_}}

    def test_sous_domaine_reconnu(self):
        self.assertEqual(bp.media_prudence("https://www.exemple-tv.fr/a", self.DOM), "Exemple TV")
        self.assertIsNone(bp.media_prudence("https://pasexemple-tv.fr/a", self.DOM))

    def test_presse_engagee_non_comptee(self):
        m = bp.annoter_prudence(self._m("https://www.exemple-tv.fr/a", "presse", "source_lue"), self.DOM)
        self.assertFalse(m["comptee"])

    def test_declaration_comptee_seulement_si_lue(self):
        u = "https://www.exemple-tv.fr/a"
        self.assertTrue(bp.annoter_prudence(self._m(u, "declaration", "source_lue"), self.DOM)["comptee"])
        self.assertFalse(bp.annoter_prudence(self._m(u, "declaration", "extrait_recherche"), self.DOM)["comptee"])

    def test_autre_media_compte(self):
        m = bp.annoter_prudence(self._m("https://autre.fr/a", "presse", "non_verifiee"), self.DOM)
        self.assertTrue(m["comptee"])
        self.assertIsNone(m["prudence"])

    def test_score_ignore_les_non_comptees(self):
        ms = [dict(self._m("https://autre.fr/a", "presse", "source_lue"), direction=-2) for _ in range(3)]
        ms += [bp.annoter_prudence(self._m("https://www.exemple-tv.fr/a", "presse", "source_lue"), self.DOM)]
        self.assertEqual(bp.scores_candidat(ms, "x")["economie"]["score"], -10)
        self.assertEqual(bp.scores_candidat(ms, "x")["economie"]["n"], 3)


REGISTRE = {
    "verifie_le": "2026-12-18",
    "entrees": [
        {"id": "jeanne-test-as-01", "nature": "engagement", "type_engagement": "promesse",
         "date_fait": "2026-03",
         "resume": "Propose un plan.", "citation": "un plan contre l'antisémitisme",
         "qualifie_par": None,
         "source": {"url": "https://exemple.fr/plan", "type": "programme", "date": None}},
        {"id": "jeanne-test-as-02", "nature": "condamnation", "date_fait": "2025",
         "resume": "Condamnée en appel.", "citation": "a été condamnée",
         "qualifie_par": "Cour d'appel de Paris", "definitif": False,
         "source": {"url": "https://exemple.fr/arret", "type": "presse", "date": "2025-04-02"}},
    ],
}


class TestRegistre(unittest.TestCase):
    DOMAINES = {"cnews.fr": "CNews"}

    def _erreurs(self, modif):
        c = copy.deepcopy(FICHE)
        c["antisemitisme"] = copy.deepcopy(REGISTRE)
        modif(c["antisemitisme"])
        return bp.valider(c, "jeanne-test.json", self.DOMAINES)

    def test_registre_conforme(self):
        self.assertEqual(self._erreurs(lambda r: None), [])

    def test_citation_obligatoire(self):
        self.assertTrue(self._erreurs(lambda r: r["entrees"][0].update(citation=None)))

    def test_qualifie_par_obligatoire_hors_engagement(self):
        self.assertTrue(self._erreurs(lambda r: r["entrees"][1].update(qualifie_par=None)))

    def test_definitif_obligatoire_pour_condamnation(self):
        self.assertTrue(self._erreurs(lambda r: r["entrees"][1].pop("definitif")))

    def test_media_engage_refuse(self):
        self.assertTrue(self._erreurs(
            lambda r: r["entrees"][0]["source"].update(url="https://www.cnews.fr/x")))

    def test_nature_inconnue(self):
        self.assertTrue(self._erreurs(lambda r: r["entrees"][0].update(nature="rumeur")))

    DECISION = {"juridiction": "Cour de cassation, chambre criminelle", "date": "2025-09-02",
                "numero": "24-82.963", "solution": "Rejet",
                "url": "https://www.legifrance.gouv.fr/juri/id/JURITEXT000052267048",
                "citation": "REJETTE le pourvoi", "lu_dans": "archives open data de la DILA"}

    def test_decision_lue_conforme(self):
        self.assertEqual(self._erreurs(
            lambda r: r["entrees"][1].update(decisions=[dict(self.DECISION)])), [])

    def test_decision_sans_citation_refusee(self):
        d = dict(self.DECISION, citation="")
        self.assertTrue(self._erreurs(lambda r: r["entrees"][1].update(decisions=[d])))

    def test_entourage_exige_personne_et_decision(self):
        def modif(r):
            r["entrees"][1].update(nature="entourage")
        self.assertEqual(len(self._erreurs(modif)), 2)

        def complet(r):
            r["entrees"][1].update(nature="entourage", personne="X, porte-parole",
                                   decision_candidat="L'a maintenu.")
        self.assertEqual(self._erreurs(complet), [])

    def test_registre_racisme_valide_de_la_meme_facon(self):
        c = copy.deepcopy(FICHE)
        c["racisme"] = copy.deepcopy(REGISTRE)
        self.assertEqual(bp.valider(c, "jeanne-test.json", self.DOMAINES), [])
        c["racisme"]["entrees"][1].pop("definitif")
        errs = bp.valider(c, "jeanne-test.json", self.DOMAINES)
        self.assertTrue(errs and "racisme/" in errs[0])

    CONTESTATION = {"par": "des responsables de plusieurs bords", "motif": "le passé du parti",
                    "citation": "sa présence est contestée",
                    "source": {"url": "https://exemple.fr/marche", "type": "presse", "date": "2023-11-12"}}

    def test_type_engagement_obligatoire(self):
        self.assertTrue(self._erreurs(lambda r: r["entrees"][0].pop("type_engagement")))
        self.assertTrue(self._erreurs(lambda r: r["entrees"][0].update(type_engagement="geste")))

    def test_type_engagement_reserve_aux_engagements(self):
        self.assertTrue(self._erreurs(lambda r: r["entrees"][1].update(type_engagement="acte")))

    def test_contestation(self):
        self.assertEqual(self._erreurs(
            lambda r: r["entrees"][0].update(contestation=dict(self.CONTESTATION))), [])
        sans = dict(self.CONTESTATION, citation="")
        self.assertTrue(self._erreurs(lambda r: r["entrees"][0].update(contestation=sans)))
        engage = dict(self.CONTESTATION, source={"url": "https://www.cnews.fr/x"})
        self.assertTrue(self._erreurs(lambda r: r["entrees"][0].update(contestation=engage)))

    def test_bilan(self):
        b = bp.bilan_registre(REGISTRE)
        self.assertEqual((b["engagement"], b["condamnation"], b["procedure"]), (1, 1, 0))
        self.assertEqual(b["engagements"], {"acte": 0, "promesse": 1, "presence": 0, "contestes": 0})
        self.assertIsNone(bp.bilan_registre(None))


if __name__ == "__main__":
    unittest.main()
