import type { Page } from '@playwright/test'

/** Ce que Nuxt expose au navigateur, et dont ce repère a besoin. */
interface FenetreNuxt {
  readonly useNuxtApp?: () => { readonly isHydrating: boolean }
}

/**
 * Attend que Nuxt ait fini d'hydrater l'écran.
 *
 * Les pages sont rendues côté serveur : le balisage est présent, et donc
 * cliquable, avant que le code client ne soit attaché. Un clic envoyé dans cet
 * intervalle n'appelle aucun gestionnaire, et le test échoue sans qu'aucune
 * régression n'existe.
 *
 * Deux conditions, et non une. La propriété que Vue pose sur son conteneur de
 * montage ne dit que le montage de l'application : le composant de page est
 * chargé par un import dynamique derrière un `Suspense`, et ses gestionnaires
 * sont attachés après. Le drapeau `isHydrating` de Nuxt passe à faux à la
 * résolution de ce `Suspense`, donc après l'attache.
 *
 * L'écart entre les deux vaut quelques dizaines de millisecondes sur un rendu
 * construit, et plusieurs secondes sur le serveur de développement, qui compile
 * ses routes à la demande. Mesuré le 3 décembre 2026, demande #160 : sur
 * quarante-huit clics envoyés dès la propriété de montage, serveur de
 * développement démarré à froid et huit navigateurs en parallèle, vingt-deux
 * n'ont appelé aucun gestionnaire ; sur quarante-huit clics envoyés après
 * `isHydrating`, aucun.
 */
export const waitForHydration = async (page: Page) => {
  await page.waitForFunction(() => {
    const racine = document.getElementById('__nuxt')
    if (racine === null || !('__vue_app__' in racine)) return false

    const nuxt = (window as FenetreNuxt).useNuxtApp
    if (typeof nuxt !== 'function') {
      throw new Error(
        'window.useNuxtApp est absent : le repère d’hydratation ne tient plus et doit être revu.',
      )
    }

    return nuxt().isHydrating === false
  })
}
