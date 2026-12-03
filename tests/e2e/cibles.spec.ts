import { expect, test, type Page } from '@playwright/test'
import { waitForHydration } from './hydration'

// Taille des cibles tactiles, demande #151, critère WCAG 2.2 2.5.8.
//
// Le critère exige 24 × 24 pixels au niveau AA. `CLAUDE.md` en retient 44 × 44,
// valeur attendue d'une borne où l'on commande au doigt : c'est ce seuil-là que
// ce fichier applique, et non celui du critère.
//
// Ce que l'outillage couvrait déjà, contrairement à ce que la demande #151
// supposait : axe-core 4.14.1 évalue la règle `target-size` dès que
// l'étiquette `wcag22aa` est passée, et elle passait sur les quinze cibles de
// la carte. Vérifié en conduisant la demande #157. Le seuil de cette règle est
// celui du critère, 24 × 24, et c'est le seul que le pipeline tenait.
//
// Ce que ce fichier ajoute : le seuil du projet, 44 × 44, soit près du double ;
// la cible utile d'une case à cocher, qu'axe-core juge sur la seule case ; et
// les écrans assemblés plutôt que les composants.
//
// Le dialogue d'inactivité, lui, n'avait aucune barrière : son audit omettait
// `wcag22aa`, donc `target-size` n'y tournait pas. C'est la demande #157.
//
// Deux mesures sont fausses si on les prend naïvement, et les deux ont été
// relevées en conduisant la demande #151 :
//
// La cible d'une case à cocher n'est pas la case. Les cases du projet mesurent
// 24 × 24, mais un clic sur leur étiquette les active : la cible réelle est
// l'union des deux boîtes, soit plus de mille pixels de large. Mesurer la seule
// case rendait quarante-neuf fausses alertes.
//
// Un élément retiré de l'écran n'est pas une cible. Le lien d'évitement garde
// une boîte de 38 × 30 hors focus, parce qu'il est découpé par `clip-path` et
// non masqué — le masquer le sortirait de la tabulation. Il n'accepte aucun
// pointeur dans cet état. Avec le focus il mesure 233 × 60, et c'est cette
// mesure que le test final vérifie.

/** Les sept écrans, et l'atelier où les composants sont livrés. */
const ECRANS = [
  '/',
  '/mode',
  '/carte',
  '/produit/classique',
  '/panier',
  '/paiement',
  '/ticket',
  '/workshop',
] as const

/** Seuil du projet, plus strict que les 24 × 24 du critère. */
const MINIMUM = 44

const SELECTEUR_CIBLE = 'a[href], button, input, select, textarea, [role="button"], [role="tab"]'

/** Cibles dont la boîte utile reste sous le seuil. */
const ciblesTropPetites = async (page: Page, selecteur: string, minimum: number) =>
  page.evaluate(
    ({ requete, seuil }) =>
      [...document.querySelectorAll<HTMLElement>(requete)]
        .filter((element) => {
          const style = getComputedStyle(element)
          if (style.visibility === 'hidden' || style.display === 'none') return false
          // Découpé hors de l'écran : perceptible par personne, donc cible de
          // personne. Le lien d'évitement est dans ce cas tant qu'il n'a pas le
          // focus.
          if (style.clipPath !== 'none') return false
          return element.getBoundingClientRect().width > 0
        })
        .map((element) => {
          const propre = element.getBoundingClientRect()
          const etiquette = (element as HTMLInputElement).labels?.[0]?.getBoundingClientRect()

          // Un clic sur l'étiquette active le contrôle : la cible est l'union.
          const utile =
            etiquette === undefined
              ? { largeur: propre.width, hauteur: propre.height }
              : {
                  largeur:
                    Math.max(propre.right, etiquette.right) - Math.min(propre.left, etiquette.left),
                  hauteur:
                    Math.max(propre.bottom, etiquette.bottom) - Math.min(propre.top, etiquette.top),
                }

          return {
            quoi: `${element.tagName.toLowerCase()}.${element.className.toString().split(' ')[0]}`,
            nom: (
              element.getAttribute('aria-label') ??
              (element as HTMLInputElement).labels?.[0]?.textContent ??
              element.textContent ??
              ''
            )
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 40),
            largeur: Math.round(utile.largeur),
            hauteur: Math.round(utile.hauteur),
          }
        })
        .filter((cible) => cible.largeur < seuil || cible.hauteur < seuil),
    { requete: selecteur, seuil: minimum },
  )

for (const chemin of ECRANS) {
  test(`chaque cible de ${chemin} mesure au moins ${MINIMUM} pixels`, async ({ page }) => {
    await page.goto(chemin)
    await waitForHydration(page)

    const trouvees = await page.locator(SELECTEUR_CIBLE).count()
    expect(trouvees).toBeGreaterThan(0)

    const petites = await ciblesTropPetites(page, SELECTEUR_CIBLE, MINIMUM)

    expect(
      petites.map((cible) => `${cible.quoi} « ${cible.nom} » ${cible.largeur} × ${cible.hauteur}`),
      `cibles sous ${MINIMUM} pixels, critère WCAG 2.5.8`,
    ).toEqual([])
  })
}

test('le lien d’évitement atteint la taille minimale une fois le focus pris', async ({ page }) => {
  await page.goto('/carte')
  await waitForHydration(page)

  const evitement = page.locator('.c-skip-link')

  // Hors focus, le lien est découpé par `clip-path` : sa boîte subsiste, mais
  // aucun pointeur ne l'atteint. Le test précédent l'écarte pour cette raison,
  // et celui-ci est ce qui empêche l'écart de servir d'échappatoire.
  const masque = await evitement.evaluate((element) => getComputedStyle(element).clipPath)
  expect(masque).not.toBe('none')

  await page.keyboard.press('Tab')
  await expect(evitement).toBeFocused()

  const boite = await evitement.boundingBox()
  expect(boite?.width).toBeGreaterThanOrEqual(44)
  expect(boite?.height).toBeGreaterThanOrEqual(44)
})
