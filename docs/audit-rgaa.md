# Grille d'audit RGAA 4.1

Référentiel appliqué : RGAA version 4.1.2, [critères et
tests](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/). Les énoncés
cités plus bas sont relevés sur cette page, et non transposés de WCAG de mémoire.

Le lot 6 a livré le parcours avec onze contrôles verts et une non-conformité au test
13.1.3 passée au travers, demande #142, corrigée par la #143. Cette grille existe pour
cette raison : elle sépare ce qu'un outil affirme de ce qu'une personne doit vérifier.

## Comment elle se lit

La grille ne recense pas les 106 critères du référentiel. Elle recense ceux que le
pipeline ne peut pas juger. Un critère couvert par un contrôle automatique n'y figure
pas : le doublonner à la main rendrait l'audit plus long sans le rendre plus sûr.

États employés dans les cases :

| État | Sens |
| --- | --- |
| `·` | non applicable à cet écran |
| `?` | à vérifier, personne ne s'est encore prononcé |
| `ok` | conforme, avec sa trace dans « Relevés » |
| `ko` | non conforme, avec son numéro d'issue dans « Relevés » |

Une case ne porte jamais un état seul. `ok` et `ko` renvoient à une entrée de la section
« Relevés », qui dit qui a vérifié, comment, et avec quoi.

## Périmètre

Sept écrans, exigence EF-001, plus l'atelier comme page de vérification des composants :

| Clé | Route | Écran |
| --- | --- | --- |
| veille | `/` | veille |
| mode | `/mode` | mode de consommation |
| carte | `/carte` | carte |
| produit | `/produit/:id` | fiche produit, composition de menu comprise |
| panier | `/panier` | panier |
| paiement | `/paiement` | paiement |
| ticket | `/ticket` | ticket |
| atelier | `/workshop` | atelier des composants |

La composition de menu n'est pas un écran : elle vit dans la fiche d'un burger, et de lui
seul, demande #124. Elle est auditée comme un état de `produit`, section « États
d'interaction ».

## Ce que le pipeline vérifie déjà

| Contrôle | Couvre | Où |
| --- | --- | --- |
| axe-core | violations détectables sur l'état initial de chaque écran | `tests/e2e/parcours.spec.ts`, et un fichier par écran |
| `pnpm contrasts` | critère 3.2, sur les paires déclarées dans `scripts/verify-contrasts.mjs` | job « Contrast ratios » |
| `eslint-plugin-vuejs-accessibility` | erreurs de gabarit visibles à la source | job « Lint » |
| détecteur Impeccable | règles de design sur le HTML produit par `nuxt generate` | job « Design detector » |
| `pnpm layer-order`, `pnpm component-levels` | ordre de cascade et niveaux Atomic Design | jobs dédiés |

axe-core est appelé avec les étiquettes `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` et
`wcag22aa`.

Deux réserves sur cette colonne, à ne pas perdre de vue pendant l'audit :

- `tests/e2e/inactivite.spec.ts` appelle axe-core sans l'étiquette `wcag22aa`, là où les
  autres fichiers l'incluent. Le dialogue d'inactivité est donc audité sur un jeu de
  règles plus étroit que le reste du parcours, ce que traite la demande #157 ;
- le détecteur Impeccable ne voit que l'état initial des pages. Les états d'interaction
  relèvent de la demande #154.

## Ce qu'aucun outil ne voit

Quinze critères, vérifiés à la main. Les énoncés sont ceux du référentiel, abrégés ici au
sujet du critère ; le texte complet est sur la page citée en tête.

| Critère | Sujet | Famille de la grille |
| --- | --- | --- |
| 1.2 | image de décoration correctement ignorée par les technologies d'assistance | images |
| 1.3 | pertinence de l'alternative textuelle d'une image porteuse d'information | images |
| 3.1 | information jamais donnée uniquement par la couleur | couleurs |
| 7.1 | script compatible avec les technologies d'assistance | scripts |
| 7.4 | changement de contexte initié par un script : utilisateur averti ou maître | scripts |
| 8.9 | balises non employées uniquement à des fins de présentation | balises |
| 9.1 | information structurée par l'utilisation appropriée de titres | titres |
| 10.4 | texte lisible à 200 % au moins | zoom |
| 10.11 | contenu présenté sans perte à 320 pixels de large et 256 pixels de haut | zoom |
| 11.1 | chaque champ de formulaire a une étiquette | formulaires |
| 11.2 | pertinence de l'étiquette associée au champ | formulaires |
| 12.7 | lien d'évitement vers la zone de contenu principal | navigation |
| 12.8 | ordre de tabulation cohérent | navigation |
| 13.1 | contrôle de chaque limite de temps modifiant le contenu | consultation |

Un outil juge la présence, pas la pertinence : 1.3, 11.2 et 9.1 tiennent au sens du
contenu, et aucune règle automatique ne les tranchera.

Le projet vise WCAG 2.2 niveau AA, que le RGAA 4.1.2 ne transpose pas entièrement. Quatre
critères s'ajoutent donc au référentiel, sous la famille `2.2` de la grille :

| Critère WCAG | Sujet |
| --- | --- |
| 2.4.11 | prise de focus non masquée par un autre élément |
| 2.5.7 | mouvement de glissement doublé d'un équivalent simple |
| 2.5.8 | taille minimale des cibles ; le projet retient 44 × 44 pixels, au-delà des 24 × 24 du critère |
| 3.2.6 | cohérence de l'aide d'un écran à l'autre |

## Grille

Une ligne par écran, une colonne par famille.

| Écran | images | couleurs | scripts | balises | titres | zoom | formulaires | navigation | consultation | 2.2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| veille | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| mode | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| carte | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| produit | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| panier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| paiement | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| ticket | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| atelier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |

## États d'interaction

Un écran au repos ne dit pas tout. Ces états s'auditent séparément, et portent leur propre
ligne.

| État | Écran porteur | images | couleurs | scripts | balises | titres | zoom | formulaires | navigation | consultation | 2.2 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| composition de menu dépliée | produit | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| options de produit dépliées | produit | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| onglet de catégorie changé | carte | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| panier non vide | panier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| erreur de paiement affichée | paiement | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| dialogue d'inactivité ouvert | tous sauf veille, ticket et atelier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| délai du ticket prolongé | ticket | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |

## Relevés

Aucun relevé pour l'instant : la grille est écrite, elle n'est pas remplie. Les demandes
#150 à #154 la remplissent, la #155 en tire la déclaration d'accessibilité.

Forme d'un relevé :

```
### <écran> — critère <numéro>

État : ok | ko
Vérifié le : <date>
Méthode : <ce qui a été fait, et avec quoi — navigateur, lecteur d'écran, largeur>
Constat : <ce qui a été observé, pas ce qui était attendu>
Suite : <numéro d'issue si ko, rien si ok>
```

Une méthode sans outil nommé n'est pas une méthode : un relevé sous lecteur d'écran dit
lequel, et avec quel navigateur, le couple faisant partie du résultat.
