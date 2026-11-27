# Cartes interactives GTA 6 : notes techniques (relevé du 27/11/2026)

Résumé : **Game8 est la seule source exploitable avec coordonnées**. Elle expose un JSON public (1 438 marqueurs) et des tuiles WebP. GTABase a la carte la plus riche (115 catégories), mais ses données de marqueurs sont **obfusquées** : je ne les ai pas décodées. MapGenie, qui alimente IGN et AS/Meristation, interdit explicitement le scraping : je n'ai rien extrait.

Fichier produit : `map_markers.json`, avec 1 438 marqueurs Game8 avec coordonnées et 78 easter eggs GTABase sans coordonnées (texte de la liste affichée sur la page).

---

## 1. Game8 : exploitable (JSON + tuiles)

Pages : carte complète https://game8.co/games/GTA-6/archives/638636. Chaque page « locations » embarque la même carte filtrée : flamants https://game8.co/games/GTA-6/archives/639239, armes uniques 638610, etc.

### Source des marqueurs
- Le HTML contient un conteneur `#react-new_map_tool-wrapper` avec `data-react-props='{"toolStructuralMappingId":"911", "options":"{\"selectedTargets\":\"Cocaine Flamingo\"}", "toolStructuralMapping":{"id":"911","updatedAt":…}}'`.
- Le bundle `https://assets.game8.co/vite/assets/Index-CPe_uC32.js` charge **`GET https://game8.co/api/tool_structural_mappings/911.json?updatedAt=<ts>`**. La requête est publique, sans authentification, en `application/json` (≈1,3 Mo). Le paramètre `updatedAt` ne sert qu'à contourner le cache : deux valeurs différentes ont renvoyé le même contenu (1 438 marqueurs).
- Structure :
  - `toolKey` = `"gta6map"`, `tileLayerMode` = true, `maxZoom` = 8, `maxTileZIndex` = 5, `fileExtension` = `"webp"`
  - `tileMaps` = `[{"title":"Leonida","mapDirectoryName":"gta6tilemap"}]`
  - `areas` = `[{"title":"Leonida","url":"https://img.game8.co/4thy5mbic5acluup97yszv7ywq82"}]` : image unique de fond, utilisée si le mode tuiles est désactivé.
  - `classificationGroups` : groupes de catégories (voir plus bas)
  - `coordinateArraySchema.coordinates[]` : les marqueurs, avec les champs `id, title, description, classification, region (zone), area ("Leonida"), coordinate ("lat,lng" en chaîne), pinIcon, popupImage, htmlContent (tableau HTML avec l'URL de la capture d'écran), url (guide lié), youtubeId, timerCron, collectionItemId`.
- Autres endpoints vus dans le bundle mais non utilisés : `/api/tool_structural_mappings/{id}/checks` (progression de l'utilisateur, connexion requise), `/coordinates/{cid}/comments` et `/suggested_pins`.

### Système de coordonnées
- Leaflet avec `crs: L.CRS.Simple`, `minZoom 0`, `maxZoom 8`.
- Constantes du bundle : `Re = 187.5`, `bounds = [[0,0],[187.5,187.5]]`, `maxBounds = [[-93.75,-93.75],[281.25,281.25]]`, centre initial `[93.75, 93.75]`.
- Le champ `coordinate` est stocké dans un **espace 0–256** sous la forme `"lat,lng"`. La conversion vers Leaflet se trouve dans `cursorPinCalculation-CuNOaY1B.js` : `latLng = floor(v * 187.5/256 * 100)/100` (l'inverse vaut `v * 256/187.5`).
- Orientation vérifiée sur les données : la 1re valeur (lat) croît vers le **nord** (Key Lento ≈ 38–63, Ambrosia ≈ 170). La 2e valeur (lng) croît vers l'**est** (Capri/Belpoint ≈ 80–95, Vice City ≈ 140–175).
- Étendue observée des 1 438 marqueurs : lat 36.68–225.10, lng 68.38–191.55.
- Coordonnées normalisées pour un fond de carte d'origine haut-gauche : `x = lng/256`, `y = (256 - lat)/256`.

### Tuiles (fond de carte)
- Modèle : **`https://assets.game8.co/tools/map/gta6tilemap/{z}_{x}_{y}.webp`**, avec `tileSize 187.5` et `maxNativeZoom 5` (de 6 à 8, Leaflet agrandit les tuiles du niveau 5).
- Les indices `y` sont **négatifs**, conséquence de CRS.Simple : au zoom z, `x ∈ [0, 2^z-1]` et `y ∈ [-2^z, -1]`, la ligne `-2^z` étant au nord. Exemples relevés dans la page : `2_0_-4.webp` … `2_3_-1.webp`. Code HTTP vérifié : `0_0_-1.webp` → 200, `5_10_-10.webp` → 200. Aucune tuile n'a été conservée.
- Pour un marqueur, la tuile au zoom z vaut `tx = floor(lng/256 * 2^z)` et `ty = floor(-lat/256 * 2^z)`.
- Icônes des catégories : URL `pinIcon` (img.game8.co).

### Catégories Game8 (classification et effectif dans le JSON)
- **Vehicles** : Gas Station (57), Garage (12), Mod Shop (12), Pay n Spray (18), Car Wash (6), Standout Vehicle (124), Yellow Scoop Container (6), Randy Vehicle (22), Anime Car (0), Airport (5), Helicopter (56)
- **Clothing Stores** : Casual and Street (16), Sportswear (11), Formal (10), Souvenir and Swimwear (24), Thrift (5), Footwear (17), Hair and Beauty (17), Tattoos (10), Electronics (15)
- **Collectibles** : Book (16), Collectible Card (127), Meditation Spot (10), Underwater Discovery (6), Book Swap (7), Unique Weapon (104), Cocaine Flamingo (52)
- **WAiNK Scan Locations** : Landmarks (31), Curiosities (35), Sculptures (23)
- **Weapon Stores** : Everyday (10), Premium (6), Hunting (2), Pawn (6)
- **Points of Interest** : Strip Club (3), Safe House (2), Hospital (6)
- **Illegal Operations** (casses / opérations de gangs) : Final Chapter (2), Guardia Brothers (3), Kingfishers (3), Kolts & Associates (5), La Polilla Negra (1), PTT Youngin$ (2), San4San (2), Other Criminals (6)
- **Activities** : Clubs (4), Gyms (9), Shooting Range (2), Golf Course (5), Pool Opponent (13), Small Bank (14), Large Bank (8)
- **Food and Drink** : Convenience Store (72), Fast Food (21), Cafes and Takeout (87), Liquor Store (14), Bars (121), Street Food (118)
- **Stunts** : Stunt Jump (25), Under the Bridges (1), Knife Flights (1), Base Jumps (2)
- **Hors groupe** : Door Code (3), Unique Playlist (5)

Limites : Game8 **n'a pas de catégorie easter eggs**. Plusieurs catégories sont encore incomplètes : 52 flamants sur 125, 6 découvertes sous-marines sur 33, 25 stunt jumps sur 130. Le guide est signalé « work in progress ».

### Conditions d'utilisation (visibles)
- Pied de page Game8 : *« We refuse the right to reuse or repost content taken without our permission such as data or images to other sites. »* Republier les données ou les images Game8 demande donc leur accord. Usage raisonnable possible : référencer (lien vers la page ou le marqueur) plutôt que recopier ; à valider côté produit.
- `https://game8.co/robots.txt` a répondu HTTP 202 avec un corps vide, donc aucune règle n'a pu être lue.

## 2. GTABase : très riche mais données obfusquées (non extraites)

Page : https://www.gtabase.com/gta-6/map/ (filtre `?feature=<slug>`, par ex. `?feature=easter-eggs`, `?feature=cocaine-flamingos`, `?feature=hidden-packages`).

- Moteur : Leaflet 1.9.4 + markercluster, scripts `/images/gta-6/maps/gtab-map/{map.js,store.js,icons.js}`.
- Configuration en clair (`window.GTAB_CONFIG`) : `tilePath '/images/gta-6/maps/tiles/in-game/'`, `maxNativeZoom 6`, `extraZoom 1`, sauvegarde « mybase », proposition de lieux via `/index.php?option=com_ajax&group=system&plugin=gtabmap&format=raw`.
- Tuiles : **`https://www.gtabase.com/images/gta-6/maps/tiles/in-game/{z}/{z},{y},{x}.jpg`**, 256 px, grille « in-game » `[34,34,167,206]`. Le CRS est personnalisé (`Z(x,y) = L.latLng(y,x)`, unité `Bt = 32768/(4·2^6) = 128`, décalage `Ve = 16384`), ce qui évoque un repère de type coordonnées monde de ±16 384. Autres images : vue d'ensemble `…/maps/locations/gta-6-interactive-map-all-locations.webp`, icônes `…/gtab-map/icons/game-blip-*.webp`.
- **Marqueurs** : `window.GTAB_MARKERS_DATA`, une chaîne d'environ 2,7 Mo dans un JS mis en cache (`/media/com_jchoptimize/cache/js/…4d2cdea6….js`, avec un repli sur `/images/gta-6/maps/gtab-map/markers.js`). Le JSON y est **chiffré par substitution de caractères** et `map.js` le décode à l'exécution. J'y vois une mesure volontaire contre l'extraction : **je ne l'ai pas décodée**. `window.GTAB_CATEGORIES` (groupes et catégories) est en clair.
- Ce qui reste exploitable sans contourner l'obfuscation : chaque page `?feature=…`, une fois rendue, affiche une liste texte (numéro, nom, zone, description, ancre `#easter-egg-027`) **sans coordonnées**. J'ai ainsi repris les **78 easter eggs** de `?feature=easter-eggs` dans `map_markers.json` avec `coords: null`. Le JSON-LD `ItemList` de la page donne 115 catégories et leurs compteurs (ex. Easter Egg 121, Hidden Package 147, Cocaine Flamingo 113, Meteorite 136, Safe 307, Yellow Loot Box 586, Standout Vehicle 254, Unique Weapon 115). Les compteurs ne concordent pas : 121 dans le JSON-LD contre 78 dans la liste affichée.
- Catégories GTABase (slugs `?feature=`) : bank, fence, gang-operation, kitty-litter-lab, payday-loan, safe, smash-n-grab, towable-atm, mural, ahol-street-art, base-jump, book-swap, cocaine-flamingos, comics, hidden-packages, easter-eggs, knife-flight, luxury-watch, magazine, style-magazine, meditation, message-bottle, meteorite, stunt-jumps, treasure, shipwreck, underwater, under-the-bridge, playlist, waink-curiosity, waink-landmark, waink-sculpture, waink-peewee, waink-noflusher, yellow-loot-box, scoop-container, 18 sets de cartes (card-*), arcade, basketball, car-meet, drone-race, fishing, gang-compound, golf, gym, hunting, mini-golf, parachuting, pool, race, race-challenge, random-event, shooting-range, garages, helipads, safehouses, bus-stop, car-wash, ev-charger, gas-station, vehicle-mod-shop, pay-n-spray, public-transport, airports, ferry-terminals, standout-vehicle, vehicle-rental, vehicle-request, vehicle-spawn, wyman-car, ammu-nation, weapon-spawn, unique-weapon, magasins de vêtements (clothing, clothing-*), electronics, footwear, haircut, phone-store, tattoo, bar, cafe-takeout, convenience-store, food-and-drink, liquor-store, street-food, atm, city-town, fire-station, hospital, landmark, marinas, nightclub, police-station.
- robots.txt : n'interdit que des chemins techniques (`/administrator/`, `/*wblapi=`, recherche, profils). Aucune licence de réutilisation des données affichée.

## 3. MapGenie / IGN / AS (Meristation) : interdits au scraping

- La page AS/Meristation (https://en.as.com/meristation/guides/interactive-map-of-gta-6-…-f202611-n/) **intègre simplement l'iframe MapGenie** `https://mapgenie.io/grand-theft-auto-6/maps/leonida?embed=light`.
- La carte IGN (https://www.ign.com/maps/gta-6/leonida) est elle aussi un MapGenie (`mapGenieGameId 353`, `mapId 1100`). Tuiles `https://tiles.mapgenie.io/games/grand-theft-auto-6/leonida/day-v2/{z}/{y}/{x}.jpg` (et `night-v3`), zoom 8–17 (tuiles natives jusqu'à 16), centre initial lat 0.4164 / lng -0.6614 : CRS géographique factice, comme sur toutes les cartes MapGenie. Le HTML IGN ne contient pas de marqueurs. La page mapgenie.io contient `window.mapData` (sections Locations / Collections / Activities, groupes, catégories), les marqueurs étant chargés à part.
- **Le robots.txt de mapgenie.io (Ziff Davis, aussi propriétaire d'IGN) interdit expressément** toute collecte automatisée, la fouille de texte et de données et la création de jeux de données. Je n'ai donc rien extrait ni conservé de MapGenie ni d'IGN. Firecrawl refuse par ailleurs de scraper ign.com.

## 4. Recommandations pour la base
1. **Coordonnées** : utiliser `map_markers.json` (source Game8) en gardant le repère d'origine (`lat`/`lng` 0–256) et la conversion ci-dessus. Pour afficher ces points, il faut le même fond de carte, puisque les repères Game8, GTABase et MapGenie sont tous différents. Référencer les tuiles Game8 par URL fonctionne techniquement, mais leur réutilisation est soumise à l'accord de Game8 (cf. §1).
2. **Pas de recalage automatique entre sources** : aucune coordonnée commune n'a été extraite de GTABase ou de MapGenie. Un recalage demanderait des points d'appui (ex. ponts, phares) relevés à la main.
3. Les catégories Game8 qui correspondent aux besoins sont : collectibles (Book, Collectible Card, Cocaine Flamingo, Meditation, Underwater, Book Swap, Unique Playlist, WAiNK), véhicules (Standout Vehicle, Randy Vehicle, Helicopter, Airport, Yellow Scoop Container), armes (Unique Weapon + Weapon Stores), casses (Small/Large Bank et Illegal Operations), plus Door Code et Stunts. Pour les easter eggs, seule la liste GTABase sans coordonnées est disponible.
