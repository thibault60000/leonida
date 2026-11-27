# Schéma d'une entrée (data/raw/<categorie>.json = tableau JSON d'entrées)

{
  "id": "kebab-case-unique",
  "name": "Nom en jeu (anglais tel qu'affiché dans le jeu)",
  "name_fr": "Nom/descr. courte en français (optionnel)",
  "category": "vehicle | weapon | heist | mystery | collectible | missable | side-mission | activity | property | outfit | other",
  "subcategory": "texte libre (ex: supercar, melee, easter-egg, stranger-mission...)",
  "character": "Jason | Lucia | both | unknown",
  "chapter_from": 1,                 // chapitre à partir duquel c'est faisable (null si inconnu)
  "missable": true,                  // devient-il impossible plus tard ?
  "missable_after": "Nom de la mission point de non-retour (ou null)",
  "missable_chapter": 1,             // chapitre où ça se perd (ou null)
  "value_usd": 250000,               // montant (prix, gain, payout) en $ en jeu, null si inconnu
  "value_kind": "reward | price | payout | sell_value | null",
  "location": {
    "region": "ex: Vice City, Leonida Keys, Grassrivers, Port Gellhorn, Ambrosia, Mount Kalaga...",
    "area": "quartier / lieu précis",
    "description": "comment s'y rendre, repères",
    "coords": null,                  // {x, y} ou {lat, lng} si la source fournit des coordonnées de carte
    "map_url": "lien vers une carte interactive pointant le lieu si dispo"
  },
  "prerequisites": ["mission X terminée", "niveau de relation...", "heure de la journée..."],
  "steps": ["étape 1 en français", "étape 2", "..."],
  "rewards": ["ce qu'on obtient"],
  "images": [{"url": "URL directe de l'image (jpg/png/webp)", "caption": "ce qu'elle montre", "source": "URL de la page"}],
  "sources": ["URL1", "URL2"],
  "confidence": "high | medium | low",   // high = confirmé par 2+ sources concordantes
  "notes": "contradictions entre sources, doutes, variantes"
}
