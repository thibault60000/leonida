# Dernière Sortie

Répertoire non officiel de GTA VI : énigmes, casses, véhicules, armes, collectibles et points de non-retour de chaque chapitre, avec carte de Leonida, captures et récompenses.

Site statique, sans build ni dépendance : HTML, CSS et JavaScript (Leaflet chargé depuis unpkg).

## Structure

| Chemin | Rôle |
|---|---|
| `site/` | Le site : `index.html`, `app.js`, `styles.css` |
| `data/gta6.json` | Données fusionnées lues par le site (seul fichier de données en ligne) |
| `data/raw/` | Données brutes par thème, traductions, captures supplémentaires |
| `data/SCHEMA.md` | Format d'une fiche |
| `data/SYNTHESE.md` | Synthèse de la collecte |
| `scripts/consolidate.py` | Fusionne `data/raw/*` en `data/gta6.json` |
| `vercel.json` | Redirige `/` vers `/site/` |
| `.vercelignore` | N'envoie que `site/` et `data/gta6.json` à Vercel |

## Lancer en local

```bash
python3 -m http.server 8642
```

Puis ouvrir http://localhost:8642/site/

Le serveur doit tourner à la racine du dépôt : le site charge `../data/gta6.json`.

## Mettre à jour les données

Après une modification dans `data/raw/` :

```bash
python3 scripts/consolidate.py
```

Le script dédoublonne les fiches, retire les images d'hébergeurs qui bloquent l'affichage, ajoute les captures supplémentaires et les traductions, et classe les récompenses.

## Déployer sur Vercel

Importer le dépôt GitHub dans Vercel avec ces réglages :

- Framework Preset : **Other**
- Build Command : vide
- Output Directory : vide (racine du dépôt)

Chaque push sur la branche de production redéploie le site, les autres branches créent des prévisualisations.

## Sources et droits

Données compilées le 27/11/2026 depuis Game8, GTABase, PowerPyx, GameSpot, VGC, Push Square et d'autres. Chaque fiche cite ses sources. Le fond de carte, les coordonnées et une partie des captures viennent de Game8, dont les conditions interdisent la republication sans accord : à garder pour un usage personnel.

Guide de fan, sans lien avec Rockstar Games.
