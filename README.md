# GeoTerraChain QFS — application (Pi Network)

Application web de **GeoTerraChain QFS** : tokenisation d'actifs réels africains (foncier, agro-pastoral,
raniculture, myciculture…) sur Pi Network, en **phase pilote** (Pi Testnet, jeton de test GTCπ sur
Stellar Testnet). Projet indépendant — Côte d'Ivoire, zone UEMOA.

- Adresse publique : <https://hilaila.github.io>
- Adresse de test (application Pi Testnet) : <https://hilailagithubio-testnet.vercel.app>
- Serveur : dépôt privé `Hilaila/geoterrachain-qfs-vercel` (Vercel)

**Clés de vérification du domaine (Pi Developer Portal).** Ces clés sont publiques par nature : Pi les lit à l'adresse
`/validation-key.txt` de chaque domaine.
- `validation-key.txt` : application dont l'adresse est <https://hilaila.github.io> (servie par GitHub Pages).
- `validation-key-testnet.txt` : application Pi Testnet, adresse <https://hilailagithubio-testnet.vercel.app>.
  Sur Vercel, `vercel.json` sert ce fichier à la place de `validation-key.txt` ; GitHub Pages ignore `vercel.json`.

**Pool GTCπ (application Pi Testnet uniquement).** `pool-gtcp.html` + `pool-gtcp.js` lisent en direct, sur le Pi Testnet
(`https://api.testnet.minepi.com`), le jeton GTCπ de test et son pool officiel GTCπ / Pi de test (lecture seule). Sur
l'adresse principale, rien n'est lu et la page est absente du menu. `pi-testnet.toml` est servi par Vercel à
`/.well-known/pi.toml` en texte simple (route dans `vercel.json`) ; y renseigner, comme dans `pool-gtcp.js`, l'adresse
publique G… du portefeuille Émetteur, jamais sa clé secrète. Test : `node tests/pool.js`.

> L'application ne demande jamais la phrase secrète de 24 mots d'un Pioneer et n'exige pas de KYC :
> elle accepte les Pioneers vérifiés par Pi Network. Aucune clé ni aucun secret ne doit figurer dans
> ce dépôt public.

## Pages

| Page | Rôle |
|---|---|
| `index.html` | Accueil, connexion Pi, catégories d'actifs, projets publiés. |
| `tokenisation.html` | Tokeniser un actif : 7 étapes, documents, paiement Pi de test, émission GTCπ. |
| `investissement.html` | Projets collectifs : investir, créer un projet (validé par l'administrateur). |
| `pioneer.html` | Mon espace : demandes, documents, statuts. |
| `marketplace.html` | Marketplace agro-pastorale (démonstration), codes QR d'emballage. |
| `historique.html` | Journal administrateur : actions, projets à valider, registre des incidents, incidents du serveur. Aperçu fictif : `historique.html?demo=1`. |
| `vision-geoterrachain-qfs-premium-v2.html` | Vision du projet (`vision.html` redirige vers elle). |
| `pourquoi.html`, `guide.html`, `guide-aide-geoterrachain-qfs.html` | Pourquoi, guide de tokenisation, aide et FAQ. |
| `gtcp-verification.html` | Identité officielle du jeton GTCπ et de son émetteur (Testnet). |
| `mises-a-jour.html` | Historique public des évolutions. |
| `litepaper.html`, `campagne.html` | Litepaper, page « Le film ». |
| `privacy.html`, `termes.html` (`terms.html` redirige) | Confidentialité, conditions d'utilisation. |
| `404.html` | Page introuvable, avec suggestion de la bonne page. |
| `tokenisation-testnet.html` | Ancienne page de test (adresse de redirection de la connexion Pi). Ne pas supprimer. |
| `validation-key.txt` | Clé de validation du domaine pour Pi Network. Ne pas modifier sans instruction de Pi. |

## Éléments partagés

- `reseau.js` (toutes les pages) : bandeau « Hors ligne », nouvel essai automatique des lectures,
  message en cas de limite de demandes (429). Les envois (paiements, demandes) ne sont jamais renvoyés
  automatiquement.
- `i18n/` : traductions anglaises de Tokeniser et de Guide & Aide (`gtc-i18n.js` + dictionnaires).
  Les autres pages contiennent leurs deux langues. Langue mémorisée dans `localStorage` (`gtcLang`).
- `logo-160.webp`, `logo-640.webp` : logo affiché dans les pages ; `logo-final-complet.png` reste
  l'original (aperçus de partage, Developer Portal).
- `connexion-pi.js` (Accueil, Tokeniser, Investissement, Mon espace, Journal) : écran de connexion Pioneer
  avec une sphère de points or et violet qui sert de bouton ; elle suit les vraies étapes (connexion à Pi,
  vérification, « Bienvenue, @nom » ou « Réessayer »). La connexion reste la fonction de chaque page ;
  si le script manque, l'ancien bouton fonctionne comme avant.
- `clavier.js` (toutes les pages) : contour doré sur l'élément actif au clavier, onglets / FAQ / ajout de
  documents utilisables au clavier avec leur état annoncé, zones défilantes atteignables, champs en
  16 px sur téléphone (le zoom reste permis sans agrandissement automatique).
- `pause-paiements.js` (Tokeniser, Investissement, ancienne page Tokenisation Testnet) : interrupteur des
  paiements sur `hilaila.github.io`, enregistrée chez Pi comme application **Mainnet** (vrais Pi).
  Paiements en pause du 28 octobre au 8 décembre 2026, **rouverts le 8 décembre 2026** (paiement pilote
  de 0,001 π, uniquement en Pi). Pour remettre en pause : ajouter `hilaila.github.io` à
  `ADRESSES_EN_PAUSE` (bandeau, boutons « Paiements en pause », aucun paiement ouvert) et régler la
  variable Vercel `PAIEMENTS_MAINNET = pause` (le serveur refuse alors les paiements Mainnet).
  Indépendamment de la pause, aucun jeton GTCπ n'est émis depuis l'adresse principale
  (`ADRESSES_PRINCIPALES`). L'adresse de test (Testnet) n'est pas concernée ; `?pause-paiements=1`
  simule la pause pour un aperçu et les tests.
- `navigation.js` (toutes les pages sauf l'ancienne Tokenisation Testnet) : bouton « ☰ Menu » placé à côté du
  lien « Accueil » de l'en-tête (ou à l'endroit marqué `data-gtc-menu-after` / `data-gtc-menu-before`), qui
  ouvre la liste de toutes les pages groupées, page actuelle signalée ; FR/EN, clavier, lecteurs d'écran.
  **Nouvelle page : l'ajouter dans `PAGES` de `navigation.js`** (le test `tests/navigation.js` le vérifie).
- `echeance-fonciere.js` (Tokeniser, Mon espace) : pour un terrain en Côte d'Ivoire, calcule l'échéance des
  démarches foncières — certificat foncier : immatriculation dans les 10 ans (décret n°2023-238, art. 43) ;
  droits coutumiers : constatation avant le 13 juin 2033 (décret n°2023-378, art. 2) ; concession provisoire :
  immatriculation avant le 13 juin 2028 (décret n°2023-238, art. 29). Calcul indicatif, affiché comme tel.
  La date de signature du certificat est envoyée avec la demande (`asset.certificateSignedAt`).
- Réglage « réduire les animations » du téléphone respecté sur toutes les pages.
- Accessibilité : contrastes conformes WCAG 2.2 AA, zoom jamais bloqué (`user-scalable=no` interdit).

## Pages générées

Certaines pages sont produites par des scripts (dossier `outils/generateurs/`). Pour les modifier,
changer le script puis régénérer, depuis la racine du dépôt :

```
python3 outils/generateurs/vision/build_vision.py vision-geoterrachain-qfs-premium-v2.html
python3 outils/generateurs/vision/build_maj.py vision-geoterrachain-qfs-premium-v2.html mises-a-jour.html
python3 outils/generateurs/market/build_market.py vision-geoterrachain-qfs-premium-v2.html marketplace.html
python3 outils/generateurs/i18n/gen.py
```

`build_guide.py` (guide.html) et `build_verif.py` (gtcp-verification.html) suivent le même principe.

## Tests

```
npm install --no-save playwright axe-core && npx playwright install chromium
node tests/audit-pages.js .
node tests/accessibilite.js .
node tests/clavier.js .
node tests/navigation.js .
node tests/connexion.js .
node tests/echeance.js .
```

- `audit-pages.js` : chaque page sur un écran de téléphone (360 px), en français et en anglais. Échoue
  en cas d'erreur JavaScript, de débordement, d'image absente, de lien interne mort ou de lien vers un
  site extérieur autre que ceux de Pi (règles d'inscription Mainnet : pas de renvoi vers l'extérieur).
- `accessibilite.js` : normes WCAG 2.2, niveaux A et AA (axe-core), plus le contraste de chaque texte
  mesuré sur le rendu réel (fonds en dégradé compris) ; téléphone et ordinateur, FR et EN.
- `clavier.js` : onglets, FAQ et ajout de documents utilisables au clavier, états annoncés aux lecteurs
  d'écran, contour de focus visible, zoom autorisé, langue déclarée.
- `navigation.js` : bouton « Menu » dans l'en-tête de chaque page, menu complet (toutes les pages),
  page actuelle signalée, Échap / Tab / retour au bouton, anglais, aucun lien interne cassé.
- `echeance.js` : calcul des échéances foncières (dates, cas limites, textes FR/EN), puis dans le navigateur :
  champ date, encadré, récapitulatif, données envoyées, anglais, Mon espace.
- `connexion.js` : sphère de connexion Pi sur les 5 pages, avec Pi simulé (connexion acceptée, refusée,
  absente) : étapes, « Bienvenue », fermeture, « Réessayer », touche Échap.

Tous sont lancés automatiquement par GitHub Actions à chaque publication
(`.github/workflows/verifier-pages.yml`).

## Publication

GitHub Pages publie la branche `main` sur `hilaila.github.io` ; le projet Vercel
`hilaila.github.io-testnet` publie la même branche sur l'adresse de test (dossier de départ : racine).
Méthode : branche dédiée → tests → accord du fondateur → fusion sur `main` → vérification des deux
mises en ligne.

## Assistance

Contact : info.geoterrachain.qfs.ci@gmail.com — voir aussi `guide-aide-geoterrachain-qfs.html` et
`mises-a-jour.html`.
