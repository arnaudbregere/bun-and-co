import { expect, test, type Page } from '@playwright/test'
import { waitForHydration } from './hydration'

// Navigation clavier des sept écrans, demande #150.
//
// Ce fichier tient les invariants, pas le jugement. Un test constate qu'un
// élément est atteint, que sa prise de focus se voit et qu'aucun élément ne la
// recouvre. Il ne dit pas si l'ordre obtenu « suit l'ordre de lecture », ce
// qu'exige le critère RGAA 12.8 : ce relevé-là est humain, et vit dans
// `docs/audit-rgaa.md`.
//
// La séquence exacte n'est volontairement jamais figée. Vingt-sept produits sur
// la carte : une assertion d'ordre casserait à chaque ajout au catalogue sans
// rien démontrer, exactement ce que `CLAUDE.md` reproche aux snapshots de
// markup. Les assertions restent structurelles.
//
// L'atelier n'est pas couvert ici. `workshop.spec.ts` y tient déjà le parcours
// d'un dialogue, le piège de tabulation et la barre collée, composant par
// composant. Ce fichier couvre ce que l'atelier ne montre pas : les écrans
// assemblés.

/** Les sept écrans de l'exigence EF-001, dans leur état par défaut. */
const ECRANS = [
  '/',
  '/mode',
  '/carte',
  '/produit/classique',
  '/panier',
  '/paiement',
  '/ticket',
] as const

/**
 * Éléments qu'un appui sur Tab doit atteindre.
 *
 * `tabindex="-1"` est exclu de chaque forme, et non d'une seule : un onglet non
 * courant est un `<button>` que `CategoryTabs` sort de la tabulation, et un
 * sélecteur qui n'écarterait le `-1` que du dernier cas le rattraperait par le
 * premier. Les cinq onglets non retenus de la carte comptaient alors comme des
 * arrêts manquants.
 *
 * Les éléments d'un dialogue fermé ne sont pas rendus, donc jamais comptés.
 */
const SELECTEUR_FOCALISABLE = ['a[href]', 'button', 'input', 'select', 'textarea', '[tabindex]']
  .map((forme) => `${forme}:not([disabled]):not([tabindex="-1"])`)
  .join(', ')

/**
 * Ouvre un écran, horloge figée.
 *
 * Le ticket retourne en veille au bout de quinze secondes, exigence EF-034, et
 * la limite d'inactivité frappe à quatre-vingt-dix, exigence EF-035. Une marche
 * de quarante arrêts de tabulation dépasse le premier délai : sans horloge sous
 * contrôle, l'écran se déroberait au milieu du test. L'horloge est installée
 * avant la navigation et n'est jamais avancée.
 */
const ouvrir = async (page: Page, chemin: string) => {
  await page.clock.install()
  await page.goto(chemin)
  await waitForHydration(page)
}

/**
 * Marque les éléments focalisables visibles et rend leur nombre.
 *
 * La marque sert à reconnaître l'élément qui a le focus sans supposer son rang,
 * et donc sans figer l'ordre.
 */
const marquerLesFocalisables = async (page: Page, selecteur: string) =>
  page.evaluate((requete) => {
    const visibles = [...document.querySelectorAll<HTMLElement>(requete)].filter((element) => {
      const style = getComputedStyle(element)
      if (style.visibility === 'hidden' || style.display === 'none') return false
      const boite = element.getBoundingClientRect()
      return boite.width > 0 && boite.height > 0
    })

    // Un groupe de boutons radio n'offre qu'un seul arrêt : le bouton coché, ou
    // le premier du groupe si aucun ne l'est. Les autres s'atteignent aux
    // flèches, comportement du navigateur et non choix du projet. Les compter
    // comme des arrêts rendait un manque là où il n'y en a pas.
    const groupesVus = new Set<string>()
    const arrets = visibles.filter((element) => {
      if (!(element instanceof HTMLInputElement) || element.type !== 'radio') return true

      const groupe = element.name
      if (groupe === '') return true
      if (groupesVus.has(groupe)) return false

      const membres = visibles.filter(
        (autre) =>
          autre instanceof HTMLInputElement && autre.type === 'radio' && autre.name === groupe,
      ) as HTMLInputElement[]
      const retenu = membres.find((membre) => membre.checked) ?? membres[0]
      if (element !== retenu) return false

      groupesVus.add(groupe)
      return true
    })

    arrets.forEach((element, rang) => {
      element.dataset.arretClavier = String(rang)
    })

    return arrets.length
  }, selecteur)

/** État de l'élément qui a le focus, après un appui sur Tab. */
const arretCourant = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement
    if (!(element instanceof HTMLElement) || element === document.body) return null

    const style = getComputedStyle(element)
    const boite = element.getBoundingClientRect()

    // Critère WCAG 2.4.11 : l'élément qui prend le focus n'est pas masqué par un
    // autre. La mesure est empirique et non déclarative — on demande au document
    // ce qui occupe réellement le point, plutôt que de vérifier qu'une barre est
    // `sticky` et que la marge de défilement lui suffit.
    const point = {
      x: Math.min(Math.max(boite.left + boite.width / 2, 1), window.innerWidth - 1),
      y: Math.min(Math.max(boite.top + boite.height / 2, 1), window.innerHeight - 1),
    }
    const dessus = document.elementFromPoint(point.x, point.y)

    return {
      marque: element.dataset.arretClavier ?? null,
      nom: (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60),
      balise: element.tagName.toLowerCase(),
      epaisseurContour: Number.parseFloat(style.outlineWidth),
      styleContour: style.outlineStyle,
      // `contains` dans les deux sens : le point peut tomber sur un enfant de
      // l'élément focalisé, ou sur un parent qui le porte.
      decouvert: dessus !== null && (element.contains(dessus) || dessus.contains(element)),
      recouvrePar:
        dessus === null
          ? null
          : dessus.className.toString().slice(0, 60) || dessus.tagName.toLowerCase(),
    }
  })

for (const chemin of ECRANS) {
  test(`le lien d’évitement ouvre la tabulation de ${chemin}`, async ({ page }) => {
    await ouvrir(page, chemin)

    // Critère RGAA 12.7. Le lien vit dans la mise en page commune, donc sur les
    // sept écrans : `parcours.spec.ts` ne le vérifiait que sur la carte, et un
    // écran qui le perdrait passait inaperçu.
    await page.keyboard.press('Tab')
    const evitement = page.getByRole('link', { name: 'Aller au contenu' })
    await expect(evitement).toBeFocused()

    // Masqué tant qu'il n'a pas le focus, jamais retiré de la tabulation.
    const boite = await evitement.boundingBox()
    expect(boite?.width).toBeGreaterThan(1)
  })

  test(`la tabulation de ${chemin} atteint chaque élément focalisable`, async ({ page }) => {
    await ouvrir(page, chemin)

    const total = await marquerLesFocalisables(page, SELECTEUR_FOCALISABLE)
    expect(total).toBeGreaterThan(0)

    // Deux tours suffisent : un élément jamais atteint signale un piège de
    // focus ou un `tabindex` négatif posé par erreur, pas un ordre inattendu.
    const atteints = new Set<string>()
    for (let appui = 0; appui < total * 2; appui += 1) {
      await page.keyboard.press('Tab')
      const arret = await arretCourant(page)
      if (arret?.marque != null) atteints.add(arret.marque)
      if (atteints.size === total) break
    }

    expect(atteints.size).toBe(total)
  })

  test(`chaque arrêt de ${chemin} se voit et reste découvert`, async ({ page }) => {
    await ouvrir(page, chemin)

    const total = await marquerLesFocalisables(page, SELECTEUR_FOCALISABLE)
    const vus = new Set<string>()
    const invisibles: string[] = []
    const masques: string[] = []

    for (let appui = 0; appui < total * 2 && vus.size < total; appui += 1) {
      await page.keyboard.press('Tab')
      const arret = await arretCourant(page)
      if (arret?.marque == null || vus.has(arret.marque)) continue
      vus.add(arret.marque)

      // `outline: none` sans remplacement est interdit par `CLAUDE.md`.
      // L'indicateur vient de la couche `elements` ; ce test est ce qui
      // garantit qu'il arrive jusqu'à chaque arrêt des écrans assemblés.
      if (!(arret.epaisseurContour > 0) || arret.styleContour === 'none') {
        invisibles.push(`${arret.balise} « ${arret.nom} »`)
      }

      if (!arret.decouvert) {
        masques.push(`${arret.balise} « ${arret.nom} » sous ${arret.recouvrePar}`)
      }
    }

    expect(invisibles, 'arrêts sans prise de focus visible').toEqual([])
    expect(masques, 'arrêts masqués par un autre élément, critère WCAG 2.4.11').toEqual([])
  })
}
