# Protocole de collecte et de codage — Présidentielle 2027

Ce document fixe les règles suivies pour alimenter `data/presidentielle/candidats/*.json`.
Il s'applique à toute mise à jour, qu'elle soit faite à la main ou par un agent.

## Principes

1. **Rien sans source.** Chaque mesure pointe vers une URL publique et datée.
   Une mesure sans source n'entre pas dans le fichier.
2. **Source primaire d'abord.** Par ordre de préférence :
   `programme` (document ou site officiel du candidat ou de son parti) >
   `texte_parlementaire` (proposition de loi, amendement, vote) >
   `declaration` (discours, interview, tribune — citée par un média identifié) >
   `presse` (article qui rapporte une position, faute de mieux).
3. **Méfiance.** On ne reprend pas un site agrégateur, un comparateur, un wiki ou un
   contenu militant adverse comme source d'une position. On ne déduit pas une position
   de l'étiquette du parti : s'il n'y a pas de prise de position trouvée, il n'y a pas
   de mesure.
4. **Vérification explicite.** Le champ `verification` dit honnêtement ce qui a été fait :
   - `source_lue` : la page source a été ouverte et le contenu y a été lu ;
   - `extrait_recherche` : la page n'a pas été ouverte ; la position figure dans la
     synthèse du moteur de recherche, qui désigne cette URL ou dont le titre correspond
     sans ambiguïté (affiché « vue en recherche ») ;
   - `non_verifiee` : la position ressort des recherches, mais l'URL citée est seulement
     la plus plausible.
   Une `citation` textuelle n'est renseignée que si le texte exact a été vu
   (`source_lue` ou `extrait_recherche`). On n'invente jamais de citation.
5. **Périmètre.** Tous les candidats, déclarés ou non ; le statut est visible.
   Les positions d'un candidat non déclaré sont les siennes (ou celles du parti qu'il
   dirige), jamais un programme présidentiel supposé.

   Quand la page est lue et **ne porte pas** la mesure, on cherche une autre source ; à
   défaut, la mesure est retirée de la fiche et consignée dans `ecartees.json` (avec le
   motif), d'où elle pourra revenir si une source valable est trouvée. Une remarque née
   de la lecture (source ancienne, précision) va dans le champ `note_verification`.
6. **Médias à ligne engagée.** Certains médias ont une ligne éditoriale ouvertement
   partisane ; leur liste est dans `medias_prudence.json` (liste éditoriale, révisable).
   Ils ne sont pas interdits, mais :
   - on n'y prend que les **propos du candidat lui-même** (interview, discours diffusé),
     jamais le compte rendu ou le commentaire qu'en fait le média, ni ce qu'il rapporte
     des positions d'un adversaire ;
   - on leur préfère toujours la source primaire ou un média de référence : dès qu'une
     autre source porte la même position, elle remplace celle-ci ;
   - la mesure est signalée sur le site, et elle **n'entre dans le score** que s'il s'agit
     d'une `declaration` dont la page a été lue (`source_lue`). Un article (`presse`) de
     ces médias est affiché mais n'est jamais compté.

## Statuts de candidature

`declare` (a annoncé sa candidature) · `investi` (désigné par son parti ou une primaire) ·
`pressenti` (cité, n'a pas annoncé) · `retire` · `empeche` (inéligible ou renoncement contraint).
Le statut porte lui-même une source et une date.

## Axes et barème

Chaque mesure est rattachée à **un** axe et reçoit une **direction** entière de −2 à +2.
0 = position médiane ou ambivalente. On code la mesure telle qu'elle est formulée,
pas l'intention prêtée.

| Axe | −2 | +2 |
|---|---|---|
| `economie` | Fort interventionnisme et redistribution : hausse des impôts sur capital/hauts revenus, nationalisations, hausse des dépenses et des minima, retraite plus tôt, blocage des prix | Fort libéralisme économique : baisse des impôts et des dépenses publiques, réduction du nombre de fonctionnaires, recul de l'âge de la retraite, capitalisation, dérégulation |
| `societe` | Pôle libertaire/ouvert : régularisations, accueil, droits nouveaux (mœurs, minorités), dépénalisations, limitation des pouvoirs de police | Pôle autoritaire/national : restriction de l'immigration, préférence nationale, durcissement pénal, ordre, interdictions à motif identitaire ou religieux |
| `europe` | Souverainisme : sortie ou désobéissance aux traités, primauté du droit national, retour de compétences | Intégration : fédéralisme, nouvelles compétences et ressources propres de l'UE, défense européenne intégrée |
| `ecologie` | Priorité à la production et au pouvoir d'achat : recul des normes environnementales, des objectifs climatiques ou des restrictions (ZFE, ZAN, pesticides) | Écologie de rupture : planification, sortie accélérée des fossiles, interdictions, sobriété contraignante |
| `institutions` | Statu quo ou renforcement de l'exécutif | Transformation démocratique : VIe République, proportionnelle intégrale, RIC, limitation des pouvoirs présidentiels |

±1 = mesure allant dans le sens du pôle sans rupture (ajustement, inflexion).
±2 = mesure de rupture ou marqueur fort du pôle.

Le nucléaire n'est pas codé sur `ecologie` (clivage non aligné sur l'axe) : il est
enregistré avec `direction: 0` et décrit dans le résumé.

## Calcul des scores

Pour un candidat et un axe : `score = moyenne(directions) × 5`, soit une échelle
[−10, +10] homogène avec celle de Désassemblée. Le score n'est affiché qu'à partir de
3 mesures sur l'axe ; l'intervalle est un bootstrap à 95 % sur les mesures.
`general` = moyenne des scores `economie` et `societe`.

Ce score **résume un codage éditorial** : il est reproductible (le barème est public,
chaque mesure est consultable) mais il n'a pas le statut d'une mesure statistique
comme les scores de votes. Le site affiche toujours les mesures qui le composent.

## Format d'un fichier candidat

```json
{
  "slug": "prenom-nom",
  "nom": "Prénom Nom",
  "parti": "Nom du parti",
  "parti_court": "SIGLE",
  "groupe_an": "slug du parti dans docs/data/scores.json, ou null",
  "famille": "facultatif — voir ci-dessous",
  "statut": "declare",
  "statut_date": "2026-05-12",
  "statut_source": { "url": "https://…", "titre": "…", "editeur": "…" },
  "statut_note": "une phrase factuelle, facultatif",
  "programme_officiel": { "url": "https://…", "titre": "…", "date": "2026-11-02" },
  "maj": "2026-12-18",
  "mesures": [
    {
      "id": "slug-axe-01",
      "axe": "economie",
      "theme": "Retraites",
      "resume": "Une phrase neutre décrivant la mesure.",
      "citation": "Texte exact si vu, sinon null",
      "direction": -2,
      "justification": "Pourquoi cette direction, en référence au barème.",
      "source": {
        "url": "https://…",
        "titre": "Titre de la page",
        "editeur": "Site ou média",
        "type": "programme",
        "date": "2026-10-14"
      },
      "verification": "extrait_recherche"
    }
  ]
}
```

`famille` ne sert qu'à **colorer** les points (`gauche_radicale`, `gauche`, `centre`,
`droite`, `droite_radicale`, `divers`) ; elle n'entre dans aucun calcul. Sans ce champ,
la famille est celle du groupe parlementaire (`groupe_an`), à défaut `divers`.

`programme_officiel` vaut `null` tant qu'aucun programme n'est publié.
Les dates sont au format ISO ; une date inconnue vaut `null`, jamais une estimation.
