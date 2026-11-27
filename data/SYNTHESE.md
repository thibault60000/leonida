# GTA 6 — Synthèse de la collecte (27/11/2026)

Données : `data/gta6.json` (837 entrées dédoublonnées + 5 chapitres + 1 516 marqueurs de carte).
Bruts par thème : `data/raw/*.json`. Schéma : `data/SCHEMA.md`. Carte : `data/raw/MAP_NOTES.md`.
Régénérer : `python3 scripts/consolidate.py`.

| Catégorie | Entrées |
|---|---|
| Collectibles | 414 |
| Armes | 127 |
| Casses (heists) | 81 |
| Énigmes / mystères | 61 |
| Véhicules | 55 |
| Autres (armureries, recel…) | 31 |
| Activités (gains récurrents) | 28 |
| Propriétés | 18 |
| Tenues | 11 |
| Missions secondaires | 11 |

78 entrées manquables · 589 avec images · 185 avec montant · 311 avec coordonnées.

## Ton doute est fondé : il y a des points de non-retour

Pas de rejouabilité des missions. Le post-game se place **avant** « Meet Abe » (chap. 5), donc tout ce qui est perdu aux chapitres 1 à 4 l'est définitivement.

### Chapitre 1 — Just Like Paradise
- **Swamped** : le point de recel de Donnie disparaît (meilleurs prix pour la drogue). La mission « Ring the Bell! » est perdue aussi.
- **Tourist Trap** (« Take Up Mattia's Offer ») : le plus gros cutoff du jeu. On perd :
  - la maison de Jason (planque) ;
  - le portefeuille et l'argent BuckMe ; seuls les Family Savings sont conservés (5 000 $ max) ;
  - les véhicules perso, y compris le Ganado et l'Enduro + Kayak de l'Ultimate Edition ;
  - 5 magazines de Key Lento et la méditation chez Jason ;
  - le collier de Lucia ;
  - les missions Get Shirley's Rum, Steal the Scooter et Find the Lost Drugs.
- **Don Gone** : le revolver H&L .38 de Donnie et ses lunettes aviateur.

### Chapitre 2 — Paradise Lost
- **Girl's Trip** : la danse de Vicki au Delights n'est visible que juste après cette mission.
- **Checking Out** : on perd :
  - la planque du Starlet Motel ;
  - 3 cartes à collectionner (Vicki, Bryson Powers, Victor Maravilla) et 2 magazines ;
  - le Dominator Buggy de Wyman ;
  - le fusil Gutterball Moreland 850 ;
  - « Behind on Payments ».
- **Capri Cops** (mission secrète) : le CPD Moreland 850.

### Chapitre 3 — Tits Ass Drug Money
- **The Missing Link** : le pistolet Monty's 1922 (à prendre dans la salle photo).
- **Safe Word** : le Gil's Kalinga .50.
- **The Cartel Heist** : on perd :
  - l'énigme du laptop de Boobie (login MuffinsQueen15, code 92665), qui donne **la Growler de Vanessa et le garage Del Rio Boulevard** ;
  - Dubious Provenance parties 2 et 3 ;
  - Race Against Yago ;
  - le Vapid '32 Hustler ;
  - 2 magazines.

  *Les sources hésitent : Game8 situe ce cutoff au déménagement d'**Ocean Beach** (début du chap. 4).*

### Chapitre 4 — Vice City, Baby
- **Power Play** : « Bad Driver! » (20 000 $ ou la voiture de Felipe).
- **VCIA Takedown** : le LMG-6 de Francisco (uniquement pendant la fusillade) et l'espace de Kordell à l'Ajax Gym.
- **Sunset** (« Stop by the Front Desk ») : passage en 5 étoiles fixes, plus de free roam jusqu'aux 2 dernières missions, perte du Y Hotel, et « This Is a Free Call From… » (Shayna) perdue.

### Chapitre 5 — Top of the World, Ma
- **Meet Abe / Protective Custody** : point final. **Le niveau de relation Jason/Lucia est figé à ce moment-là**, et il conditionne la fin.

### Manquables hors chapitre
- **Kyle / Red Hulk** : perdu si on tue Kyle. Risque de soft-lock.
- **Fox Furry** : perdu si la police l'abat.
- **Kodak Black** : n'apparaît que pendant Welcome to Vice City.

## Les grosses énigmes à étapes (toutes documentées étape par étape)

| Énigme | Étapes | Récompense |
|---|---|---|
| Vice City / Tommy Vercetti (12 sous-stations LPL) | 23 | Chemise de Tommy et une moto |
| Tenebrae Lux | 20 | 2 fins |
| President Russo's Bunkers | 16 | Russo's 1922, Cold War 556, **tank Hauners Ridgway** |
| Alien Dreams (OVNI) | 16 | Trophée caché, bonus permanent santé/endurance/focus |
| Missing Tourists (Starlet Motel) | 15 | Gros bonus de relation |
| Project Rumba | 13 | Brainwasher 1922, focus max |
| Manhunt (Hyde Island) | 12 | Island Poacher FF-50 et 25 000 $ |
| Ghost ship du phare de St. Lucia (22 h–4 h) | 10 | Cursed Knife |
| Kyle McKittrick / Red Hulk | 10 | Allié pour certains braquages |
| Giant Crab | 9 | Crabshack VF5 |
| Fox Furry | 9 | Furry DW-9 ou 15 000 $ |
| Satan | 7 | Hellspawn Comshot 12, santé permanente |
| No Flusher | 7 | Truffade Thrax |
| Skunk Ape | 7 | 500 $ |
| The Final Flush | 8 | Endurance maximale |

## Les plus gros gains

| Activité | Montant |
|---|---|
| VCIA Takedown (chap. 4) | 250 000 $ |
| Chambre forte Lombank Downtown | 205 000 à 217 600 $ |
| Chambre forte Lombank Ocean Beach | 205 000 $ |
| The Cartel Heist (chap. 3) | 100 000 à 150 000 $ |
| Chambres fortes Fleeca Downtown / VCIA | 150 000 $ chacune |
| Distributeurs remorquables (ATM) | jusqu'à environ 104 000 $ au total |

Le code Balsero des 20 labos Kitty Litter est **1999**.

## Carte et images

- **Game8** :
  - JSON public avec coordonnées : `game8.co/api/tool_structural_mappings/911.json`, Leaflet CRS.Simple, espace 0–256 ;
  - tuiles webp jusqu'au zoom 5 ;
  - 1 438 marqueurs extraits.
  - **Ses conditions interdisent la republication des données et images sans permission.**
- **GTABase** : la carte la plus riche (images de localisation par spot), mais ses marqueurs sont chiffrés. On a seulement les liens `map_url` et les images par lieu.
- **MapGenie, IGN, AS** : le robots.txt interdit l'extraction, rien n'a été pris.

## Limites connues
- **Contradictions entre sources** : chapitre de Shayna, cutoff exact du laptop de Boobie, nombre d'ATM (25 à 168), prix de garages avec ou sans remise BuckMe Gold. Toutes sont notées dans le champ `notes`, avec un niveau de `confidence`.
- **Sites non lus** : IGN, Reddit, Mashable, GamesRadar. Les entrées concernées n'ont que les extraits de recherche.
- **Jeu sorti il y a 8 jours** : les guides évoluent encore. Une partie des entrées sont en confiance `low` (une seule source).
