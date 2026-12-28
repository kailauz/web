import { APP_STORE_URL, GOOGLE_PLAY_URL } from '../lib/stores';
import styles from '../styles/LinkPage.module.css';

const copy = {
  ru: { apple: 'Скачать в App Store', google: 'Скачать в Google Play', open: 'Открыть в приложении' },
  en: { apple: 'Download on the App Store', google: 'Get it on Google Play', open: 'Open in the app' },
};
const STORE = { apple: APP_STORE_URL, google: GOOGLE_PLAY_URL };

/** The buttons of a page behind a link. `open`: the link into the app, none when there is nothing to open; `after` says what to do once it is installed. */
export default function PageActions({ lang, stores, open, after }) {
  const t = copy[lang];
  return (
    <>
      {stores.map((store) => <a key={store} className={styles.download} href={STORE[store]}>{t[store]}</a>)}
      {open ? <>
        <a className={styles.open} href={open}>{t.open}</a>
        <p className={styles.after}>{after}</p>
      </> : null}
    </>
  );
}
