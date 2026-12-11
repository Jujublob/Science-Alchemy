# ⚗️ Science Alchemy

Site de type *Infinite Craft* / *Little Alchemy* : on part de 4 éléments de base (Eau, Feu, Terre, Air) et on les glisse l'un sur l'autre pour en créer de nouveaux. Chaque combinaison est inventée par un modèle de l'[AI Horde](https://aihorde.net), appelé directement depuis le navigateur — aucun backend, aucune clé d'API payante (clé anonyme de l'AI Horde).

## Jouer

Ouvrez `index.html` (ou déployez le dossier tel quel sur GitHub Pages / Netlify / n'importe quel hébergeur statique) et c'est parti :

- **Glisser-déposer** un élément sur un autre → l'IA décide du résultat.
- **Clic** sur plusieurs éléments (jusqu'à 10) puis bouton **⚗️ Combiner** → combinaison multi-éléments.
- L'IA répond avec **un ou plusieurs noms d'éléments séparés par le symbole `|`** — chaque nom devient un élément du jeu (les noms identiques aux éléments combinés sont ignorés).
- **Clic** sur un élément de la liste à droite → le remettre sur le plateau.
- Barre de recherche, compteur de découvertes, sauvegarde automatique dans le navigateur (localStorage).

## Sélection des modèles

À chaque combinaison, le jeu tire un modèle au hasard avec des **probabilités pondérées** :

| Rang | Type de modèles | Poids |
|------|-----------------|-------|
| S | Gros modèles scientifiques (Qwen 35B, Cydonia 24B, MeroMero 26B…) | 10 |
| A | Intermédiaires fiables (Apertus 8B, Gemma 4 E4B) | 5 |
| B | Orientés narration (Lunaris, Stheno…) | 2 |
| C | Très petits modèles (0.6B – 3B) | 0.4 |

Le tirage interroge d'abord [`/api/v2/status/text/models`](https://aihorde.net/api/v2/status/text/models) pour connaître les workers en ligne : un modèle tiré mais hors ligne est mis de côté et le tirage est relancé (jusqu'à 4 essais par combinaison). Le modèle qui a répondu est affiché dans la notification de résultat.

## Fichiers

- `index.html` — structure de la page
- `style.css` — thème sombre « laboratoire »
- `app.js` — logique du jeu, client AI Horde (génération asynchrone + polling) et tirage pondéré des modèles
