import { BazaarApp, LoginType, type BazaarOptions } from '@bzr/bazaar'

const config: BazaarOptions = {
  appId: import.meta.env.VITE_APP_ID || 'basalt',
  loginRedirectUri: window.location.origin,
  onApiConnectError: async (bzr: BazaarApp, message: string) => {
    console.log('OnConnectError', message)
    bzr.logOut()
  },
  onLoginError: async (_bzr: BazaarApp, message: string) => {
    console.log('OnLoginError:', message)
    window.location.replace('/')
  }
}

if (import.meta.env.VITE_BAZAAR_URI) {
  config.bazaarUri = import.meta.env.VITE_BAZAAR_URI
} else if (import.meta.env.DEV) {
  config.bazaarUri = 'http://localhost:3377'
}

function installedAsApp(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

// Installed as an app, a login popup opens outside the app's window and can't hand the login back
class BasaltBazaar extends BazaarApp {
  login(options?: Parameters<BazaarApp['login']>[0]) {
    return super.login(
      options ?? { type: installedAsApp() ? LoginType.REDIRECT : LoginType.POPUP_FALLBACK }
    )
  }
}

export const bzr = new BasaltBazaar(config)
