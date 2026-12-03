import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

/**
 * Étiquettes de règles passées à axe-core, pour toute la suite.
 *
 * Le projet vise WCAG 2.2 niveau AA, d'où les cinq étiquettes. `wcag22aa`
 * manquait au seul audit du dialogue d'inactivité, demande #157 : ce composant
 * était donc jugé sur un jeu plus étroit que le reste du parcours, alors qu'un
 * dialogue modal qui prend le focus et superpose du contenu est exactement le
 * terrain des règles ajoutées par WCAG 2.2.
 *
 * La liste vit ici et nulle part ailleurs. Recopiée dans huit appels, elle avait
 * déjà divergé une fois, et rien ne l'aurait signalé.
 */
const ETIQUETTES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/** Violations relevées par axe-core sur l'état courant de la page. */
export const violationsAxe = async (page: Page) =>
  (await new AxeBuilder({ page }).withTags(ETIQUETTES).analyze()).violations
