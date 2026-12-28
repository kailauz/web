import styles from '../styles/LinkPage.module.css';
import LinkPage from './LinkPage';
import PageActions from './PageActions';

const copy = {
  ru: { shelf: 'Полка', dead: 'Полка недоступна', after: 'После установки откройте полку отсюда', books: { one: 'книга', few: 'книги', many: 'книг', other: 'книги' } },
  en: { shelf: 'Shelf', dead: 'Shelf unavailable', after: 'Once installed, open the shelf from here', books: { one: 'book', other: 'books' } },
};

/** Where a link to a shelf leads without the app (boards `link-site-shelf`, `link-site-shelf-desktop`, `link-site-dead`). */
export default function ShelfPage({ lang, id, data, dead, stores }) {
  const t = copy[lang];
  const name = data ? data.name : dead ? t.dead : t.shelf;
  const count = data ? `${data.total_books} ${t.books[new Intl.PluralRules(lang).select(data.total_books)]}` : null;

  return (
    <LinkPage lang={lang} tone={dead ? 'dead' : 'shelf'} path={`/shelf/${id}`} title={`${name} — Kailauz`} description={data ? `${t.shelf} @${data.handle} · ${count}` : undefined}
      image={data?.books.find((book) => book.cover_url)?.cover_url}
      actions={<PageActions lang={lang} stores={stores} open={dead ? null : `kailauz://social/shelf/${id}`} after={t.after} />}
      below={data?.books.length ? <ul className={styles.books}>
        {data.books.map((book) => <li key={book.id}>
          {book.cover_url ? <img src={book.cover_url} alt="" width="106" height="159" loading="lazy" /> : <span className={styles.blank} aria-hidden="true">{book.title}</span>}
          <b>{book.title}</b>
          {book.author ? <span>{book.author}</span> : null}
        </li>)}
      </ul> : null}>
      <h1>{name}</h1>
      {data ? <>
        <p>{t.shelf} · @{data.handle}</p>
        {data.description ? <p className={`${styles.about} ${styles.apart}`}>{data.description}</p> : null}
        <p className={styles.strong}>{count}</p>
      </> : null}
    </LinkPage>
  );
}
