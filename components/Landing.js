import { useEffect, useRef } from 'react';
import Head from 'next/head';

import StoreBadges from './StoreBadges';
import { coverOf, landingCopy } from '../lib/landing/copy';
import styles from '../styles/Landing.module.css';

const SITE = 'https://www.kailauz.com';
const PAGE_URL = { ru: `${SITE}/`, en: `${SITE}/en` };

const BACKDROPS = [['#4B3763', 'lavender'], ['#24425E', 'aquilegia'], ['#7A4A1E', 'fritillaria'], ['#2F4F42', 'hellebore']];
const PLACES = [
  { name: 'usa', cover: 'fourth-wing', left: '26.8%', top: '35.3%' },
  { name: 'italy', cover: 'six-crows', left: '50.8%', top: '35.3%' },
  { name: 'russia', cover: 'crime', left: '57.8%', top: '20.8%' },
  { name: 'thailand', cover: 'shantaram', left: '75%', top: '57%' },
];
const DECK = ['it-ends', 'fourth-wing', 'mona', 'babel', 'love-hyp'];
const STAMPS = ['friday-the-13th', 'ritual-7', 'dragon-path', 'last-minute', 'multi-format'];
const YEAR = ['six-crows', 'shantaram', 'love-hyp', 'mona', 'it-ends', 'fourth-wing', 'dorian'];
const MOVED = [
  ['mona', 'dorian', 'shantaram', 'love-hyp', 'crime', 'subtle-art', 'six-crows', 'thursday', 'atomic', 'little-women'],
  ['fourth-wing', 'it-ends', 'little-life', 'midnight', 'three-body', 'babel', 'crawdads', 'iron-flame', 'cruel-prince', 'tress'],
];
const STAR = 'M12 2.8l2.8 5.9 6.4.8-4.7 4.5 1.2 6.4L12 17.3l-5.7 3.1 1.2-6.4L2.8 9.5l6.4-.8z';

/** Organization, WebSite and the iOS and Android app in schema.org terms, so search engines know what kailauz is. */
function structuredData(lang, description, shareImage) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'kailauz', url: `${SITE}/`,
        logo: `${SITE}/logo.png`, sameAs: ['https://t.me/kailauz'] },
      { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'kailauz', url: `${SITE}/`, inLanguage: ['ru', 'en'],
        publisher: { '@id': `${SITE}/#organization` } },
      { '@type': 'MobileApplication', '@id': `${SITE}/#app`, name: 'kailauz', operatingSystem: 'iOS, Android',
        applicationCategory: 'LifestyleApplication', inLanguage: lang, description, url: PAGE_URL[lang],
        image: shareImage, publisher: { '@id': `${SITE}/#organization` } },
    ],
  };
}

/** The phone where there is no WebGL; elsewhere it only keeps the place for the solid one. */
function FlatPhone({ className = '', screens }) {
  return (
    <div className={`${styles.phone} ${className}`}>
      <div className={styles.screen}>
        {screens.map((screen) => <img key={screen} src={screen} alt="" loading="lazy" decoding="async" />)}
        <i className={styles.island} />
        <i className={styles.clock}>9:41</i>
      </div>
    </div>
  );
}

/** A row that runs on without an end: the same pictures twice. */
function Ribbon({ speed, children }) {
  return (
    <div className={styles.ribbon} data-speed={speed}>
      <div className={styles.track}>{children('')}{children('again-')}</div>
    </div>
  );
}

export default function Landing({ lang, fonts }) {
  const t = landingCopy[lang];
  const page = useRef(null);
  const cover = coverOf(lang);
  const screen = (name) => `/landing/screens/${lang}-${name}.webp`;
  const shareImage = `${SITE}/landing/share-${lang}-v3.jpg`;
  const shareAlt = `Kailauz — ${t.shareTitle}`;
  const legal = lang === 'en' ? '/en' : '';

  useEffect(() => {
    let stop;
    let left = false;
    import('../lib/landing/scenes').then(({ startScenes }) => {
      if (left) return;
      const screens = Object.fromEntries(['home', 'lib', 'stats', 'recs', 'club', 'plan', 'cal'].map((name) => [name, `/landing/screens/${lang}-${name}.webp`]));
      stop = startScenes(page.current, { lang, units: landingCopy[lang].units, screens });
    });
    return () => { left = true; stop?.(); };
  }, [lang]);

  const Cover = ({ name, className = '', style }) => (
    <img className={`${styles.cover} ${className}`} style={style} src={cover(name)} width="320" height="480" alt="" loading="lazy" decoding="async" />
  );
  const place = (n) => `${styles.float} ${[styles.first, styles.second, styles.third][n]}`;
  const sticker = (name, n) => <img key={name} className={`${place(n)} ${styles.sticker}`} src={`/landing/stamps/${name}.webp`} alt="" loading="lazy" decoding="async" />;
  const things = [
    ['mona', 'dorian', 'little-life'].map((name, n) => <Cover key={name} name={name} className={place(n)} />),
    [
      ...t.messages.map(([name, text], n) => <div key={name} className={`${place(n)} ${styles.message}`}><b>{name}</b>{text}</div>),
      <Cover key="cover" name="shantaram" className={place(2)} />,
    ],
    ['sticker-006', 'sticker-012', 'sticker-028'].map(sticker),
    [<Cover key="a" name="midnight" className={place(0)} />, <Cover key="b" name="love-hyp" className={place(1)} />, sticker('ritual-7', 2)],
  ];

  return (
    <>
      <Head>
        <title>{t.title}</title>
        <meta name="description" content={t.description} />
        <meta name="robots" content="index, follow" />
        <meta name="theme-color" content="#16110E" />
        <link rel="canonical" href={PAGE_URL[lang]} />
        <link rel="alternate" hrefLang="ru" href={PAGE_URL.ru} />
        <link rel="alternate" hrefLang="en" href={PAGE_URL.en} />
        <link rel="alternate" hrefLang="x-default" href={PAGE_URL.ru} />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content={lang === 'en' ? 'en_US' : 'ru_RU'} />
        <meta property="og:locale:alternate" content={lang === 'en' ? 'ru_RU' : 'en_US'} />
        <meta property="og:image" content={shareImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={shareAlt} />
        <meta name="twitter:image" content={shareImage} />
        <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/favicon.png" />
        <meta property="og:url" content={PAGE_URL[lang]} />
        <meta property="og:title" content={t.shareTitle} />
        <meta property="og:description" content={t.description} />
        <meta property="og:site_name" content="kailauz" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={t.shareTitle} />
        <meta name="twitter:description" content={t.description} />
        <meta name="twitter:image:alt" content={shareAlt} />
        <link rel="preload" href="/landing/hero-mobile.webp" as="image" type="image/webp" media="(max-width: 820px)" />
        <link rel="preload" href="/landing/hero.webp" as="image" type="image/webp" media="(min-width: 821px)" />
        <link rel="manifest" href="/site.webmanifest" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData(lang, t.description, shareImage)) }} />
      </Head>

      <div className={`${styles.page} ${fonts}`} ref={page}>
        <header className={styles.header}>
          <a href={lang === 'en' ? '/en' : '/'}><img src="/landing/logo-glyph.png" alt="Kailauz" width="26" height="33" /></a>
          <nav aria-label={t.language}>
            {['ru', 'en'].map((code) => (
              <a key={code} className={code === lang ? undefined : styles.off} href={code === 'ru' ? '/' : '/en'} hrefLang={code} lang={code} aria-current={code === lang ? 'page' : undefined}>{code.toUpperCase()}</a>
            ))}
            <a className={styles.cta} href="https://t.me/kailauz" target="_blank" rel="noreferrer">Telegram</a>
          </nav>
        </header>

        <main>
          <section className={styles.opening}>
            <div className={styles.pin}>
              <div className={styles.photo} />
              <div className={styles.shade} />
              <div className={styles.dark} />
              <div className={styles.hero}>
                <h1>{t.hero.map((line, n) => <span key={line}><em className={n === 2 ? styles.accent : undefined}>{line}</em>{' '}</span>)}</h1>
                <p>{t.heroText}</p>
                <StoreBadges soon={t.soon} />
              </div>
              <h2 className={styles.promise}>{t.promise}</h2>
              <div className={styles.canvas} aria-hidden="true" />
              <div className={styles.trio} aria-hidden="true">
                <FlatPhone screens={[screen('lib')]} />
                <FlatPhone screens={[screen('stats')]} />
                <FlatPhone screens={[screen('home')]} />
              </div>
            </div>
          </section>

          <section className={styles.story}>
            <div className={styles.pin}>
              {BACKDROPS.map(([color, flower]) => (
                <div className={styles.backdrop} style={{ backgroundColor: color }} key={flower}><i style={{ backgroundImage: `url(/landing/flowers/${flower}.webp)` }} /></div>
              ))}
              <div className={styles.inside}>
                <div className={styles.texts}>
                  {t.story.map(({ step, title, text }) => <div className={styles.text} key={step}><h2>{title}</h2><p>{text}</p></div>)}
                </div>
                <div className={styles.stage} aria-hidden="true">
                  {things.map((group, n) => <div className={styles.things} key={t.story[n].step}>{group}</div>)}
                  <i className={styles.shadow} />
                  <div className={styles.canvas} />
                  <FlatPhone className={styles.big} screens={['recs', 'club', 'plan', 'cal'].map(screen)} />
                </div>
              </div>
              <ul className={styles.steps} aria-hidden="true">
                {t.story.map(({ step }) => <li key={step}><span>{step}</span><i><b /></i></li>)}
              </ul>
            </div>
          </section>

          <section className={styles.readers}>
            <h2 className={styles.reveal}>{t.readers[0]}<em>{t.readers[1]}</em></h2>
            <p className={`${styles.lead} ${styles.reveal}`}>{t.readersText}</p>
            <Ribbon speed="38">
              {(copy) => t.archetypes.map(([code, name, words]) => (
                <article className={styles.archetype} key={copy + code} aria-hidden={copy ? true : undefined}>
                  <img src={`/landing/archetypes/${code}.webp`} width="720" height="1020" alt="" loading="lazy" decoding="async" />
                  <h3>{name}</h3>
                  <p>{words}</p>
                </article>
              ))}
            </Ribbon>
          </section>

          <section className={styles.world}>
            <div className={styles.pin}>
              <div className={styles.worldTitle}>
                <h2>{t.world}</h2>
                <p><b className={styles.number}>0</b><span data-word>{t.units.countries.many ?? t.units.countries.other}</span></p>
              </div>
              <div className={styles.mapBox} aria-hidden="true">
                <img className={styles.land} src="/landing/map.svg" width="1560" height="848" alt="" loading="lazy" decoding="async" />
                <div className={styles.colours} />
                {PLACES.map(({ name, cover: book, left, top }, n) => (
                  <div className={`${styles.place} ${styles[name]}`} style={{ left, top }} key={name}>
                    <Cover name={book} />
                    <span><b>{t.places[n][0]}</b>{t.places[n][1]}</span>
                  </div>
                ))}
              </div>
              <p className={styles.worldText}>{t.worldText}</p>
            </div>
          </section>

          <section className={styles.more}>
            <h2 className={styles.reveal}>{t.more}</h2>
            <div className={styles.tiles}>
              <div className={`${styles.tile} ${styles.reveal}`} style={{ background: '#2F4F42' }}>
                <h3>{t.reviews}</h3>
                <div className={styles.stars} aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((star) => <svg key={star} viewBox="0 0 24 24" fill="#E8C98A"><path d={STAR} /></svg>)}
                </div>
                <p>{t.review} <button className={styles.spoiler} type="button">{t.spoiler}</button></p>
              </div>
              <div className={`${styles.tile} ${styles.reveal}`} style={{ background: '#7B3340' }}>
                <h3>{t.draw[0]}</h3>
                <p>{t.draw[1]}</p>
                <button className={styles.deck} type="button" aria-label={t.draw[2]}>{DECK.map((name) => <Cover key={name} name={name} />)}</button>
              </div>
              <div className={`${styles.tile} ${styles.reveal}`} style={{ background: '#4B3763' }}>
                <h3>{t.stamps[0]}</h3>
                <p>{t.stamps[1]}</p>
                <div className={styles.stamps} aria-hidden="true">
                  {STAMPS.map((name) => <img className={styles.stamp} key={name} src={`/landing/stamps/${name}.webp`} width="320" height="480" alt="" loading="lazy" decoding="async" />)}
                </div>
              </div>
            </div>
          </section>

          <section className={styles.year}>
            <div className={styles.pin}>
              <i className={styles.yearFlower} />
              <h2>{t.year}</h2>
              <b className={styles.total}>0</b>
              <p><span data-word>{t.units.books.many ?? t.units.books.other}</span>{t.yearText}</p>
              <div className={styles.fan} aria-hidden="true">{YEAR.map((name, n) => <Cover key={name} name={name} style={{ zIndex: 9 - Math.abs(n - 3) }} />)}</div>
            </div>
          </section>

          <section className={styles.move}>
            <h2 className={styles.reveal}>{t.move}</h2>
            <p className={`${styles.lead} ${styles.reveal}`}>{t.moveText}</p>
            <ul className={styles.reveal}>{t.sources.map((source) => <li key={source}>{source}</li>)}</ul>
            {MOVED.map((books, n) => (
              <Ribbon speed={n ? '-30' : '30'} key={books[0]}>
                {(copy) => books.map((name) => <Cover key={copy + name} name={name} />)}
              </Ribbon>
            ))}
          </section>

          <section className={styles.end}>
            <i className={styles.endFlower} />
            <h2 className={styles.reveal}>{t.end}</h2>
            <p className={styles.reveal}>{t.endText}</p>
            <div className={styles.reveal}><StoreBadges soon={t.soon} /></div>
            <footer>
              <span>© 2026 kailauz</span>
              <a href="https://t.me/kailauz" target="_blank" rel="noreferrer">Telegram</a>
              <a href="mailto:support@kailauz.com">support@kailauz.com</a>
              <a href={`${legal}/privacy`}>{t.privacy}</a>
              <a href={`${legal}/terms`}>{t.terms}</a>
            </footer>
          </section>
        </main>
      </div>
    </>
  );
}
