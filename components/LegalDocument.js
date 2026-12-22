import Head from 'next/head';
import Link from 'next/link';
import Image from 'next/image';

import styles from '../styles/LegalDocument.module.css';

const SUPPORT_EMAIL = 'support@kailauz.com';

const inline = (text) => text.split('**').map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part));

/** Section text: a line is a paragraph, a line that starts with «- » is a list item, **…** is bold. */
function Body({ text }) {
  const blocks = [];
  for (const line of text.split('\n').filter(Boolean)) {
    if (!line.startsWith('- ')) blocks.push(line);
    else if (Array.isArray(blocks.at(-1))) blocks.at(-1).push(line.slice(2));
    else blocks.push([line.slice(2)]);
  }
  return blocks.map((block, index) => (Array.isArray(block)
    ? <ul key={index}>{block.map((item) => <li key={item}>{inline(item)}</li>)}</ul>
    : <p key={index}>{inline(block)}</p>));
}

export default function LegalDocument({ copy, lang, slug }) {
  const ru = `https://www.kailauz.com/${slug}`;
  const en = `https://www.kailauz.com/en/${slug}`;
  const home = lang === 'en' ? '/en' : '/';
  return (
    <>
      <Head>
        <title>{`kailauz — ${copy.title}`}</title>
        <meta name="robots" content="index, follow" />
        <meta name="description" content={copy.intro} />
        <meta name="theme-color" content="#FAF8F4" />
        <link rel="canonical" href={lang === 'en' ? en : ru} />
        <link rel="alternate" hrefLang="ru" href={ru} />
        <link rel="alternate" hrefLang="en" href={en} />
        <link rel="alternate" hrefLang="x-default" href={ru} />
      </Head>
      <main className={styles.page}>
        <div className={styles.wrap}>
          <header className={styles.header}>
            <Link href={home} aria-label="kailauz">
              <Image src="/logo.png" alt="kailauz" className={styles.brandLogo} width="44" height="44" />
            </Link>
            <Link href={home} className={styles.backLink}>← {copy.back}</Link>
          </header>
          <article className={styles.document}>
            <h1>{copy.title}</h1>
            <p className={styles.meta}>{copy.updated}</p>
            <p className={styles.intro}>{copy.intro}</p>
            {copy.sections.map((section) => (
              <section key={section.title} className={styles.section}>
                <h2>{section.title}</h2>
                <Body text={section.body} />
              </section>
            ))}
            <a className={styles.contact} href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
          </article>
        </div>
      </main>
    </>
  );
}
