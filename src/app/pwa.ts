import { registerSW } from 'virtual:pwa-register'

/**
 * Registreert de service worker. Een nieuwe versie wordt pas geactiveerd als de
 * app naar de achtergrond gaat, zodat een les nooit halverwege herlaadt.
 * Voortgang staat in IndexedDB en blijft bij een update gewoon staan.
 */
export function setupServiceWorker(): void {
  if (!('serviceWorker' in navigator)) return
  let updateReady = false
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateReady = true
    },
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && updateReady) void updateSW(true)
  })
}
