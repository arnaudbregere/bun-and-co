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

- la liste des étiquettes passées à axe-core vit désormais dans `tests/e2e/axe.ts`, et
  nulle part ailleurs. Recopiée dans huit appels, elle avait divergé une fois :
  `inactivite.spec.ts` omettait `wcag22aa`, et le dialogue d'inactivité était jugé sur un
  jeu plus étroit que le reste du parcours. Corrigé par la demande #157, sans qu'aucune
  violation n'apparaisse — l'écart portait sur la couverture, pas sur le composant ;
- le détecteur Impeccable ne voit que l'état initial des pages. Les états d'interaction
  relèvent de la demande #154.

## Ce qu'aucun outil ne voit

Dix-neuf critères du référentiel, vérifiés à la main, et quatre critères WCAG 2.2 en plus.
Les énoncés sont ceux du référentiel, abrégés ici au sujet du critère ; le texte complet
est sur la page citée en tête.

La liste en portait quinze à l'écriture de la grille. Cinq s'y sont ajoutés en conduisant
la demande #150 — 7.3, 10.7, 11.10, 12.9 et 12.11 — après lecture du référentiel plutôt
que de mémoire. Le nombre n'est donc pas répété ailleurs dans le dépôt : cette page est le
seul endroit qui le porte.

| Critère | Sujet |
| --- | --- |
| 1.2 | image de décoration correctement ignorée par les technologies d'assistance |
| 1.3 | pertinence de l'alternative textuelle d'une image porteuse d'information |
| 3.1 | information jamais donnée uniquement par la couleur |
| 7.1 | script compatible avec les technologies d'assistance |
| 7.3 | script contrôlable par le clavier et par tout dispositif de pointage |
| 7.4 | changement de contexte initié par un script : utilisateur averti ou maître |
| 8.9 | balises non employées uniquement à des fins de présentation |
| 9.1 | information structurée par l'utilisation appropriée de titres |
| 10.4 | texte lisible à 200 % au moins |
| 10.7 | prise de focus visible sur chaque élément qui la reçoit |
| 10.11 | contenu présenté sans perte à 320 pixels de large et 256 pixels de haut |
| 11.1 | chaque champ de formulaire a une étiquette |
| 11.2 | pertinence de l'étiquette associée au champ |
| 11.10 | contrôle de saisie employé de manière pertinente |
| 12.7 | lien d'évitement vers la zone de contenu principal |
| 12.8 | ordre de tabulation cohérent |
| 12.9 | aucun piège au clavier dans la navigation |
| 12.11 | contenu additionnel au survol ou au focus atteignable au clavier |
| 13.1 | contrôle de chaque limite de temps modifiant le contenu |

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

Une ligne par écran, une colonne par critère. Les colonnes sont des critères et non des
familles : la demande #150 a conclu sur 12.7 sans rien dire de 12.8, et une colonne
« navigation » n'aurait pu porter ni l'un ni l'autre.

Thèmes 1 à 9 du référentiel :

| Écran | 1.2 | 1.3 | 3.1 | 7.1 | 7.3 | 7.4 | 8.9 | 9.1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| veille | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| mode | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| carte | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| produit | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| panier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| paiement | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| ticket | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| atelier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |

Thèmes 10 à 13 :

| Écran | 10.4 | 10.7 | 10.11 | 11.1 | 11.2 | 11.10 | 12.7 | 12.8 | 12.9 | 12.11 | 13.1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| veille | `ok` | `ok` | `ok` | `?` | `?` | `?` | `ok` | `?` | `ok` | `?` | `?` |
| mode | `ok` | `ok` | `ok` | `?` | `?` | `?` | `ok` | `?` | `ok` | `?` | `?` |
| carte | `ok` | `ok` | `ok` | `?` | `?` | `?` | `ok` | `?` | `ok` | `?` | `?` |
| produit | `ok` | `ok` | `ok` | `?` | `?` | `?` | `ok` | `?` | `ok` | `?` | `?` |
| panier | `ok` | `ok` | `ok` | `?` | `?` | `?` | `ok` | `?` | `ok` | `?` | `?` |
| paiement | `ok` | `ok` | `ok` | `?` | `?` | `?` | `ok` | `?` | `ok` | `?` | `?` |
| ticket | `ok` | `ok` | `ok` | `?` | `?` | `?` | `ok` | `?` | `ok` | `?` | `?` |
| atelier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |

Critères WCAG 2.2 hors référentiel :

| Écran | 2.4.11 | 2.5.7 | 2.5.8 | 3.2.6 |
| --- | --- | --- | --- | --- |
| veille | `ok` | `?` | `ok` | `?` |
| mode | `ok` | `?` | `ok` | `?` |
| carte | `ok` | `?` | `ok` | `?` |
| produit | `ok` | `?` | `ok` | `?` |
| panier | `ok` | `?` | `ok` | `?` |
| paiement | `ok` | `?` | `ok` | `?` |
| ticket | `ok` | `?` | `ok` | `?` |
| atelier | `?` | `?` | `ok` | `?` |

L'atelier n'est pas couvert par les relevés de la demande #150 : `clavier.spec.ts` couvre
les sept écrans assemblés, et `workshop.spec.ts` couvre les composants un à un, mais le
parcours clavier de l'atelier lui-même n'a pas été relevé. Il est en revanche couvert pour
le critère 2.5.8 : un composant y est livré avant d'atteindre un écran, donc une cible trop
petite y est arrêtée plus tôt.

## États d'interaction

Un écran au repos ne dit pas tout. Ces états s'auditent séparément, et portent leur propre
ligne. Aucun n'est encore relevé : les trois tests de `clavier.spec.ts` visitent les écrans
dans leur état par défaut, panier vide compris.

Thèmes 1 à 9 :

| État | Écran porteur | 1.2 | 1.3 | 3.1 | 7.1 | 7.3 | 7.4 | 8.9 | 9.1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| composition de menu dépliée | produit | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| options de produit dépliées | produit | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| onglet de catégorie changé | carte | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| panier non vide | panier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| erreur de paiement affichée | paiement | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| dialogue d'inactivité ouvert | tous sauf veille, ticket et atelier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| délai du ticket prolongé | ticket | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |

Thèmes 10 à 13 :

| État | Écran porteur | 10.4 | 10.7 | 10.11 | 11.1 | 11.2 | 11.10 | 12.7 | 12.8 | 12.9 | 12.11 | 13.1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| composition de menu dépliée | produit | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| options de produit dépliées | produit | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| onglet de catégorie changé | carte | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| panier non vide | panier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| erreur de paiement affichée | paiement | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| dialogue d'inactivité ouvert | tous sauf veille, ticket et atelier | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |
| délai du ticket prolongé | ticket | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` | `?` |

Critères WCAG 2.2 :

| État | Écran porteur | 2.4.11 | 2.5.7 | 2.5.8 | 3.2.6 |
| --- | --- | --- | --- | --- | --- |
| composition de menu dépliée | produit | `?` | `?` | `?` | `?` |
| options de produit dépliées | produit | `?` | `?` | `?` | `?` |
| onglet de catégorie changé | carte | `?` | `?` | `?` | `?` |
| panier non vide | panier | `?` | `?` | `?` | `?` |
| erreur de paiement affichée | paiement | `?` | `?` | `?` | `?` |
| dialogue d'inactivité ouvert | tous sauf veille, ticket et atelier | `?` | `?` | `?` | `?` |
| délai du ticket prolongé | ticket | `?` | `?` | `?` | `?` |

## Relevés

Forme d'un relevé :

```
### <écran(s)> — critère <numéro>

État : ok | ko
Vérifié le : <date>
Méthode : <ce qui a été fait, et avec quoi — navigateur, lecteur d'écran, largeur>
Constat : <ce qui a été observé, pas ce qui était attendu>
Suite : <numéro d'issue si ko, rien si ok>
```

Un relevé couvre plusieurs écrans quand la méthode est strictement la même sur chacun.
Une méthode sans outil nommé n'est pas une méthode : un relevé sous lecteur d'écran dit
lequel, et avec quel navigateur, le couple faisant partie du résultat.

### Les sept écrans — critère 12.7

État : ok
Vérifié le : 2026-12-03
Méthode : `tests/e2e/clavier.spec.ts`, Chromium sous Playwright, 1080 × 1920, rendu
construit servi en fichiers statiques. Un appui sur Tab depuis l'état initial.
Constat : le lien « Aller au contenu » est le premier arrêt sur les sept écrans, et sa
boîte est non nulle une fois le focus pris. Le lien vit dans la mise en page commune.
Suite : —

### Les sept écrans — critère 12.9

État : ok
Vérifié le : 2026-12-03
Méthode : même fichier. Chaque élément focalisable visible est marqué, puis la tabulation
avance deux tours ; le test échoue si un seul marquage n'est jamais atteint.
Constat : tous les arrêts sont atteints sur les sept écrans. Un piège de focus empêcherait
d'atteindre les arrêts situés au-delà.
Suite : — ; la portée s'arrête à l'état par défaut. Le piège d'un dialogue ouvert est tenu
par `workshop.spec.ts`, et l'état « dialogue d'inactivité ouvert » reste en `?`.

### Les sept écrans — critère 10.7

État : ok
Vérifié le : 2026-12-03
Méthode : même fichier. À chaque arrêt, lecture de `outlineWidth` et `outlineStyle`
calculés sur l'élément qui a le focus.
Constat : aucun arrêt sans contour. L'indicateur vient de la couche `elements`, et ce
relevé est ce qui prouve qu'il atteint les écrans assemblés et pas seulement l'atelier.
Suite : —

### Les sept écrans — critère WCAG 2.4.11

État : ok
Vérifié le : 2026-12-03
Méthode : même fichier, mesure empirique. À chaque arrêt, `document.elementFromPoint` au
centre de la boîte de l'élément focalisé, borné au cadre visible ; le test échoue si
l'élément trouvé n'est ni l'élément focalisé, ni un de ses descendants, ni un de ses
ascendants.
Constat : aucun arrêt masqué, barre de panier collée comprise. `workshop.spec.ts` vérifiait
ce critère par déclaration — `position: sticky` et marge de défilement suffisante ; ce
relevé le vérifie par constat.
Suite : —

### Les sept écrans et l'atelier — critère WCAG 2.5.8

État : ok
Vérifié le : 2026-12-03
Méthode : `tests/e2e/cibles.spec.ts`, Chromium sous Playwright, 1080 × 1920. Boîte de
chaque élément interactif mesurée sur le rendu, seuil de 44 × 44 pixels — celui du projet,
plus strict que les 24 × 24 du critère.
Constat : aucune cible sous le seuil. Deux mesures devaient être corrigées pour que le
relevé veuille dire quelque chose. La cible d'une case à cocher est l'union de la case et
de son étiquette, un clic sur l'étiquette activant le contrôle : les cases mesurent 24 × 24
et leur cible utile plus de mille pixels de large. Le lien d'évitement garde une boîte de
38 × 30 hors focus, découpée par `clip-path` et donc hors d'atteinte de tout pointeur ; avec
le focus il mesure 233 × 60.
Suite : —

**Correction du 3 décembre 2026, demande #157.** Ce relevé affirmait d'abord qu'aucun outil
ne couvrait le critère, la règle `target-size` d'axe-core étant expérimentale. C'est faux :
axe-core 4.14.1 l'évalue dès que l'étiquette `wcag22aa` est passée, et elle passait sur les
quinze cibles de la carte. Le pipeline tenait donc déjà le seuil du critère, 24 × 24. Ce que
`cibles.spec.ts` ajoute reste : le seuil du projet, 44 × 44, soit près du double ; la cible
utile d'une case à cocher, qu'axe-core mesure sur la seule case ; et les écrans assemblés.
Le dialogue d'inactivité, lui, n'avait bien aucune barrière, son audit omettant
`wcag22aa`.

### Les sept écrans — critères 10.4 et 10.11

État : ok pour les deux
Vérifié le : 2026-12-03
Méthode : `tests/e2e/zoom.spec.ts`, Chromium sous Playwright. Pour 10.4, taille de police
de la racine portée à 200 % dans le cadre de la borne, 1080 × 1920 ; pour 10.11, cadre de
320 × 256 à taille de texte normale. Dans les deux cas, mesure de la largeur du document
contre celle du cadre, et recherche des conteneurs à débordement masqué dont le contenu
dépasse.
Constat : aucun débordement horizontal, aucun contenu coupé, dans aucun des deux cas. Le
mobile first y est pour quelque chose : les media queries du projet n'emploient que
`min-width`, donc le cadre de 320 pixels est la mise en page de base et non un cas limite.
L'agrandissement est reproduit par la taille de police de la racine, et non par un zoom de
page : c'est le réglage de l'utilisateur que le critère cible, et la couche `elements`
laisse `html` sans taille en pixels pour que ce réglage s'applique.
Suite : —

**Observation, hors des deux critères.** Le cumul des deux conditions — 320 pixels de
large *et* 200 % de texte — déborde sur les sept écrans, de 10 pixels sur le panier à 245
sur la fiche produit. Les coupables sont les images de produit et les prix, dont la largeur
suit l'échelle en `rem`. Aucun des deux critères ne demande ce cumul : 10.11 se teste à
taille de texte normale, et 10.4 dans le cadre du contenu. Ce n'est donc pas une
non-conformité, et aucune assertion ne l'exige — un test plus strict que le référentiel
imposerait un travail que personne n'a décidé. Le constat est ici pour qu'une décision
future se prenne sur un chiffre et non sur une impression.

L'atelier n'est pas couvert par ces deux relevés : c'est une page de vérification longue,
qu'aucun client ne traverse, et son reflow n'engage personne.

### Les sept écrans — critère 12.8

État : `?`
Méthode prévue : jugement humain. Un test constate une séquence, il ne dit pas qu'elle suit
l'ordre de lecture. La séquence n'est volontairement pas figée dans une assertion : vingt-
sept produits sur la carte, et l'assertion casserait à chaque ajout au catalogue sans rien
démontrer.
Suite : relevé à faire par une personne, demande #150.
