"""
Assemble les fichiers finaux pour la visualisation web :
  - docs/data/scores.json        (Assemblée nationale)
  - docs/data/scores_senat.json  (Sénat, si compute_scores.py --chambre senat a tourné)
Combine les scores calculés avec les métadonnées de partis (couleurs, noms).
"""
import json
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parent.parent
COMPUTED = ROOT / "data" / "processed" / "scores_computed.json"
OUT_DIR = ROOT / "docs" / "data"
OUT = OUT_DIR / "scores.json"
SENAT_COMPUTED = ROOT / "data" / "processed" / "scores_senat_computed.json"
SENAT_OUT = OUT_DIR / "scores_senat.json"

# Métadonnées statiques par slug canonique
PARTY_META = {
    "lfi": {
        "name": "La France insoumise",
        "name_short": "LFI",
        "color": "#BE0000",
        "family": "gauche_radicale",
        "order": 1,
    },
    "gdr": {
        "name": "Gauche Démocrate et Républicaine (PCF)",
        "name_short": "GDR/PCF",
        "color": "#8B0000",
        "family": "gauche_radicale",
        "order": 2,
    },
    "ps": {
        "name": "Parti Socialiste",
        "name_short": "PS",
        "color": "#E91E8C",
        "family": "gauche",
        "order": 3,
    },
    "eelv": {
        "name": "Les Écologistes",
        "name_short": "EELV",
        "color": "#00A550",
        "family": "gauche",
        "order": 4,
    },
    "prg": {
        "name": "Parti Radical de Gauche",
        "name_short": "PRG",
        "color": "#FF6B9D",
        "family": "centre_gauche",
        "order": 5,
    },
    "liot": {
        "name": "Libertés, Indépendants, Outre-mer et Territoires",
        "name_short": "LIOT",
        "color": "#78909C",
        "family": "centre",
        "order": 6,
    },
    "modem": {
        "name": "Mouvement Démocrate",
        "name_short": "MoDem",
        "color": "#FF8C00",
        "family": "centre",
        "order": 7,
    },
    "renaissance": {
        "name": "Renaissance (ex-LREM)",
        "name_short": "Renaissance",
        "color": "#FF6D00",
        "family": "centre",
        "order": 8,
    },
    "udi": {
        "name": "Union des Démocrates et Indépendants",
        "name_short": "UDI",
        "color": "#42A5F5",
        "family": "centre_droit",
        "order": 9,
    },
    "horizons": {
        "name": "Horizons",
        "name_short": "Horizons",
        "color": "#0288D1",
        "family": "centre_droit",
        "order": 10,
    },
    "lr": {
        "name": "Les Républicains",
        "name_short": "LR/UMP",
        "color": "#1565C0",
        "family": "droite",
        "order": 11,
    },
    "rn": {
        "name": "Rassemblement National",
        "name_short": "RN",
        "color": "#1A237E",
        "family": "droite_radicale",
        "order": 12,
    },
}

ELECTIONS = [
    {"year": 2012, "label": "Législatives juin 2012", "note": "Victoire PS"},
    {"year": 2017, "label": "Législatives juin 2017", "note": "Victoire LREM"},
    {"year": 2022, "label": "Législatives juin 2022", "note": "NUPES / Ensemble"},
    {"year": 2024, "label": "Législatives juillet 2024", "note": "Victoire NFP (1er tour)"},
]


# Sénat : mêmes lignes canoniques, libellés des groupes du Sénat
# (choix de classement arrêtés avec Florent le 21/12/2026, voir la
# section "senat" de groups_mapping.json)
SENAT_META = {
    "gdr": {"name": "Groupe communiste (CRCE-K)", "name_short": "CRCE-K"},
    "eelv": {"name": "Groupe écologiste (Écologiste puis GEST)", "name_short": "Écologistes"},
    "ps": {"name": "Groupe socialiste (SER)", "name_short": "SER (PS)"},
    "rdse": {
        "name": "Rassemblement démocratique et social européen",
        "name_short": "RDSE",
        "color": "#C9A227",
        "family": "divers_centre",
        "order": 4.5,
    },
    "renaissance": {"name": "RDPI (Renaissance, ex-LREM)", "name_short": "RDPI"},
    "horizons": {"name": "Les Indépendants - République et Territoires (Horizons)", "name_short": "Indépendants"},
    "uc": {
        "name": "Union centriste (majorité UDI)",
        "name_short": "Union centriste",
        "color": "#42A5F5",
        "family": "centre_droit",
        "order": 9,
    },
    "lr": {"name": "Les Républicains", "name_short": "LR"},
    "rn": {"name": "Union nationale pour les territoires (RN et UDR)", "name_short": "UNT (RN)"},
}

SENAT_ELECTIONS = [
    {"year": 2014, "label": "Sénatoriales sept. 2014", "note": "Renouvellement de moitié"},
    {"year": 2017, "label": "Sénatoriales sept. 2017", "note": "Renouvellement de moitié"},
    {"year": 2020, "label": "Sénatoriales sept. 2020", "note": "Renouvellement de moitié"},
    {"year": 2023, "label": "Sénatoriales sept. 2023", "note": "Renouvellement de moitié"},
    {"year": 2026, "label": "Sénatoriales sept. 2026", "note": "Renouvellement de moitié"},
]


def build_parties(computed: dict, meta_by_slug: dict) -> list[dict]:
    """Liste des partis, dans l'ordre d'affichage, avec leurs scores."""
    parties = []
    for slug, meta in sorted(meta_by_slug.items(), key=lambda x: x[1]["order"]):
        if slug not in computed:
            print(f"  Avertissement : aucun score pour '{slug}' — parti exclu")
            continue

        scores = computed[slug]
        if not scores:
            continue

        parties.append({
            "slug": slug,
            "name": meta["name"],
            "name_short": meta["name_short"],
            "color": meta["color"],
            "family": meta["family"],
            "scores": scores,
        })
    return parties


def senat_party_meta() -> dict:
    """SENAT_META complété par PARTY_META (couleur, famille, ordre)."""
    return {slug: {**PARTY_META.get(slug, {}), **meta} for slug, meta in SENAT_META.items()}


def trim_senat_anchors(scores: list[dict]) -> list[dict]:
    """
    Au Sénat, une ancre CHES n'a de sens que si le groupe existe : on retire
    les ancres antérieures au premier score de votes (ex. : pas de losanges
    RN avant la création de l'UNT en 2026).
    """
    pca_years = [s["year"] for s in scores if s["source"].startswith("pca")]
    if not pca_years:
        return []
    first = min(pca_years)
    return [s for s in scores if s["source"] != "ches_anchor" or s["year"] >= first]


def write_output(out: Path, parties: list[dict], elections: list[dict], sources: list[str], method: str) -> None:
    output = {
        "meta": {
            "updated": str(date.today()),
            "sources": sources,
            "method": method,
            "scale": "[-10, +10] — gauche (négatif) à droite (positif)",
            "note": "Points ◆ = ancre CHES (enquête académique). Points ● = PCA sur votes.",
        },
        "parties": parties,
        "elections": elections,
    }
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{out.name} exporte -> {out}")
    print(f"{len(parties)} partis, années couvertes :")
    for p in parties:
        years = [s["year"] for s in p["scores"]]
        print(f"  {p['name_short']:20s} {min(years)}–{max(years)} ({len(years)} pts)")


def main() -> None:
    if not COMPUTED.exists():
        print(f"ERREUR : {COMPUTED} introuvable — lance d'abord compute_scores.py")
        return

    computed = json.loads(COMPUTED.read_text(encoding="utf-8"))
    write_output(
        OUT, build_parties(computed, PARTY_META), ELECTIONS,
        sources=[
            "API CLAIR — votes AN (sessions 14-17)",
            "Chapel Hill Expert Survey, vagues 2014/2019/2024 (chesdata.eu)",
        ],
        method="PCA sur votes parlementaires AN, calibrée sur CHES (variable lrgen)",
    )

    if not SENAT_COMPUTED.exists():
        print(f"(Sénat : {SENAT_COMPUTED.name} absent, scores_senat.json non reconstruit)")
        return

    senat = json.loads(SENAT_COMPUTED.read_text(encoding="utf-8"))
    senat = {slug: trim_senat_anchors(scores) for slug, scores in senat.items()}
    write_output(
        SENAT_OUT, build_parties(senat, senat_party_meta()), SENAT_ELECTIONS,
        sources=[
            "Open data du Sénat (data.senat.fr) — bases DOSLEG et Sénateurs, depuis 2012",
            "Chapel Hill Expert Survey, vagues 2014/2019/2024 (chesdata.eu)",
        ],
        method="PCA sur votes au Sénat par année civile, calibrée sur CHES (variable lrgen)",
    )


if __name__ == "__main__":
    main()
