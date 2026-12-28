import styles from '../styles/LinkPage.module.css';
import LinkPage from './LinkPage';
import PageActions from './PageActions';

const copy = {
  ru: { book: 'Книга', dead: 'Книга недоступна', after: 'После установки откройте книгу отсюда', pages: (count) => `${count} стр.` },
  en: { book: 'Book', dead: 'Book unavailable', after: 'Once installed, open the book from here', pages: (count) => `${count} pp.` },
};

/** Where a link to a book leads without the app (board `link-site-book`). */
export default function BookPage({ lang, id, data, dead, stores }) {
  const t = copy[lang];
  const name = data ? data.title : dead ? t.dead : t.book;
  const about = data ? [data.genre, data.page_count ? t.pages(data.page_count) : null].filter(Boolean).join(' · ') : '';

  return (
    <LinkPage lang={lang} tone={dead ? 'dead' : 'book'} path={`/book/${id}`} type="book" title={`${name} — Kailauz`} description={data?.author ?? undefined} image={data?.cover_url}
      actions={<PageActions lang={lang} stores={stores} open={dead ? null : `kailauz://books/${id}`} after={t.after} />}>
      {data?.cover_url ? <img className={styles.cover} src={data.cover_url} alt="" width="180" height="270" /> : null}
      <h1>{name}</h1>
      {data?.author || data?.published_year ? <p>{[data.author, data.published_year].filter(Boolean).join(' · ')}</p> : null}
      {about ? <p className={styles.strong}>{about}</p> : null}
    </LinkPage>
  );
}
