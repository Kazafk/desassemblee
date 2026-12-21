"""Constantes partagées du pipeline Désassemblée."""
from pathlib import Path

ROOT = Path(__file__).parent.parent

# Sessions législatives couvertes (clés en str, cohérent avec le champ
# `session` de l'API CLAIR)
SESSIONS = ["14", "15", "16", "17"]

# Plages d'années approximatives de chaque législature
SESSION_YEARS = {
    "14": (2012, 2017),
    "15": (2017, 2022),
    "16": (2022, 2024),
    "17": (2024, 2030),
}

# Session active : toujours re-fetchée, jamais servie depuis le cache
CURRENT_SESSION = "17"

# --- Sénat ---
# Le Sénat n'a pas de législatures (renouvellement de moitié tous les 3 ans,
# sessions d'octobre à septembre) : ses scores sont calculés par année
# civile, chaque année servant de « session » au calcul.
SENAT_FIRST_YEAR = 2012


def senat_years(last_year: int) -> dict[str, tuple[int, int]]:
    """{"2012": (2012, 2013), ...} : une « session » par année civile."""
    return {str(y): (y, y + 1) for y in range(SENAT_FIRST_YEAR, last_year + 1)}
