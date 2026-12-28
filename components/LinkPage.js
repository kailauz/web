import Head from 'next/head';
import { Onest } from 'next/font/google';

import styles from '../styles/LinkPage.module.css';

const onest = Onest({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '600'], variable: '--font-onest', display: 'swap' });

const SITE = 'https://www.kailauz.com';
/** The colour and the flower of a page, the ones its picture for sharing has in the app; `dead` is a page with nothing behind the link. */
const TONES = {
  profile: { color: '75, 55, 99', flower: 'aquilegia' },
  club: { color: '47, 79, 66', flower: 'cyclamen' },
  shelf: { color: '123, 51, 64', flower: 'hellebore' },
  review: { color: '75, 55, 99', flower: 'lavender' },
  book: { color: '36, 66, 94', flower: 'forget-me-not' },
  dead: { color: '123, 51, 64', flower: 'fritillaria' },
};
/** On a phone a page with a picture is dark, as the picture is (board `link-site-profile`). */
const NIGHT = '22, 17, 14';
const LANGUAGE = { ru: 'Язык сайта', en: 'Language' };

/**
 * Where a link of the app leads without the app: a profile, a club, a shelf, a review, a book. `path` is the page's address in Russian,
 * `tone` one of `TONES`, `art` a picture behind it, `image` the one a messenger shows by the link, `below` what goes on under the title (beside it on a computer).
 */
export default function LinkPage({ lang, tone, path, title, description, type = 'website', art, image, below, children, actions }) {
  const { color, flower } = TONES[tone];

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="robots" content="noindex" />
        {art ? <meta name="theme-color" media="(max-width: 899px)" content={`rgb(${NIGHT})`} /> : null}
        <meta name="theme-color" content={`rgb(${color})`} />
        <meta property="og:type" content={type} />
        <meta property="og:site_name" content="kailauz" />
        <meta property="og:title" content={title} />
        {description ? <meta property="og:description" content={description} /> : null}
        <meta property="og:url" content={`${SITE}${lang === 'en' ? '/en' : ''}${path}`} />
        <meta property="og:image" content={image || `${SITE}/landing/share-${lang}-v2.jpg`} />
        <meta name="twitter:card" content={image ? 'summary' : 'summary_large_image'} />
        {/* Safari paints the bars around the page with the body's colour. */}
        <style>{`html body { background: rgb(${color}); }${art ? ` @media (max-width: 899px) { html body { background: rgb(${NIGHT}); } }` : ''}`}</style>
        <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/favicon.png" />
      </Head>

      <div className={`${styles.page} ${onest.variable}`} style={{ '--color': color, '--night': art ? NIGHT : color, '--flower': `url(/flowers/${flower}.webp)` }}>
        {art ? <div className={styles.art} style={{ backgroundImage: `url(${art})` }} aria-hidden="true" /> : null}
        <div className={`${styles.flower} ${art ? styles.beside : ''}`} aria-hidden="true" />

        <header className={styles.header}>
          <a href={lang === 'en' ? '/en' : '/'} aria-label="kailauz"><img src="/landing/logo-glyph.png" alt="" width="24" height="30" /></a>
          <div className={styles.lang} role="group" aria-label={LANGUAGE[lang]}>
            <a href={path} hrefLang="ru" lang="ru" aria-current={lang === 'ru' ? 'page' : undefined}>RU</a>
            <a href={`/en${path}`} hrefLang="en" lang="en" aria-current={lang === 'en' ? 'page' : undefined}>EN</a>
          </div>
        </header>

        <main className={`${styles.main} ${below ? styles.long : art ? '' : styles.plain}`}>
          <div className={styles.who}>{children}</div>
          {below ? <div className={styles.below}>{below}</div> : null}
          <div className={styles.actions}>{actions}</div>
        </main>
      </div>
    </>
  );
}
