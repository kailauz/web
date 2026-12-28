/** The public beta until the app is released; then the App Store page. */
export const APP_STORE_URL = 'https://testflight.apple.com/join/WmGwSWQK';
export const GOOGLE_PLAY_URL = 'https://play.google.com/store/apps/details?id=com.kailauz.app';

/** The stores for the phone that asks; a computer gets both. */
export function storesOf(userAgent = '') {
  if (/iPhone|iPad|iPod/.test(userAgent)) return ['apple'];
  return /Android/.test(userAgent) ? ['google'] : ['apple', 'google'];
}
