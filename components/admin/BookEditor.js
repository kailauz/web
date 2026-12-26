import { useState } from 'react';
import { jpegOf } from '../../lib/admin/image';
import { LANGUAGES, plural } from '../../lib/admin/labels';
import { languageName } from '../../lib/admin/shape';
import { useAdmin, useBook, useSaving } from '../../lib/admin/store';
import { Button, Choice, Cover, Drawer, Empty, Event, Field, Input, Loading, Select, SwitchRow, cx } from './ui';

export const editable = ({ title, author, year, pages, language, isbn, series, genres, description, cover }) => ({ title, author, year: year ?? '', pages: pages ?? '', language, isbn, series, genres, description, cover });
const whole = (value) => (String(value).trim() ? Number(value) : null);
/** What to tell the person before a book is saved; the server checks the same. */
export function bookError(draft) {
  if (!draft.title.trim()) return 'Впишите название';
  if (!draft.author.trim()) return 'Впишите автора';
  if (draft.pages !== '' && !(Number.isInteger(Number(draft.pages)) && draft.pages > 0 && draft.pages <= 20000)) return 'Число страниц: от 1 до 20 000';
  if (draft.year !== '' && !Number.isInteger(Number(draft.year))) return 'Год пишется цифрами';
  const isbn = draft.isbn.replace(/[\s-]/g, '');
  if (isbn && !/^(\d{9}[\dXx]|\d{13})$/.test(isbn)) return 'В ISBN 10 или 13 цифр';
  return null;
}
/** What was changed on the form, as the API takes it: a field nobody touched is not sent, so it cannot undo the work of somebody else. */
export function bookChanges(draft, book) {
  const as = ({ title, author, year, pages, language, isbn, series, genres, description }) => ({ title: title.trim(), author: author.trim(), year: whole(year), pages: whole(pages), language, isbn: isbn.trim(), series: series.trim(), genres, description: description.trim() });
  const now = as(draft);
  const was = book && as(editable(book));
  return { ...Object.fromEntries(Object.entries(now).filter(([key, value]) => String(value ?? '') !== String((was ? was[key] : '') ?? ''))), ...(draft.picture ? { cover: draft.picture } : {}) };
}

export function CoverField({ draft, set, width, labels, onFind, finding }) {
  const { say } = useAdmin();
  const choose = async (event) => {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    try {
      const picture = await jpegOf(file);
      set((current) => ({ ...current, picture, cover: `data:image/jpeg;base64,${picture}` }));
    } catch (error) {
      say(error.message);
    }
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Cover src={draft.cover} width={width} />
      <label className={cx('btn white mid full')} style={{ cursor: 'pointer' }}>{labels[0]}<input type="file" accept="image/*" hidden onChange={choose} /></label>
      {labels[1] && <Button look="white mid full" busy={finding} disabled={Boolean(draft.cover)} onClick={onFind}>{labels[1]}</Button>}
    </div>
  );
}
export function BookForm({ draft, set, full }) {
  const field = (name) => ({ value: draft[name], onChange: (value) => set({ ...draft, [name]: value }) });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: full ? 14 : 12, minWidth: 0 }}>
      <Field label="Название"><Input {...field('title')} /></Field>
      <Field label="Автор"><Input {...field('author')} /></Field>
      <div className={cx(full && 'trio')} style={full ? undefined : { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Год"><Input {...field('year')} inputMode="numeric" /></Field>
        <Field label="Страниц"><Input {...field('pages')} inputMode="numeric" /></Field>
        {full && <Field label="Язык"><Select look="full" {...field('language')} options={LANGUAGES.some(([code]) => code === draft.language) ? LANGUAGES : [...LANGUAGES, [draft.language, languageName(draft.language)]]} /></Field>}
      </div>
      {full && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="ISBN"><Input {...field('isbn')} placeholder="Не указан" /></Field>
            <Field label="Серия и номер"><Input {...field('series')} placeholder="Не указана" /></Field>
          </div>
          <Genres value={draft.genres} onChange={(genres) => set({ ...draft, genres })} />
          <Field label="О книге"><Input {...field('description')} rows={3} /></Field>
        </>
      )}
    </div>
  );
}
function Genres({ value, onChange }) {
  const { genres, genreName } = useAdmin();
  const rest = genres.filter((item) => !value.includes(item.key));
  return (
    <div className={cx('field')}>
      <span>Жанры</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {value.map((item) => <button key={item} type="button" className={cx('chip')} aria-label={`Убрать жанр ${genreName(item)}`} onClick={() => onChange(value.filter((other) => other !== item))}>{genreName(item)} ✕</button>)}
        {rest.length > 0 && (
          <span className={cx('chip pickChip')}>＋ Жанр
            <select aria-label="Добавить жанр" value="" onChange={(event) => onChange([...value, event.target.value])}><option value="" disabled>Жанр</option>{rest.map((item) => <option key={item.key} value={item.key}>{item.name}</option>)}</select>
          </span>
        )}
      </div>
    </div>
  );
}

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
  const [erasing, setErasing] = useState(false);
  if (erasing) return <DeleteBooks ids={[book.id]} onClose={() => setErasing(false)} onDone={onClose} onSaved={onSaved} />;
  const save = async () => {
    const error = bookError(draft);
    if (error) { say(error); return; }
    if (await run('save', book ? 'PATCH' : 'POST', book ? `books/${book.id}` : 'books', { body: bookChanges(draft, book), done: book ? 'Сохранили' : 'Добавили' })) onClose();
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
      <div style={{ display: 'grid', gridTemplateColumns: '140px minmax(0, 1fr)', gap: 20 }}><CoverField draft={draft} set={setDraft} width={140} labels={[draft.cover ? 'Заменить' : 'Добавить']} /><BookForm draft={draft} set={setDraft} /></div>
      <Field label="О книге"><Input value={draft.description} onChange={(description) => setDraft({ ...draft, description })} rows={2} /></Field>
      {book?.editions.length > 0 && <div><p className={cx('c t3')} style={{ marginBottom: 4 }}>Издания</p>{book.editions.map(([title, text, at], index) => <Event key={index} title={title} text={text} at={at} />)}</div>}
      {book?.history.length > 0 && <div><p className={cx('c t3')} style={{ marginBottom: 4 }}>Откуда и что менялось</p>{book.history.map(([title, text, at], index) => <Event key={index} title={title} text={text} at={at} />)}</div>}
    </Drawer>
  );
}

const REASONS = [['in_catalog', 'Уже есть в каталоге'], ['not_a_book', 'Это не книга'], ['rules', 'Нарушает правила'], ['mistake', 'Добавлена по ошибке']];
/** A book leaves the catalog, the readers' own records never do. */
export function DeleteBooks({ ids, onClose, onDone, onSaved }) {
  const { books, book, reloadBooks } = useAdmin();
  const [busy, run] = useSaving(async () => { await Promise.all([reloadBooks(), onSaved?.()]); });
  const chosen = books.filter((item) => ids.includes(item.id));
  const readers = chosen.reduce((sum, item) => sum + item.readers, 0);
  const twin = chosen.length === 1 && chosen[0].similar ? book(chosen[0].similar) : null;
  const [fate, setFate] = useState(twin ? 'replace' : 'keep');
  const [reason, setReason] = useState(REASONS[0][0]);
  const [tell, setTell] = useState(true);
  const erase = async () => {
    const body = { ids, reason, tell: tell && readers > 0, ...(twin && fate === 'replace' ? { replace: twin.id } : {}) };
    if (await run('erase', 'POST', 'books/delete', { body, done: 'Удалили' })) onDone();
  };
  return (
    <Drawer title={chosen.length > 1 ? `Удалить ${plural(chosen.length, 'книгу', 'книги', 'книг')}?` : 'Удалить книгу?'} pair onClose={onClose} footer={<><Button look="white" disabled={busy !== null} onClick={onClose}>Отмена</Button><Button look="red" busy={busy !== null} onClick={erase}>Удалить</Button></>}>
      <div style={{ display: 'grid', gap: 12 }}>{chosen.map((item) => <div key={item.id} className={cx('line')} style={{ gap: 16 }}><Cover src={item.cover} width={chosen.length > 1 ? 32 : 56} /><div style={{ minWidth: 0 }}><p className={cx('b')}>{item.title}</p><p className={cx('s t3')} style={{ marginTop: 4 }}>{item.readers ? `Она в библиотеке у ${plural(item.readers, 'читателя', 'читателей', 'читателей')}` : 'Её нет ни у кого в библиотеке'}</p></div></div>)}</div>
      {readers > 0 && (
        <div role="radiogroup" aria-label="Что будет с книгой у читателя" style={{ display: 'grid', gap: 12 }}>
          <p className={cx('c t3')}>Что будет с книгой у читателя</p>
          {twin && <Choice on={fate === 'replace'} title="Заменить книгой из каталога" text={`«${twin.title}», ${twin.author}. Статус, оценка и заметки сохранятся`} onChoose={() => setFate('replace')} />}
          <Choice on={fate === 'keep'} title="Оставить только у него" text="Из общего каталога книга пропадёт, личная запись останется" onChoose={() => setFate('keep')} />
        </div>
      )}
      <Field label="Причина"><Select look="full" value={reason} onChange={setReason} options={REASONS} /></Field>
      {readers > 0 && <SwitchRow label="Сообщить читателю" on={tell} onChange={setTell} />}
    </Drawer>
  );
}
