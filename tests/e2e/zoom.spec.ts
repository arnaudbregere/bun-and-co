import { expect, test, type Page } from '@playwright/test'
import { waitForHydration } from './hydration'

// Agrandissement du texte et reflow, demande #152, critères RGAA 10.4 et 10.11.
//
// 10.4 veut qu'un texte agrandi jusqu'à 200 % reste lisible. 10.11 veut qu'un
// contenu tienne sur 320 pixels de large et 256 de haut sans réclamer un
// défilement dans les deux directions.
//
// Les deux critères sont vérifiés séparément, comme le référentiel les écrit.
// Leur cumul — 320 pixels de large et 200 % de texte à la fois — déborde sur
// les sept écrans, de 10 pixels sur le panier à 245 sur la fiche produit.
// Aucun des deux critères ne l'exige : 10.11 se teste à taille de texte
// normale, et 10.4 dans le cadre du contenu. Le constat est consigné dans
// `docs/audit-rgaa.md` comme observation, pas comme non-conformité, et il est
// volontairement absent des assertions : un test qui exige plus que le
// référentiel impose un travail que personne n'a décidé.
//
// L'agrandissement est reproduit par la taille de police de la racine, et non
// par un zoom de page. C'est le réglage de l'utilisateur que le critère visé
// cible, et toute l'échelle typographique du projet est en `rem` : la couche
// `elements` laisse `html` sans taille en pixels pour cette raison précise.

const ECRANS = [
  '/',
  '/mode',
  '/carte',
  '/produit/classique',
  '/panier',
  '/paiement',
  '/ticket',
] as const

/** Cadre de reflow du critère 10.11. */
const REFLOW = { width: 320, height: 256 }

/** Mesure le débordement horizontal et les contenus coupés par un masquage. */
const debordement = (page: Page) =>
  page.evaluate(() => {
    const racine = document.documentElement

    const coupes = [...document.querySelectorAll<HTMLElement>('*')]
      .filter((element) => {
        const style = getComputedStyle(element)
        const masque =
          ['hidden', 'clip'].includes(style.overflowX) ||
          ['hidden', 'clip'].includes(style.overflowY)
        if (!masque) return false
        // Un élément découpé hors de l'écran n'est pas un contenu perdu : le
        // lien d'évitement est dans ce cas tant qu'il n'a pas le focus.
        if (style.clipPath !== 'none') return false
        return (
          element.scrollWidth > element.clientWidth + 1 ||
          element.scrollHeight > element.clientHeight + 1
        )
      })
      .map(
        (element) =>
          `${element.tagName.toLowerCase()}.${element.className.toString().split(' ')[0]}`,
      )

    return {
      largeur: racine.scrollWidth,
      cadre: racine.clientWidth,
      coupes,
    }
  })

for (const chemin of ECRANS) {
  test(`le texte de ${chemin} double sans perte`, async ({ page }) => {
    await page.goto(chemin)
    await waitForHydration(page)

    await page.addStyleTag({ content: 'html { font-size: 200% }' })

    const mesure = await debordement(page)

    // Critère 10.4 : aucun défilement horizontal ajouté par l'agrandissement,
    // et aucun contenu coupé par un conteneur à débordement masqué.
    expect(mesure.largeur, 'largeur du document à 200 % de texte').toBeLessThanOrEqual(
      mesure.cadre + 1,
    )
    expect(mesure.coupes, 'contenus coupés à 200 % de texte').toEqual([])
  })

  test(`le contenu de ${chemin} tient sur ${REFLOW.width} pixels`, async ({ page }) => {
    await page.setViewportSize(REFLOW)
    await page.goto(chemin)
    await waitForHydration(page)

    const mesure = await debordement(page)

    // Critère 10.11 : le défilement vertical est admis, le horizontal non.
    expect(mesure.largeur, `largeur du document sur ${REFLOW.width} pixels`).toBeLessThanOrEqual(
      mesure.cadre + 1,
    )
    expect(mesure.coupes, `contenus coupés sur ${REFLOW.width} pixels`).toEqual([])
  })
}
