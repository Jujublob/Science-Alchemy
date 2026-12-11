# Science Alchemy — carnet de combinaisons

Un jeu d'alchimie en **un seul fichier** (`index.html`) : on part de quatre éléments (Eau, Feu, Terre, Air), on les mélange, et un modèle de l'[AI Horde](https://aihorde.net) invente ce qui sort du creuset. Aucun backend, aucune clé payante.

## Jouer

- **Glisser-déposer** un élément sur un autre pour les mélanger.
- Ou **cliquer sur plusieurs éléments** (jusqu'à dix) puis « Combiner ».
- L'IA répond toujours par **un ou plusieurs noms séparés par `|`** ; les réponses hors-sujet (« Output Rule 3 », « ça n'existe pas »…) sont filtrées et un autre modèle retente.
- Cliquer un élément de l'index le remet sur le plateau. Tout est sauvegardé dans le navigateur (localStorage).

## Le carnet partagé sur Neocities (gratuit)

`shared-combos.js` est la **mémoire commune des mélanges déjà réalisés** : un simple fichier JavaScript posé à la racine du site Neocities, lu par tous les visiteurs au chargement (`window.SHARED_COMBOS`). Les mélanges connus donnent leur résultat instantanément, sans rappeler l'IA.

Publier les mélanges :

1. Jouer, puis cliquer **« Exporter les mélanges »** : le navigateur télécharge un `shared-combos.js` qui fusionne le carnet partagé actuel et tes mélanges locaux.
2. L'envoyer à la racine du site Neocities :
   - **Sans rien installer** : glisser-déposer le fichier sur neocities.org/dashboard, ou
   - **En ligne de commande** : `NEOCITIES_API_KEY=ta_clé node sync-neocities.mjs shared-combos.js`
     (la clé se trouve sur neocities.org → Settings → API ; elle reste dans ta variable d'environnement, jamais dans le code).

Pourquoi ce circuit ? L'API Neocities n'autorise pas les appels directs depuis le navigateur (pas de CORS), donc l'écriture passe par un upload du propriétaire. La lecture, elle, marche pour tout le monde : le fichier est public. Le tirage pondéré des modèles (S ×10 → C ×0,4) et le modèle ayant répondu sont décrits dans le bouton « Modèles » du jeu.

À noter : depuis l'assouplissement de la CSP par Neocities (changelog « Relaxed CSP for free sites »), les sites gratuits peuvent de nouveau appeler des serveurs externes — l'AI Horde fonctionne sur un compte gratuit.

## Fichiers

- `index.html` — tout le jeu : structure, style « carnet de laboratoire » et logique
- `shared-combos.js` — carnet partagé (vide au départ, rempli via « Exporter »)
- `sync-neocities.mjs` — upload optionnel du carnet vers Neocities (clé via variable d'environnement)

Déployable tel quel sur Neocities, GitHub Pages ou tout hébergeur statique.
