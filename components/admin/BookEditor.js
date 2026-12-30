import { useEffect, useRef, useState } from 'react';
import { LANGUAGES, plural } from '../../lib/admin/labels';
import { useAdmin, useBook, useSaving } from '../../lib/admin/store';
import { BookForm, CoverField, bookError, changesOf, editable } from './BookForm';
import { useFinder } from './FindBook';
import { EditionDrawer, EditionList } from './Editions';
import { Button, Choice, Cover, Drawer, Empty, Event, Field, Input, Loading, Select, SwitchRow, cx } from './ui';

/** The card of one book, or an empty one for a new book (without an id). */
export function BookDrawer({ id, onClose, onMerge, onSaved }) {
  const book = useBook(id);
  const { book: row } = useAdmin();
  if (id && !book) return <Drawer title={row(id)?.title || 'Книга'} wide onClose={onClose}>{book === undefined ? <Loading /> : <Empty text="Ничего не нашли" />}</Drawer>;
  return <Editor book={book} onClose={onClose} onMerge={onMerge} onSaved={onSaved} />;
}
function Editor({ book, onClose, onMerge, onSaved }) {
  const { say, reloadBooks, can } = useAdmin();
  const [busy, run] = useSaving(async () => { await Promise.all([reloadBooks(book ? [book.id] : []), onSaved?.()]); });
  const [draft, setDraft] = useState(() => editable(book || { title: '', author: '', language: LANGUAGES[0][0], isbn: '', series: '', genres: [], description: '', cover: null }));
  const finder = useFinder(book, draft, setDraft);
  const [erasing, setErasing] = useState(false);
  /** The edition that is open over the card, or `new`. */
  const [opened, setOpened] = useState(null);
  // A saved edition may have changed the card under the form: what nobody typed over follows it.
  const seen = useRef(book);
  useEffect(() => {
    if (!book || seen.current === book) return;
    const was = editable(seen.current), now = editable(book);
    seen.current = book;
    setDraft((current) => ({ ...current, ...Object.fromEntries(Object.keys(now).filter((key) => String(current[key]) === String(was[key])).map((key) => [key, now[key]])) }));
  }, [book]);
  if (erasing) return <DeleteBooks ids={[book.id]} onClose={() => setErasing(false)} onDone={onClose} onSaved={onSaved} />;
  if (opened) return <EditionDrawer key={opened} book={book} edition={book.editions.find((item) => item.id === opened)} onBack={() => setOpened(null)} onSaved={onSaved} />;
  if (finder.offer) return <Drawer title={book.title} wide onClose={onClose} footer={finder.footer}>{finder.offer}</Drawer>;
  const save = async () => {
    const error = bookError(draft);
    if (error) { say(error); return; }
    if (await run('save', book ? 'PATCH' : 'POST', book ? `books/${book.id}` : 'books', { body: changesOf(draft, book && editable(book)), done: book ? 'Сохранили' : 'Добавили' })) onClose();
  };
  const hidden = book?.status === 'hidden';
  const hide = () => run('hide', 'POST', 'books/status', { body: { ids: [book.id], status: hidden ? 'catalog' : 'hidden' }, done: hidden ? 'Вернули в каталог' : 'Скрыли' });
  return (
    <Drawer title={book?.title || 'Новая книга'} wide onClose={onClose} footer={can('books') && (
      <>
        <Button busy={busy === 'save'} disabled={busy !== null} onClick={save}>Сохранить</Button>
        {book && <><Button look="white" disabled={busy !== null} onClick={onMerge}>Объединить с…</Button><Button look="white" busy={busy === 'hide'} disabled={busy !== null || book.status === 'private'} onClick={hide}>{hidden ? 'Вернуть' : 'Скрыть'}</Button><span className={cx('grow')} /><Button look="white redText" disabled={busy !== null} onClick={() => setErasing(true)}>Удалить</Button></>}
      </>
    )}>
      {finder.nothing}
      <div style={{ display: 'grid', gridTemplateColumns: '140px minmax(0, 1fr)', gap: 20 }}><CoverField draft={draft} set={setDraft} width={140} labels={[draft.cover ? 'Заменить' : 'Добавить']}>{can('books') && finder.button}</CoverField><BookForm draft={draft} set={setDraft} /></div>
      <Field label="О книге"><Input value={draft.description} onChange={(description) => setDraft({ ...draft, description })} rows={2} /></Field>
      {book && <EditionList editions={book.editions} onOpen={setOpened} onAdd={can('books') ? () => setOpened('new') : null} />}
      {book?.history.length > 0 && <div><p className={cx('c t3')} style={{ marginBottom: 4 }}>Откуда и что менялось</p>{book.history.map(([title, text, at], index) => <Event key={index} title={title} text={text} at={at} />)}</div>}
    </Drawer>
  );
}

const REASONS = [['in_catalog', 'Уже есть в каталоге'], ['not_a_book', 'Это не книга'], ['rules', 'Нарушает правила'], ['mistake', 'Добавлена по ошибке']];
/** The same people, in whatever order they are named. */
const people = (author) => author.toLowerCase().replace(/ё/g, 'е').split(',').map((name) => name.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()).sort().join();
/** A book leaves the catalog, the readers' own records never do. */
export function DeleteBooks({ ids, onClose, onDone, onSaved }) {
  const { books, book, reloadBooks } = useAdmin();
  const [busy, run] = useSaving(async () => { await Promise.all([reloadBooks([], { pairs: true }), onSaved?.()]); });
  const chosen = books.filter((item) => ids.includes(item.id));
  const readers = chosen.reduce((sum, item) => sum + item.readers, 0);
  const twin = chosen.length === 1 && chosen[0].similar ? book(chosen[0].similar) : null;
  const [fate, setFate] = useState('keep');
  const [picked, setPicked] = useState(null);
  const reason = picked ?? (fate === 'replace' ? 'in_catalog' : 'mistake');
  const sameAuthor = twin && people(twin.author) === people(chosen[0].author);
  const [tell, setTell] = useState(true);
  const erase = async () => {
    const body = { ids, reason, tell: tell && readers > 0, ...(twin && fate === 'replace' ? { replace: twin.id } : {}) };
    if (await run('erase', 'POST', 'books/delete', { body, done: 'Удалили' })) onDone();
  };
  return (
    <Drawer title={chosen.length > 1 ? `Удалить ${plural(chosen.length, 'книгу', 'книги', 'книг')}?` : 'Удалить книгу?'} pair onClose={onClose} footer={<><Button look="white" disabled={busy !== null} onClick={onClose}>Отмена</Button><Button look="red" busy={busy !== null} onClick={erase}>Удалить</Button></>}>
      <div style={{ display: 'grid', gap: 12 }}>{chosen.map((item) => <div key={item.id} className={cx('line')} style={{ gap: 16 }}><Cover src={item.cover} width={chosen.length > 1 ? 32 : 56} /><div style={{ minWidth: 0 }}><p className={cx('b')}>{item.title}</p>{chosen.length === 1 && item.author && <p className={cx('s t2')} style={{ marginTop: 4 }}>{item.author}</p>}<p className={cx('s t3')} style={{ marginTop: 4 }}>{item.readers ? `Она в библиотеке у ${plural(item.readers, 'читателя', 'читателей', 'читателей')}` : 'Её нет ни у кого в библиотеке'}</p></div></div>)}</div>
      {readers > 0 && (
        <div role="radiogroup" aria-label="Что будет с книгой у читателя" style={{ display: 'grid', gap: 12 }}>
          <p className={cx('c t3')}>Что будет с книгой у читателя</p>
          <Choice on={fate === 'keep'} title="Оставить только у него" text="Из общего каталога книга пропадёт, личная запись останется" onChoose={() => setFate('keep')} />
          {twin && <Choice on={fate === 'replace'} title="Заменить книгой из каталога" text={`«${twin.title}», ${twin.author}. Статус, оценка и заметки перейдут к ней`} onChoose={() => setFate('replace')} />}
          {twin && !sameAuthor && <p className={cx('notice')}>У книги в каталоге другой автор. Заменяйте, только если это одна и та же книга.</p>}
        </div>
      )}
      <Field label="Причина"><Select look="full" value={reason} onChange={setPicked} options={REASONS} /></Field>
      {readers > 0 && <SwitchRow label="Сообщить читателю" on={tell} onChange={setTell} />}
      <p className={cx('s t3')} style={{ marginTop: 'auto' }}>Удаление можно отменить в «Журнале» 30 дней</p>
    </Drawer>
  );
}
