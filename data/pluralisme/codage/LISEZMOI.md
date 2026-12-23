# Codage des extraits (grille v2)

1. `a_coder_<leg>.csv` : extraits masqués, ordre tiré au sort (produits par
   `scripts/extraits_pluralisme.py`, graine publiée ; rejouer la 17e avec
   `--jusquau` et la date `seances_jusqu_au` de `../extraits/volumes_<leg>.json`).
2. `passe_a_<leg>.csv` (Claude Opus, consigne `../consignes/consigne_A.md`) et
   `passe_b_<leg>.csv` (Claude Sonnet, consigne `../consignes/consigne_B.md`, ordre inverse) :
   deux codages automatiques indépendants, chacun fait dans des sessions neuves qui ne
   voyaient que le fichier masqué, par lots de 120 extraits pour la 17e (60 pour les lots refaits), de 80 pour la 15e.
   Jamais modifiés après dépôt.
3. `accord_<leg>.json` : accord entre les deux passes avant arbitrage (test 1 de la grille).
4. (abandonné le 22/12/2026) `a_arbitrer_<leg>.csv` : extraits soumis à Florent, à savoir tous les désaccords et les
   `incertain`, plus 100 accords tirés au sort (contrôle, test 1b). **L'arbitre ne doit
   pas ouvrir ce fichier** : il dit lesquels sont des contrôles. L'arbitrage se fait dans
   l'outil d'arbitrage, qui ne montre ni les réponses des passes ni le motif.
5. `final_<leg>.csv` : décision finale, `oui` seulement si les deux passes disent `oui` (grille v2, sans arbitrage humain), avec les deux réponses et leurs raisons ; `une_seule_passe_oui` = 1 marque les cas laissés de côté par cette règle prudente.

Ne pas ouvrir `../extraits/cle_*.jsonl` avant la fin de l'arbitrage : ce fichier lève
l'aveugle (orateur, groupe, date, lien vers le compte rendu).

Incident de la 17e, passe B : trois lots (08, 10, 11) avaient été codés en bloc, avec une
raison générique répétée, sans lecture réelle de chaque extrait. Ils ont été écartés avant
toute comparaison et recodés en lots de 60 avec une consigne qui interdit tout codage
automatique.

Incident de la 15e, passe A : le lot 12 rendu ne correspondait pas au lot (78 lignes, ids
dans un autre ordre). Il a été écarté avant toute comparaison et recodé en entier. Les
autres lots des deux passes ont été vérifiés : mêmes ids, même ordre, une raison propre à
chaque extrait.

Fuites du masquage relevées par les codeurs de la 15e : quelques noms restent en clair
(« M'jid El Guerrab », nom avec apostrophe ; « Olivia Grégoire » ; un prénom seul,
« Jean-Luc », en interjection). Les extraits concernés sont marqués `reconnu` = 1. À
corriger dans `construire_masque` pour la prochaine extraction.

Essai 1 (`essai1/`) : premières passes A et B, faites avec les consignes sans règles de
décision. L'accord était insuffisant (alpha 0,66 pour la 17e, 0,60 pour la 15e). Les
règles de décision ont été écrites d'après les désaccords de la 17e, puis les deux
législatures ont été recodées entièrement, en sessions neuves, par lots de 80 extraits
(passe B dans l'ordre inverse). Les fichiers à la racine de `codage/` sont ceux de ce
second codage. La liste d'arbitrage de l'essai 1 n'a plus d'usage.

Règle ajoutée à la grille v2 après le codage (élections étrangères hors C1b) : aucune décision finale n'est changée, le seul `oui` C1b retenu (15e) vise le Gouvernement français.
