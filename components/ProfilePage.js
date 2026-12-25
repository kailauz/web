import Head from 'next/head';
import { Onest } from 'next/font/google';

import styles from '../styles/ProfilePage.module.css';

const onest = Onest({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '600'], variable: '--font-onest', display: 'swap' });

const SITE = 'https://www.kailauz.com';
/** The public beta until the app is released; then the App Store page. */
const DOWNLOAD_URL = 'https://testflight.apple.com/join/WmGwSWQK';

const copy = {
  ru: { download: 'Скачать в App Store', open: 'Открыть в приложении', closed: 'Профиль можно посмотреть только в приложении.', language: 'Язык сайта' },
  en: { download: 'Download on the App Store', open: 'Open in the app', closed: 'This profile can only be viewed in the app.', language: 'Language' },
};

/** Where a profile link leads without the app (board «Сайт · страница профиля по ссылке», approved 24.12). */
export default function ProfilePage({ lang, handle, profile }) {
  const t = copy[lang];
  const nick = `@${handle}`;
  const path = `/u/${encodeURIComponent(handle)}`;
  const title = profile ? `${profile.display_name} (${nick}) — Kailauz` : `${nick} — Kailauz`;
  const description = profile ? profile.archetype?.title : t.closed;

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="robots" content="noindex" />
        <meta name="theme-color" content="#16110E" />
        <meta property="og:type" content="profile" />
        <meta property="og:site_name" content="kailauz" />
        <meta property="og:title" content={title} />
        {description ? <meta property="og:description" content={description} /> : null}
        <meta property="og:url" content={`${SITE}${lang === 'en' ? '/en' : ''}${path}`} />
        <meta property="og:image" content={`${SITE}/landing/share-${lang}-v2.jpg`} />
        <meta name="twitter:card" content="summary_large_image" />
        {/* Safari paints the bars around the page with the body's colour. */}
        <style>{'html body { background: #16110E; }'}</style>
        <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/favicon.png" />
      </Head>

      <div className={`${styles.page} ${onest.variable}`}>
        {profile?.archetype ? <div className={styles.art} style={{ backgroundImage: `url(/archetypes/${profile.archetype.code}.webp)` }} aria-hidden="true" /> : null}

        <header className={styles.header}>
          <a href={lang === 'en' ? '/en' : '/'} aria-label="kailauz"><img src="/landing/logo-glyph.png" alt="" width="24" height="30" /></a>
          <div className={styles.lang} role="group" aria-label={t.language}>
            <a href={path} hrefLang="ru" lang="ru" aria-current={lang === 'ru' ? 'page' : undefined}>RU</a>
            <a href={`/en${path}`} hrefLang="en" lang="en" aria-current={lang === 'en' ? 'page' : undefined}>EN</a>
          </div>
        </header>

        <main className={`${styles.main} ${profile?.archetype ? '' : styles.plain}`}>
          <div className={styles.who}>
            <h1>{profile ? profile.display_name : nick}</h1>
            <p>{profile ? nick : t.closed}</p>
            {profile?.archetype ? <p className={styles.archetype}>{profile.archetype.title}</p> : null}
          </div>
          <div className={styles.actions}>
            <a className={styles.download} href={DOWNLOAD_URL}>{t.download}</a>
            <a className={styles.open} href={`kailauz://social/profile/${encodeURIComponent(handle)}`}>{t.open}</a>
          </div>
        </main>
      </div>
    </>
  );
}
