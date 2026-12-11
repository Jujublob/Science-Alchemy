# Science Alchemy — carnet de combinaisons

Un jeu d'alchimie en page unique : on part de quatre éléments (Eau, Feu, Terre, Air), on les mélange, et un modèle de l'[AI Horde](https://aihorde.net) invente ce qui sort du creuset. Aucun backend, aucune clé payante — l'appel se fait depuis le navigateur avec la clé anonyme de l'AI Horde.

## Jouer

- **Glisser-déposer** un élément sur un autre pour les mélanger.
- Ou **cliquer sur plusieurs éléments** (jusqu'à dix) puis « Combiner ».
- L'IA répond toujours par **un ou plusieurs noms d'éléments séparés par `|`** — chaque nom devient un élément du carnet. Les modèles sont priés d'inventer plutôt que de répondre « ça n'existe pas » ; si l'un refuse, un autre prend le relais, et en dernier recours un nom de secours est fabriqué localement (« Fusion d'argile et de feu »).
- Cliquer un élément de l'index le remet sur le plateau. Tout est sauvegardé dans le navigateur (localStorage).

## Fiabilité des noms

Les réponses des modèles sont filtrées : sont écartés les fragments de prompt (« Output Rule 3 », « Attendue… »), les mots interdits (« aucun », « impossible »…), les noms avec chiffres, parenthèses ou symboles, les doublons et les noms identiques aux ingrédients. Une réponse vide ou refusée fait retenter un autre modèle.

## Tirage des modèles

| Rang | Type | Poids |
|------|------|-------|
| S | Gros modèles scientifiques (Qwen 35B, Cydonia 24B, MeroMero 26B…) | 10 |
| A | Intermédiaires (Apertus 8B, Gemma 4 E4B) | 5 |
| B | Orientés narration (Lunaris, Stheno…) | 2 |
| C | Très petits (0,6B – 3B) | 0,4 |

Le tirage interroge d'abord `/api/v2/status/text/models` : un modèle hors ligne est écarté et le tirage relancé (jusqu'à 4 essais). Le modèle qui a répondu est affiché dans la notification.

## Fichiers

- `index.html` — structure de la page
- `style.css` — habillage « carnet de laboratoire » : papier, encre, vert mousse en couleur principale, terre brûlée en accent
- `app.js` — logique du jeu, client AI Horde (génération asynchrone + polling), filtrage des réponses et tirage pondéré

Déployable tel quel sur GitHub Pages, Netlify ou tout hébergeur statique.
