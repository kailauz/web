import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../lib/admin/api';
import { BOOK_STATUS, number, plural } from '../../lib/admin/labels';
import { bookOf } from '../../lib/admin/shape';
import { useAdmin, useBookSearch, useSaving } from '../../lib/admin/store';
import { BookDrawer, DeleteBooks } from './BookEditor';
import { Top } from './Shell';
import { PickTable, usePicked } from './table';
import { Badge, Button, Chips, Cover, Drawer, Empty, Fail, Field, Input, Loading, Select, cx } from './ui';

const Title = ({ book }) => <div className={cx('line')} style={{ gap: 12 }}><Cover src={book.cover} width={32} /><div style={{ minWidth: 0 }}><p className={cx('b nw')}>{book.title}</p><p className={cx('s t3 nw')}>{book.author}</p></div></div>;
const COLUMNS = [
  ['Книга', (book) => <Title book={book} />, 'title'],
  ['Год', (book) => book.year ?? '–'],
  ['Страниц', (book) => book.pages ?? '–', 'num'],
  ['Читателей', (book) => number(book.readers), 'num'],
  ['Откуда', (book) => book.source],
  ['Состояние', (book) => <Badge tone={BOOK_STATUS[book.status][1]}>{BOOK_STATUS[book.status][0]}</Badge>],
];

/** The most books the API gives at once. */
const MOST = 1000;

/** Choose the second card of the same book. */
function MergeDrawer({ book, onClose, onPick }) {
  const { keepBooks } = useAdmin();
  const [text, setText] = useState(book.title);
  const found = useBookSearch(text, 20)?.filter((item) => item.id !== book.id);
  return (
    <Drawer title="Объединить с…" onClose={onClose}>
      <Field label="Название или автор"><Input value={text} onChange={setText} /></Field>
      {found ? <div>{found.map((item) => <button key={item.id} type="button" className={cx('popItem')} onClick={() => { keepBooks([item]); onPick(bookOf(item)); }}><Title book={bookOf(item)} /></button>)}{!found.length && <p className={cx('t3')}>Ничего не нашли</p>}</div> : text.trim() && <Loading />}
    </Drawer>
  );
}
function GenreDrawer({ ids, onClose, onDone, reload }) {
  const { genres, book, genreName } = useAdmin();
  const [busy, run] = useSaving(reload);
  const [genre, setGenre] = useState(genres[0].key);
  const losing = ids.map(book).filter((item) => item?.genres.some((one) => one !== genre));
  const save = async () => { if (await run('genre', 'POST', 'books/genre', { body: { ids, genre }, done: 'Изменили' })) onDone(); };
  return (
    <Drawer title="Изменить жанр" pair onClose={onClose} footer={<><Button look="white" disabled={busy !== null} onClick={onClose}>Отмена</Button><Button busy={busy !== null} onClick={save}>{ids.length > 1 ? `Заменить у ${plural(ids.length, 'книги', 'книг', 'книг')}` : 'Заменить'}</Button></>}>
      <Field label="Жанр"><Select look="full" value={genre} onChange={setGenre} options={genres.map((item) => [item.key, item.name])} /></Field>
      {losing.length > 0 && <div><p className={cx('c t3')} style={{ marginBottom: 8 }}>Эти жанры пропадут</p>{losing.map((item) => <div key={item.id} className={cx('mini')} style={{ justifyContent: 'space-between' }}><span className={cx('nw')} style={{ flexShrink: 0, maxWidth: '50%' }}>{item.title}</span><span className={cx('s was nw')}>{item.genres.filter((one) => one !== genre).map(genreName).join(', ')}</span></div>)}</div>}
      <p className={cx('t2')}>{ids.length > 1 ? `У каждой из ${plural(ids.length, 'книги', 'книг', 'книг')}` : 'У книги'} останется один жанр: «{genreName(genre)}».</p>
      <p className={cx('s t3')}>Вернуть можно в «Журнале» 30 дней</p>
    </Drawer>
  );
}

export default function Books({ path: [, id], open }) {
  const { book, counts, watchCounts, keepBooks, reloadBooks, say, can } = useAdmin();
  useEffect(watchCounts, [watchCounts]);
  const counted = (fact) => (counts ? number(counts[fact]) : undefined);
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('readers');
  const [drawer, setDrawer] = useState(null);
  const [page, setPage] = useState(null);
  const asked = useRef(0);
  const end = useRef(null);
  /** The next part, or the list anew; an answer to an older question is dropped. */
  const load = useCallback(async (offset) => {
    asked.current += 1;
    const turn = asked.current;
    try {
      const { items, total, next_offset: next } = await api('GET', `books?${new URLSearchParams({ filter, sort, offset })}`);
      if (turn !== asked.current) return;
      keepBooks(items);
      setPage((now) => ({ ids: [...new Set([...(offset ? now.ids : []), ...items.map((item) => item.id)])], total, next }));
    } catch (error) {
      if (turn === asked.current) { say(error.message); setPage((now) => (now?.ids ? { ...now, next: null } : { problem: true })); }
    }
  }, [filter, sort, keepBooks, say]);
  useEffect(() => { setPage(null); load(0); }, [load]);
  useEffect(() => {
    if (!page?.next) return undefined;
    const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { watch.disconnect(); load(page.next); } });
    watch.observe(end.current);
    return () => watch.disconnect();
  }, [page, load]);
  /** The same part of the list as it is now, so a saved change does not send the person back to the top. */
  const refresh = async () => {
    asked.current += 1;
    const turn = asked.current, shown = page?.ids?.length || 50;
    const parts = await Promise.all(Array.from({ length: Math.ceil(shown / MOST) }, (_, index) => api('GET', `books?${new URLSearchParams({ filter, sort, offset: index * MOST, limit: Math.min(MOST, shown - index * MOST) })}`))).catch((error) => { say(error.message); return null; });
    if (!parts || turn !== asked.current) return;
    keepBooks(parts.flatMap((part) => part.items));
    setPage({ ids: [...new Set(parts.flatMap((part) => part.items.map((item) => item.id)))], total: parts.at(-1).total, next: parts.at(-1).next_offset });
  };
  const reload = () => Promise.all([refresh(), reloadBooks()]);
  const [busy, run] = useSaving(reload);
  const rows = page?.ids ? page.ids.map(book).filter(Boolean) : [];
  const picked = usePicked(rows);
  const chosen = rows.filter((item) => picked.ids.includes(item.id));
  const current = id === 'new' ? null : book(id);
  const close = () => { setDrawer(null); open('books'); };
  const compare = (a, b) => open(`check/duplicates/${a.id}_${b.id}`);
  const bulk = async (name, path, body, done) => { if (await run(name, 'POST', path, { body: { ids: picked.ids, ...body }, done })) picked.clear(); };
  const finish = () => { setDrawer(null); picked.clear(); };
  return (
    <>
      <Top title="Книги" />
      <div className={cx('body')}>
        <section className={cx('pane')}>
          {chosen.length > 0 && can('books') ? (
            <div className={cx('bulk')}>
              <span className={cx('b')} style={{ marginRight: 8 }}>Выбрано {chosen.length}</span><button type="button" className={cx('c t2')} onClick={picked.clear}>Снять выбор</button><span className={cx('grow')} />
              <Button look="mid" busy={busy === 'verified'} disabled={busy !== null || !chosen.some((item) => item.status === 'unverified')} onClick={() => bulk('verified', 'books/status', { status: 'verified' }, 'Подтвердили')}>Подтвердить</Button>
              <Button look="white mid" disabled={busy !== null || chosen.length !== 2} onClick={() => compare(...chosen)}>Объединить</Button>
              <Button look="white mid" busy={busy === 'covers'} disabled={busy !== null || chosen.every((item) => item.cover)} onClick={() => bulk('covers', 'books/covers', {}, 'Поставили в очередь поиска')}>Найти обложки</Button>
              <Button look="white mid" disabled={busy !== null} onClick={() => setDrawer('genre')}>Изменить жанр</Button>
              <Button look="white mid" busy={busy === 'hidden'} disabled={busy !== null || !chosen.some((item) => ['catalog', 'unverified'].includes(item.status))} onClick={() => bulk('hidden', 'books/status', { status: 'hidden' }, 'Скрыли')}>Скрыть</Button>
              <Button look="white mid redText" disabled={busy !== null} onClick={() => setDrawer('delete')}>Удалить</Button>
            </div>
          ) : (
            <Chips wide value={filter} onChange={setFilter} items={[['all', 'Все', counted('all')], ['catalog', 'Общий каталог'], ['private', 'Личные из импорта'], ['noCover', 'Без обложки', counted('no_cover')], ['noPages', 'Без страниц', counted('no_pages')], ['noText', 'Без описания', counted('no_text')], ['noAuthor', 'Без автора', counted('no_author')], ['noGenre', 'Без жанра', counted('no_genre')], ['noYear', 'Без года', counted('no_year')], ['noIsbn', 'Без ISBN', counted('no_isbn')], ['hidden', 'Скрытые']]}>
              <div className={cx('line')} style={{ marginLeft: 'auto' }}>
                <Select look="mid" label="Порядок" value={sort} onChange={setSort} options={[['readers', 'Больше читателей'], ['title', 'По названию'], ['year', 'Сначала новые']]} />
                {can('books') && <Button look="mid" onClick={() => open('books/new')}>＋ Книга</Button>}
              </div>
            </Chips>
          )}
          {!page ? <Loading /> : page.problem ? <Fail onRetry={() => load(0)} /> : rows.length ? <PickTable rows={rows} columns={COLUMNS} picked={picked} name={(item) => item.title} onOpen={(item) => open(`books/${item.id}`)} footer={`Показаны ${rows.length} из ${number(page.total)}`} /> : <Empty />}
          {page?.next && <div ref={end}><Loading /></div>}
        </section>
      </div>
      {drawer === 'delete' && <DeleteBooks ids={picked.ids} onClose={() => setDrawer(null)} onDone={finish} onSaved={refresh} />}
      {drawer === 'genre' && <GenreDrawer reload={reload} ids={picked.ids} onClose={() => setDrawer(null)} onDone={finish} />}
      {drawer === 'merge' && current && <MergeDrawer book={current} onClose={() => setDrawer(null)} onPick={(other) => { setDrawer(null); compare(current, other); }} />}
      {drawer !== 'merge' && id && <BookDrawer key={id} id={id === 'new' ? null : id} onClose={close} onMerge={() => setDrawer('merge')} onSaved={refresh} />}
    </>
  );
}
