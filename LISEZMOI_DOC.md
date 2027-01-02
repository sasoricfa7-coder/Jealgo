# 📚 Doc EVA — premier test (page 11 + accueil)

![EVA](https://img.shields.io/badge/EVA-v0.0.0--PreAlpha-0A7BFF) ![Pages](https://img.shields.io/badge/pages-1%2F23-orange) ![Statut](https://img.shields.io/badge/statut-premier%20test-yellow)

## 🧪 Pour voir tout de suite (30 secondes)

```bash
cd doc
python3 -m http.server 8000
# ouvre http://localhost:8000/ dans une fenêtre privée
```
Teste : menu à gauche (sections repliables), recherche `Ctrl K`, thème clair/sombre, **Copier**, table des matières à droite, correction des exercices (clic sur « Voir la correction »).
⚠️ Le bouton **▶ Exécuter** ne marche que si `doc/` est **dans le dépôt JeAlgo** (même site). Voir l'étape ci-dessous.

## 🔗 Brancher à JeAlgo (à faire par toi, 2 petits repères)

| Fichier | Où | Quoi |
|---|---|---|
| `doc/` | racine du dépôt JeAlgo (à côté de `index.html`) | copie le dossier tel quel |
| `index.html` | bloc `<div id="menu-plus">`, juste **avant** la ligne du bouton `ouvrirSignalement()` | ajoute : `<button class="btn" onclick="window.location.href='doc/index.html'">📚 Documentation</button>` |
| `sw.js` | constante `CACHE` | `'jealgo-v12'` → `'jealgo-v13'` |
| `sw.js` | tableau `CORE`, après `'modules/evana.js', 'evana/evana.json'` | ajoute une virgule puis colle le contenu de `generateur/liste_sw.txt` |

💡 Pourquoi dans le menu ⋯ : la barre du haut est déjà pleine. Le menu ⋯ contient déjà thème, export et signalement.

## 🛡️ Ce que fait « ▶ Exécuter »
1. Range le programme comme fichier JeAlgo : `documentation/11_si_simple_03.algo`.
2. L'ouvre dans l'éditeur de JeAlgo (même onglet).
3. **Ne perd rien** : si l'élève avait un brouillon non enregistré, il est rangé dans `brouillons/avant_doc.algo` (puis `_2`, `_3`…). Si l'élève avait modifié un exemple déjà ouvert, l'ancienne version est aussi rangée là.
4. Si le navigateur refuse le stockage : message FR // EN qui invite à utiliser « Copier ».

Testé pour de vrai (Chrome, JeAlgo + doc servis ensemble) : menu → doc, Exécuter → programme dans l'éditeur, brouillon sauvé.

## ⚙️ Le générateur (je m'en occupe)
`generateur/generer.py` lit `generateur/pages/*.txt`, **exécute chaque programme sur le vrai tag v0.0.0-PreAlpha**, copie les vraies sorties et les vrais messages d'erreur. Si un exemple ne marche pas (ou si une erreur « attendue » n'arrive pas), il **s'arrête** : aucune fonction d'EVANA ne peut se glisser dans la doc.
Contrôles automatiques : ≥ 4 exercices corrigés et exactement 3 exercices libres par page.

## 📝 Les pages non écrites
Elles sont dans le menu, grisées « bientôt ». Chaque lot suivant : 5 à 6 pages.
