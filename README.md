# Borne de commande — Bun & Co

Borne de commande tactile pour une enseigne de restauration rapide fictive, « Bun & Co ».
Le projet reproduit le parcours complet d'une borne en restaurant : choix du mode de
consommation, navigation dans la carte, composition de menus, personnalisation des
produits, panier, paiement simulé et édition d'un ticket avec numéro de commande.

## Objectifs

- Un parcours utilisateur crédible, utilisable au doigt comme au clavier.
- Une conformité RGAA 4.1 dont la part outillée est vérifiée à chaque demande de fusion,
  et la part manuelle tenue dans une grille d'audit.
- Une logique métier pure, testée sans DOM, séparée de l'affichage.
- Un historique de commits lisible, un lot fonctionnel à la fois.

## Stack

| Domaine | Choix |
| --- | --- |
| Framework | Nuxt 4 en génération statique (`nuxt generate`) |
| Langage | TypeScript en mode strict |
| Styles | SCSS organisé en ITCSS, ordre appliqué par `@layer`, Atomic Design, mobile first |
| Tests unitaires | Vitest |
| Tests end-to-end | Playwright, avec audit axe-core sur chaque écran |
| Qualité | ESLint, Prettier, `eslint-plugin-vuejs-accessibility`, détecteur de design Impeccable |
| Spécifications | GitHub Spec Kit |
| Design system | Impeccable |
| Intégration continue | GitHub Actions |
| Hébergement | GitHub Pages |

## Architecture

Trois couches, une seule direction de dépendance.

```
app/pages, app/components, app/composables     interface
app/utils                                      fonctions pures d'affichage
        ↓
app/services                                   services
        ↓
app/domain                                     métier
```

Le domaine ne connaît ni les services ni l'interface, ni Vue, ni le DOM, ni le navigateur.
Les services connaissent le domaine. L'interface connaît les deux, par les composables.

Ces frontières ne sont pas seulement écrites : ESLint les applique. Un import interdit
fait échouer `pnpm lint`, donc le pipeline, donc la fusion.

| Module | Couche | Rôle |
| --- | --- | --- |
| `app/domain/types.ts` | métier | vocabulaire du domaine |
| `app/domain/money.ts` | métier | montants en centimes entiers, et leur arithmétique |
| `app/domain/menu-rules.ts` | métier | forfaits de taille, substitutions autorisées |
| `app/domain/pricing.ts` | métier | prix d'une ligne, total du panier |
| `app/domain/cart.ts` | métier | ajout, quantités, limites, retrait |
| `app/domain/order.ts` | métier | numéro de commande, confirmation |
| `app/domain/catalogue.ts` | métier | consultation pure d'une liste de produits |
| `app/domain/ports.ts` | métier | contrats avec le monde extérieur |
| `app/domain/errors.ts` | métier | erreurs du domaine |
| `app/domain/session.ts` | métier | délais de la borne : inactivité, sursis, retour en veille |
| `app/utils/format-euros.ts` | interface | conversion d'un montant en euros, seul endroit qui divise par cent |
| `app/services/catalogue-data.ts` | services | les vingt-sept références de la carte |
| `app/services/static-catalogue.ts` | services | catalogue servi depuis les données livrées |
| `app/services/http-catalogue.ts` | services | catalogue servi par la route préconstruite |
| `app/services/session-draft-store.ts` | services | commande en cours, dans le stockage de session |
| `server/api/catalogue.json.get.ts` | services | route du catalogue, exécutée au build |

Le catalogue n'est pas lu depuis les données livrées par l'interface : il est servi par
`server/api/catalogue.json.get.ts`, route Nitro déclarée dans `nitro.prerender.routes`.
Elle est donc exécutée une fois au build et sa réponse écrite dans
`.output/public/api/catalogue.json`. Du vrai code d'API, aucun processus à l'exécution.

Le client la consomme par `createHttpCatalogueGateway`, jamais par un `fetch` écrit dans un
composant. La passerelle est le seul endroit où le chemin est écrit et où
`useRuntimeConfig().app.baseURL` est préfixé : sur GitHub Pages le site est servi sous
`/bun-and-co/`, et une URL absolue partant de la racine renverrait un 404. Le calcul
tarifaire, lui, reste local et synchrone : aucun prix n'est demandé au réseau.

### Visuels des produits

Les photographies des vingt-sept références viennent de Pixabay, et sont versionnées avec le
dépôt dans `app/assets/images/products/`, en deux tailles : 340 px pour les grilles de carte,
640 px pour la fiche produit.

Elles sont récupérées une fois, à la main, par `pnpm fetch-images`. Un appel à chaque
construction rendrait le rendu non reproductible — deux constructions successives donneraient
deux photographies —, dépendrait d'un quota et imposerait une clé à l'intégration continue.
Celle-ci reste donc hors ligne.

```bash
cp .env.example .env     # puis renseigner PIXABAY_API_KEY
pnpm generate            # le script lit la carte préconstruite
pnpm fetch-images        # --force pour retélécharger un visuel existant
```

La clé ne sert qu'à ce script. Un site statique n'a aucun secret : tout ce qui est livré au
navigateur est lisible, donc rien de sensible ne doit y entrer. `app/services/product-images.ts`
est produit par le script et porte les crédits — photographe et page d'origine — que Pixabay
demande d'afficher.

### Composants

Atomic Design, trois niveaux dans `app/components/` : `atoms`, `molecules`, `organisms`. Un
composant ne consomme que des composants d'un niveau strictement inférieur.

Les composants sont auto-importés par Nuxt sans préfixe de dossier : `<BaseButton>` et non
`<AtomsBaseButton>`. Le niveau est un plan de classement, pas une partie du nom. Un gabarit
n'écrit donc aucune ligne d'import, et ESLint ne voit pas la composition :
`pnpm component-levels` lit les gabarits et refuse un atome qui emploie une molécule.

Les styles d'un composant vivent dans `app/assets/scss/6-components/`, jamais dans un bloc
`<style>` de fichier Vue. Un style encapsulé contournerait la cascade que `@layer` établit,
et `pnpm layer-order` ne le verrait pas.

Chaque composant livré figure dans l'atelier, `app/pages/workshop.vue`, avec ses états. La
page ne fait pas partie du parcours client : elle sert à vérifier les composants au clavier
et à donner une page rendue au détecteur de design et à l'audit axe-core, deux outils qui
n'ont rien à analyser dans un fichier source.

Deux règles s'appliquent à tout le domaine.

**Les montants sont des entiers de centimes**, garantis par un type nominal. En JavaScript,
`5.90 + 1.20 + 0.80` vaut `7.9000000000000004`, et l'erreur s'accumule au fil des lignes.
La conversion en euros n'a lieu qu'à l'affichage.

**Le domaine lève plutôt que de rendre une valeur par défaut.** Un panier tarifé à zéro ou
une ligne silencieusement ignorée produiraient un ticket faux, bien plus difficile à
diagnostiquer qu'une erreur levée au premier appel.

## Direction visuelle

Fast-food américain : rouge `#e4002b` pour l'action, jaune `#ffd100` pour la mise en avant,
vert `#11703a` pour ce qui est acquis — confirmé, inclus, disponible. Fonds blancs,
photographies bord à bord, traits d'encre épais et ombres pleines, capitales condensées.

La couleur ne vient pas des fonds mais des éléments. Une surface beige sous une
photographie l'éteint ; le blanc la laisse à sa propre couleur, et ce sont les titres, les
pastilles de prix et les onglets qui portent le rouge et le jaune.

Chaque combinaison de couleurs employée par un composant est déclarée dans
`scripts/verify-contrasts.mjs` et mesurée à chaque demande de fusion. Le jaune fait
exception à un détail près : son contraste contre le blanc vaut 1,46:1, il ne dessine donc
jamais une forme sans un trait d'encre autour.

Les choix et leurs raisons sont dans `DESIGN.md`.

## Accessibilité

Le référentiel appliqué est le RGAA 4.1, qui transpose WCAG 2.1 niveau AA, complété par
les critères ajoutés par WCAG 2.2 au même niveau. Les critères suivis de près sont les
contrastes, l'accès clavier complet, la visibilité de la prise de focus, la restitution des
changements de contexte au lecteur d'écran, l'étiquetage des options produit, la limite de
temps d'inactivité de la borne et une taille de cible tactile minimale de 44 × 44 pixels.

Quatre contrôles tournent à chaque demande de fusion : la vérification des contrastes de
la palette, les règles d'accessibilité d'ESLint sur le balisage, un audit axe-core sur
chaque écran traversé par les tests end-to-end, et le détecteur de design Impeccable sur
le rendu construit.

Ils ne couvrent pas tout le référentiel. Une part de ses critères ne se laisse juger par
aucun outil — les limites de temps, l'ordre de tabulation, la pertinence d'une alternative
ou d'une étiquette, la visibilité de la prise de focus, le texte à 200 %, le contenu à
320 pixels de large. Ceux-là se vérifient
à la main, et leur état écran par écran est tenu dans `docs/audit-rgaa.md`. Le lot 6 a
livré l'écran de ticket avec onze contrôles verts et une non-conformité au test 13.1.3 :
la grille existe pour que cet écart soit visible plutôt que supposé absent.

## Référencement

La borne elle-même n'a aucune valeur de référencement : son contenu se trouve derrière des
interactions et ne répond à aucune intention de recherche. Le référencement se limite donc
à la page vitrine : métadonnées, Open Graph, URL canonique, données structurées
`Restaurant` et `Menu`, `robots.txt` et `sitemap.xml` générés au build.

## Développement

Prérequis : la version de Node déclarée dans `.nvmrc`, et la version de pnpm déclarée par
le champ `packageManager` de `package.json`.

```bash
nvm use
pnpm install
pnpm dev            # serveur de développement
pnpm generate       # rendu statique
pnpm serve:static   # sert le rendu construit, comme un hébergeur statique
```

Vérifications. Chacune est un job distinct dans l'intégration continue, exécuté en
parallèle des autres : un échec de formatage n'empêche plus les tests de tourner, et la
demande de fusion dit laquelle a échoué sans ouvrir le journal.

```bash
pnpm contrasts      # contrastes de la palette
pnpm format:check   # formatage
pnpm lint           # analyse statique, dont les règles d'accessibilité
pnpm typecheck      # types
pnpm test           # tests unitaires
pnpm generate       # rendu statique
pnpm layer-order    # ordre des couches dans le CSS construit
pnpm catalogue-route # route du catalogue écrite en fichier statique
pnpm component-levels # niveaux d'Atomic Design dans les gabarits
pnpm test:e2e       # parcours utilisateur et audits axe-core
```

Le navigateur des tests end-to-end s'installe une fois, par
`pnpm exec playwright install chromium`.

Les écarts serveur/client ont leur propre fichier, `tests/e2e/hydratation.spec.ts`, et leur
propre job `Hydration`. Vue ne signale ces écarts qu'en développement : le fichier
s'abstient donc hors de `E2E_SERVER=dev`, plutôt que de rendre un vert qui ne prouverait
rien.

`pnpm test:e2e` construit le site et le sert en fichiers statiques : c'est ce que
l'hébergement fera, et aucune route n'est compilée à la demande pendant que les tests
tournent. La suite passe donc en parallèle, sans reprise. `E2E_SERVER=dev` rend le serveur
de développement à qui a besoin des états d'interaction, et `E2E_SERVER=prebuilt` sert un
rendu déjà construit, ce que fait le pipeline.

## Avancement

| Lot | État |
| --- | --- |
| 0 — Dépôt et intégration continue | terminé |
| 1 — Spécifications | terminé |
| 2 — Design system | terminé |
| 3 — Socle technique | terminé |
| 4 — Domaine métier | terminé |
| 5 — Composants | terminé |
| 6 — Parcours utilisateur | terminé |
| 7 — Audit RGAA | à venir |
| 8 — Tests end-to-end | à venir |
| 9 — Build et déploiement | à venir |
| 10 — Référencement | à venir |

Les règles de contribution sont dans `CONTRIBUTING.md`, les règles de conception dans
`DESIGN.md`, les règles non négociables dans `.specify/memory/constitution.md`, la
spécification de référence dans `specs/001-parcours-commande/spec.md`, et la grille
d'audit d'accessibilité dans `docs/audit-rgaa.md`.

## Licence

MIT, voir le fichier `LICENSE`.
