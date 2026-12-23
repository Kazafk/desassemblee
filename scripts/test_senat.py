"""
Tests unitaires de la chaîne Sénat (fetch_senat.py et la passe
--chambre senat de compute_scores.py). Aucun accès réseau : les dumps
sont remplacés par de petits extraits écrits ici.

Lancement :  python -m unittest discover -s scripts -p "test_*.py" -v
"""
import io
import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from build_data import PARTY_META, SENAT_META, senat_party_meta, trim_senat_anchors
from common import senat_years
from compute_scores import senat_available_years, senat_mapping, slugs_for_session
from fetch_senat import (
    TYPE_DECLARATION,
    TYPE_ENSEMBLE,
    TYPE_MOTION,
    TYPE_ORDINAIRE,
    build_matrices,
    build_memberships,
    classify_scrutin,
    clean_text,
    group_at,
    iter_copy_rows,
    read_dump,
)

MAPPING_FILE = Path(__file__).parent / "groups_mapping.json"

# Extrait au format des dumps de data.senat.fr (colonnes séparées par des tabulations)
DUMP = (
    "CREATE TABLE scr (\n    sesann bigint NOT NULL\n);\n"
    "COPY scr (sesann, scrnum, code, scrint, scrdat) FROM stdin;\n"
    "2024\t1\t1\tsur l'ensemble du projet de loi\t2024-11-30 00:00:00\n"
    "2024\t2\t2\tsur l\x92amendement n\u00b0 3\t2025-01-15 00:00:00\n"
    "2010\t9\t3\tsur l'ensemble (trop ancien)\t2010-11-30 00:00:00\n"
    "\\.\n"
    "COPY autre (x) FROM stdin;\nignoré\n\\.\n"
    "COPY votsen (sesann, scrnum, senmat, posvotcod, titsencod, stavotidt, senmatdel, votsenmar) FROM stdin;\n"
    "2024\t1\tAAAAAA\t1\t0\t0\t\\N\t\\N\n"
    "2024\t1\tBBBBBB\t1\t0\t0\t\\N\t\\N\n"
    "2024\t1\tCCCCCC\t2\t0\t0\t\\N\t\\N\n"
    "2024\t1\tDDDDDD\t4\t0\t8\t\\N\t\\N\n"
    "2024\t2\tAAAAAA\t2\t0\t0\t\\N\t\\N\n"
    "2024\t2\tBBBBBB\t3\t0\t0\t\\N\t\\N\n"
    "2024\t2\tCCCCCC\t1\t0\t0\t\\N\t\\N\n"
    "2010\t9\tAAAAAA\t1\t0\t0\t\\N\t\\N\n"
    "\\.\n"
)

# memgrppol : memgrppolid, grppolcod, typapppolcod, datdeb, datfin, temvalcod,
#             evelic, evelib, evelil, eveobs, senmat
MEMGRPPOL = [
    ["1", "SOC", "M", "2020-10-01 00:00:00", None, "ACTIF", None, None, None, None, "AAAAAA"],
    ["2", "SOC", "M", "2020-10-01 00:00:00", None, "ACTIF", None, None, None, None, "BBBBBB"],
    ["3", "UMP", "M", "2020-10-01 00:00:00", "2024-12-31 00:00:00", "ANCIEN", None, None, None, None, "CCCCCC"],
    ["4", "UC", "M", "2025-01-01 00:00:00", None, "ACTIF", None, None, None, None, "CCCCCC"],
]


def parse(dump: str) -> dict[str, list[list]]:
    out: dict[str, list[list]] = {"scr": [], "votsen": []}
    for table, row in iter_copy_rows(io.StringIO(dump), {"scr", "votsen"}):
        out[table].append(row)
    return out


class TestLectureDump(unittest.TestCase):
    def test_tables_demandees_seulement(self):
        tables = parse(DUMP)
        self.assertEqual(len(tables["scr"]), 3)
        self.assertEqual(len(tables["votsen"]), 8)

    def test_null_devient_none(self):
        row = parse(DUMP)["votsen"][0]
        self.assertIsNone(row[6])

    def test_lecture_depuis_zip(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "dosleg.zip"
            with zipfile.ZipFile(path, "w") as zf:
                zf.writestr("dosleg.sql", DUMP)
            tables = read_dump(path, {"scr"})
        self.assertEqual([r[1] for r in tables["scr"]], ["1", "2", "9"])


class TestTypesDeScrutin(unittest.TestCase):
    def test_classement(self):
        self.assertEqual(classify_scrutin("sur l'ensemble du projet de loi"), TYPE_ENSEMBLE)
        self.assertEqual(classify_scrutin("sur l\x92ensemble de la proposition de loi"), TYPE_ENSEMBLE)
        self.assertEqual(classify_scrutin("sur la motion n° 1 tendant à opposer la question préalable"), TYPE_MOTION)
        self.assertEqual(classify_scrutin("sur la déclaration du Gouvernement, suivie d'un débat"), TYPE_DECLARATION)
        self.assertEqual(classify_scrutin("sur l'amendement n° 12"), TYPE_ORDINAIRE)
        self.assertEqual(classify_scrutin(None), TYPE_ORDINAIRE)

    def test_nettoyage_cp1252(self):
        self.assertEqual(clean_text("l\x92ensemble"), "l’ensemble")


class TestGroupes(unittest.TestCase):
    def setUp(self):
        self.members = build_memberships(MEMGRPPOL)

    def test_groupe_a_la_date(self):
        self.assertEqual(group_at(self.members, "CCCCCC", "2024-11-30"), "UMP")
        self.assertEqual(group_at(self.members, "CCCCCC", "2025-01-15"), "UC")

    def test_bornes_ouvertes_et_inconnu(self):
        self.assertEqual(group_at(self.members, "AAAAAA", "2099-01-01"), "SOC")
        self.assertIsNone(group_at(self.members, "AAAAAA", "2019-01-01"))
        self.assertIsNone(group_at(self.members, "ZZZZZZ", "2024-11-30"))


class TestMatrices(unittest.TestCase):
    def setUp(self):
        tables = parse(DUMP)
        self.matrices, self.types, self.stats = build_matrices(
            tables["scr"], tables["votsen"], build_memberships(MEMGRPPOL), first_year=2012)

    def test_annees_et_cles(self):
        self.assertEqual(sorted(self.matrices), [2024, 2025])     # 2010 écarté
        self.assertEqual(self.types[2024], {"2024-1|2024-11-30": TYPE_ENSEMBLE})
        self.assertEqual(self.types[2025], {"2024-2|2025-01-15": TYPE_ORDINAIRE})

    def test_agregation_par_groupe(self):
        # 30/11/2024 : SOC 2 pour ; CCCCCC encore UMP, contre ; DDDDDD non-votant ignoré
        self.assertEqual(self.matrices[2024], {"soc": {"2024-1|2024-11-30": 1},
                                               "ump": {"2024-1|2024-11-30": -1}})
        # 15/01/2025 : SOC 1 contre + 1 abstention -> -0,5 -> -1 ; CCCCCC passé à l'UC
        self.assertEqual(self.matrices[2025], {"soc": {"2024-2|2025-01-15": -1},
                                               "uc": {"2024-2|2025-01-15": 1}})

    def test_seuil_majorite(self):
        # 1 pour, 1 contre, 1 abstention -> 0 : position partagée
        scr = [["2024", "1", "1", "sur l'article 1er", "2024-11-30 00:00:00"]]
        votes = [["2024", "1", s, p, "0", "0", None, None]
                 for s, p in (("AAAAAA", "1"), ("BBBBBB", "2"), ("EEEEEE", "3"))]
        members = build_memberships(MEMGRPPOL + [
            ["5", "SOC", "M", "2020-10-01 00:00:00", None, "ACTIF", None, None, None, None, "EEEEEE"]])
        matrices, _, _ = build_matrices(scr, votes, members)
        self.assertEqual(matrices[2024]["soc"]["2024-1|2024-11-30"], 0)

    def test_groupe_peu_present_retire(self):
        # UC n'a voté qu'un scrutin sur 3 en 2025 : retiré de l'année
        scr = [["2024", str(i), "1", "sur l'amendement", f"2025-01-1{i} 00:00:00"] for i in (1, 2, 3)]
        votes = [["2024", str(i), "AAAAAA", "1", "0", "0", None, None] for i in (1, 2, 3)]
        votes.append(["2024", "1", "CCCCCC", "1", "0", "0", None, None])
        matrices, _, stats = build_matrices(scr, votes, build_memberships(MEMGRPPOL))
        self.assertEqual(sorted(matrices[2025]), ["soc"])
        self.assertEqual(stats["retires"][2025], ["uc"])


class TestCalculSenat(unittest.TestCase):
    def test_une_session_par_annee(self):
        years = senat_years(2026)
        self.assertEqual(years["2012"], (2012, 2013))
        self.assertEqual(years["2026"], (2026, 2027))

    def test_mapping_senat_recopie_par_annee(self):
        mapping = json.loads(MAPPING_FILE.read_text(encoding="utf-8"))
        per_year = senat_mapping(mapping, ["2024", "2025"])
        slugs = slugs_for_session("2025", per_year)
        self.assertEqual(slugs["ump"], "lr")
        self.assertEqual(slugs["soc"], "ps")
        self.assertIsNone(slugs["ni"])
        self.assertNotIn("_comment", per_year["session_2024"])

    def test_ancres_ches_existent(self):
        # Chaque canonique ancré doit exister dans ches_france.json, sinon
        # l'étalonnage perdrait silencieusement une ancre.
        mapping = json.loads(MAPPING_FILE.read_text(encoding="utf-8"))
        ches_path = Path(__file__).parent.parent / "data" / "processed" / "ches_france.json"
        ches_canon = {d["canonical"] for d in json.loads(ches_path.read_text(encoding="utf-8"))}
        for code, entry in mapping["senat"].items():
            if code.startswith("_") or not entry.get("ches_name"):
                continue
            self.assertIn(entry["canonical"], ches_canon, code)

    def test_annees_disponibles(self):
        with tempfile.TemporaryDirectory() as tmp:
            for y in ("2013", "2012"):
                (Path(tmp) / f"annee_{y}_vote_matrix.json").write_text("{}")
            (Path(tmp) / "annee_2012_scrutin_types.json").write_text("{}")
            self.assertEqual(senat_available_years(Path(tmp)), ["2012", "2013"])


class TestAffichageSenat(unittest.TestCase):
    def test_ancres_avant_le_groupe_retirees(self):
        scores = [
            {"year": 2019, "score": 9.5, "source": "ches_anchor"},
            {"year": 2024, "score": 7.6, "source": "ches_anchor"},
            {"year": 2026, "score": 7.6, "source": "pca_calibrated"},
        ]
        self.assertEqual([s["year"] for s in trim_senat_anchors(scores)], [2026])

    def test_ancres_conservees_quand_le_groupe_existe(self):
        scores = [
            {"year": 2014, "score": -2.3, "source": "ches_anchor"},
            {"year": 2012, "score": -3.4, "source": "pca_calibrated"},
        ]
        self.assertEqual(len(trim_senat_anchors(scores)), 2)

    def test_sans_votes_rien(self):
        self.assertEqual(trim_senat_anchors([{"year": 2024, "score": 1.0, "source": "ches_anchor"}]), [])

    def test_meta_complete_pour_chaque_ligne_du_senat(self):
        mapping = json.loads(MAPPING_FILE.read_text(encoding="utf-8"))
        canonicals = {v["canonical"] for k, v in mapping["senat"].items()
                      if not k.startswith("_") and v.get("canonical")}
        self.assertEqual(canonicals, set(SENAT_META))
        for slug, meta in senat_party_meta().items():
            for field in ("name", "name_short", "color", "family", "order"):
                self.assertIn(field, meta, f"{slug} : {field}")

    def test_familles_coherentes_avec_le_mapping(self):
        mapping = json.loads(MAPPING_FILE.read_text(encoding="utf-8"))
        meta = senat_party_meta()
        for code, entry in mapping["senat"].items():
            if code.startswith("_") or not entry.get("canonical"):
                continue
            self.assertEqual(meta[entry["canonical"]]["family"], entry["family"], code)


if __name__ == "__main__":
    unittest.main(verbosity=2)
