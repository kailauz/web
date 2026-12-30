import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../lib/admin/api';
import { plural } from '../../lib/admin/labels';
import { didBy, sourceOf } from '../../lib/admin/shape';
import { useAdmin, useBook, useSaving } from '../../lib/admin/store';
import { DeleteBooks } from './BookEditor';
import { BookForm, CoverField, bookError, changesOf, editable } from './BookForm';
import { useFinder } from './FindBook';
import { EditionForm, editionDraft } from './Editions';
import { Top } from './Shell';
import { Badge, Button, Chips, Cover, Empty, Fail, Icon, Loading, Pairs, Person, Will, cx } from './ui';
import { WriteDrawer } from './ReaderActions';

const Row = ({ on, cover, title, text, note, badge, onClick }) => (
  <button type="button" className={cx('row withCover', on && 'on')} onClick={onClick}>
    <Cover src={cover} width={40} />
    <span style={{ minWidth: 0 }}><p className={cx('b nw')}>{title}</p><p className={cx('s t2 nw')} style={{ marginTop: 2 }}>{text}</p><p className={cx('s t3 nw')} style={{ marginTop: 4 }}>{note}</p>{badge && <span style={{ display: 'block', marginTop: 8 }}>{badge}</span>}</span>
  </button>
);

const UNDO = ['Вернуть', 'В «Журнале», 30 дней'];
const Seen = ({ title, children }) => <div className={cx('line')} style={{ justifyContent: 'space-between', marginBottom: 8 }}><p className={cx('c t3')}>{title}</p>{children}</div>;

function NewBook({ book, onCompare, onNext, onDone }) {
  const { book: find, reader, reloadBooks, say } = useAdmin();
  // A decided book leaves the page before the list comes anew.
  const [busy, run] = useSaving((name) => { if (name === 'confirm') onDone(); return reloadBooks([book.id]); });
  const [draft, setDraft] = useState(() => editable(book));
  const finder = useFinder(book, draft, setDraft);
  const [drawer, setDrawer] = useState(null);
  const twin = find(book.similar);
  const by = reader(book.addedBy);
  const save = async (confirm) => {
    if (busy) return;
    const error = bookError(draft);
    if (error) { say(error); return; }
    if (!await run(confirm ? 'confirm' : 'save', 'PATCH', `books/${book.id}`, { body: { ...changesOf(draft, editable(book)), ...(confirm ? { confirm } : {}) }, done: confirm ? 'Подтвердили' : 'Сохранили' })) return;
    if (!confirm) setDraft((current) => ({ ...current, picture: undefined, link: undefined, publisher: undefined }));
  };
  useEffect(() => {
    if (drawer || finder.offer) return undefined;
    // By the place of the key, so the letters work in the Russian layout too.
    const onKey = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.target.closest('input, textarea, select')) return;
      if (event.code === 'KeyY') save(true);
      else if (event.code === 'KeyD') setDrawer('delete');
      else if (event.code === 'ArrowDown') onNext();
      else return;
      event.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });
  return (
    <>
      <section className={cx('pane')} style={{ overflow: 'hidden' }}>
        {finder.offer ? <div className={cx('work')}><div className={cx('line')} style={{ gap: 16 }}><Cover src={draft.cover} width={72} /><div style={{ minWidth: 0 }}><h2 className={cx('h')}>{draft.title}</h2><p className={cx('t2')} style={{ marginTop: 4 }}>{draft.author}</p></div></div>{finder.offer}</div> : <div className={cx('work')}>{finder.nothing}<div className={cx('bookPane')}><CoverField draft={draft} set={setDraft} width="var(--cover)" labels={['Заменить обложку', 'Найти обложку']} finding={busy === 'cover'} onFind={() => run('cover', 'POST', 'books/covers', { body: { ids: [book.id] }, done: 'Поставили в очередь поиска' })}>{finder.button}</CoverField><BookForm draft={draft} set={setDraft} full /></div><Will items={[['Подтвердить', 'Сохранит правки и уберёт книгу из проверки. Книга останется в каталоге'], ['Сохранить', 'Сохранит правки, книга останется в проверке'], ['Удалить', 'Книга уйдёт из каталога. Сначала спросим, что будет с ней у читателя']]} /></div>}
        <div className={cx('foot')}>{finder.offer ? finder.footer : <><Button busy={busy === 'confirm'} disabled={busy !== null} onClick={() => save(true)}>Подтвердить</Button><Button look="white" busy={busy === 'save'} disabled={busy !== null} onClick={() => save(false)}>Сохранить</Button><span className={cx('grow')} /><Button look="white redText" disabled={busy !== null} onClick={() => setDrawer('delete')}>Удалить</Button></>}</div>
      </section>
      <aside className={cx('pane paper pad')}>
        {twin && (
          <>
            <div><h2 className={cx('h')}>Похожая в каталоге</h2><p className={cx('s t3')} style={{ marginTop: 4 }}>Название совпало, сверьте автора</p></div>
            <div className={cx('card')} style={{ display: 'grid', gridTemplateColumns: '56px minmax(0, 1fr)', gap: 12 }}><Cover src={twin.cover} width={56} /><div style={{ minWidth: 0 }}><p className={cx('b nw')}>{twin.title}</p><p className={cx('s t2')} style={{ marginTop: 2 }}>{twin.author}</p><p className={cx('s t3')} style={{ marginTop: 4 }}>{twin.year && `${twin.year} · `}{plural(twin.readers, 'читатель', 'читателя', 'читателей')}</p></div><Button look="tint mid" style={{ gridColumn: '1 / 3' }} onClick={() => onCompare(`${twin.id}_${book.id}`)}>Сравнить и объединить</Button></div>
          </>
        )}
        {by && <div className={cx(twin && 'block')}><p className={cx('c t3')} style={{ marginBottom: 8 }}>Кто добавил</p><Person name={by.name} note={by.added || by.handle} /><Button look="white mid full" style={{ marginTop: 16 }} onClick={() => setDrawer('write')}>Написать читателю</Button></div>}
        <div className={cx('block')}><Seen title="Сейчас у читателей"><Badge tone="info">Уже видна всем</Badge></Seen><Pairs items={[['В библиотеках', book.readers], ['Прочтений', book.reads ?? 0], ['Отзывов', book.reviews ?? 0]]} /></div>
        <p className={cx('line keys s t3')} style={{ marginTop: 'auto' }}>{[['Y', 'подтвердить'], ['D', 'удалить'], ['↓', 'дальше']].map(([key, what]) => <span key={key} className={cx('line')}><span className={cx('key')}>{key}</span>{what}</span>)}</p>
      </aside>
      {drawer === 'delete' && <DeleteBooks ids={[book.id]} onClose={() => setDrawer(null)} onSaved={onDone} onDone={() => setDrawer(null)} />}
      {drawer === 'write' && <WriteDrawer ids={[by.id]} onClose={() => setDrawer(null)} />}
    </>
  );
}

const Facts = ({ title, items }) => <div className={cx('card')} style={{ padding: '12px 20px' }}><p className={cx('c t3')} style={{ marginBottom: 6 }}>{title}</p><Pairs items={items} /></div>;
/** What the card of the book says now. Of many editions only the number. */
function factsOf(book) {
  const main = book.editions.find((edition) => edition.main), others = book.editions.filter((edition) => edition !== main);
  return [['Основное издание', main?.line || 'Нет'], ...(others.length > 3 ? [['Ещё изданий', others.length]] : others.map((edition) => ['Ещё издание', edition.line])), ['Год', book.year || 'Нет'], ['Серия', book.series || 'Нет']];
}
/** What stays with those who chose the edition that is taken away. */
const kept = (count) => (count ? ` ${count === 1 ? 'У читателя, который его выбрал' : `У ${plural(count, 'читателя', 'читателей', 'читателей')}, которые его выбрали`}, оно останется` : '');

/** A message about the book, or a description that a reader added. The first only closes the message; an edition or a text is left or taken away. */
function Proposal({ item, open, onDone }) {
  const { book: find, reader, reloadBooks } = useAdmin();
  const book = find(item.book);
  const [busy, run] = useSaving(() => { onDone(); return reloadBooks([book.id]); });
  const message = item.type === 'fix', about = item.edition ? 'edition' : item.type === 'description' || item.kind === 'description' ? 'text' : 'data';
  const elsewhere = useSources(about === 'data' && item.kind === 'data' && book.id);
  const by = reader(item.by);
  const [writing, setWriting] = useState(false);
  // A message that is right takes the thing away; of what a reader added, to accept is to leave it.
  const decide = (name, accept, done) => run(name, 'POST', `proposals/${item.id}`, { body: { accept }, done });
  const leave = () => decide('leave', !message, 'Оставили'), remove = () => decide('remove', message, 'Убрали');
  const known = item.edition && book.editions.find((edition) => edition.id === item.edition.id);
  const will = {
    data: [['Открыть книгу', 'Исправите карточку сами. Сообщение останется в очереди'], ['Закрыть сообщение', 'Засчитаем его как верное. Сама книга от этого не изменится'], ['Отклонить', 'Сообщение закроется как неверное. Книга останется как есть']],
    edition: [['Оставить', 'Сообщение закроется, издание останется у книги'], ['Убрать издание', `Больше никому не предложим.${kept(known?.readers)}`], UNDO],
    text: [['Оставить', message ? 'Сообщение закроется, описание останется у книги' : 'Описание останется у книги и уйдёт из проверки'], ['Убрать', 'У книги не будет описания, пока его не добавят снова'], UNDO],
  }[about];
  const openBook = (look) => <Button look={look} disabled={busy !== null} onClick={() => open(`books/${book.id}`)}>Открыть книгу</Button>;
  return (
    <>
      <section className={cx('pane')} style={{ overflow: 'hidden' }}>
        <div className={cx('work')}>
          <div className={cx('line')} style={{ gap: 16 }}><Cover src={book.cover} width={72} /><div><h2 className={cx('h')}>{book.title}</h2><p className={cx('t2')} style={{ marginTop: 4 }}>{book.author} · {plural(book.readers, 'читатель', 'читателя', 'читателей')}</p></div></div>
          {about === 'data' && <Facts title="Сейчас в карточке" items={factsOf(book)} />}
          {about === 'edition' && <div className={cx('card')} style={{ padding: '16px 20px' }}><p className={cx('c t3')} style={{ marginBottom: 12 }}>Сообщение об этом издании</p><div className={cx('line')} style={{ gap: 12 }}><Cover src={item.edition.cover} width={40} /><div style={{ minWidth: 0 }}><p className={cx('b nw')}>{[item.edition.publisher, item.edition.year].filter(Boolean).join(', ') || 'Издание'}</p><p className={cx('s t3')} style={{ marginTop: 4 }}>{[item.edition.pages && `${item.edition.pages} стр.`, known && plural(known.readers, 'читатель', 'читателя', 'читателей'), item.edition.isbn && `ISBN ${item.edition.isbn}`].filter(Boolean).join(' · ')}</p></div></div></div>}
          {about === 'text' && <div className={cx('card')} style={{ padding: '16px 20px' }}><div className={cx('line')} style={{ justifyContent: 'space-between', marginBottom: 12 }}><p className={cx('c t3')}>О книге{!message && by && `, ${didBy(by, 'добавила', 'добавил')}`}</p><Badge tone="info">Уже видно читателям</Badge></div><p style={{ whiteSpace: 'pre-line' }}>{item.description}</p><p className={cx('s t3')} style={{ marginTop: 12 }}>{plural(item.description?.length ?? 0, 'знак', 'знака', 'знаков')}</p></div>}
          {item.comment && <div className={cx('bubble')} style={{ maxWidth: 'none' }}><p className={cx('c accent')} style={{ marginBottom: 4 }}>{by?.name ?? 'Читатель'}</p><p>{item.comment}</p></div>}
          <Will items={will} />
        </div>
        <div className={cx('foot')}>{about === 'data' ? <><Button look="white" busy={busy === 'close'} disabled={busy !== null} onClick={() => decide('close', true, 'Закрыли')}>Закрыть сообщение</Button><Button look="white" busy={busy === 'no'} disabled={busy !== null} onClick={() => decide('no', false, 'Отклонили')}>Отклонить</Button><span className={cx('grow')} />{openBook()}</>
          : <><Button busy={busy === 'leave'} disabled={busy !== null} onClick={leave}>Оставить</Button><Button look={about === 'edition' ? 'white redText' : 'white'} busy={busy === 'remove'} disabled={busy !== null} onClick={remove}>{about === 'edition' ? 'Убрать издание' : 'Убрать'}</Button><span className={cx('grow')} />{openBook('white')}</>}</div>
      </section>
      <aside className={cx('pane paper pad')}>
        {about === 'data' && item.kind === 'data' && (elsewhere === null ? <Loading /> : elsewhere.length > 0 && <div><p className={cx('c t3')} style={{ marginBottom: 8 }}>Что в других источниках</p><Pairs items={elsewhere.map(sourceOf)} /></div>)}
        {by && <Sender title={message ? 'Кто написал' : 'Кто добавил'} by={by} score={item.score} className={cx(elsewhere?.length > 0 && 'block')} onWrite={() => setWriting(true)} />}
      </aside>
      {writing && <WriteDrawer ids={[by.id]} onClose={() => setWriting(false)} />}
    </>
  );
}

/** An edition from a reader: corrected in place and taken, or declined. */
function NewEdition({ item, open, onDone }) {
  const { book: find, reader, reloadBooks, say } = useAdmin();
  const book = find(item.book);
  const [busy, run] = useSaving((name) => { if (name !== 'cover') onDone(); return reloadBooks([book.id]); });
  const [draft, setDraft] = useState(() => editionDraft(item.edition));
  const [writing, setWriting] = useState(false);
  const id = item.id.slice(1);
  const finder = useFinder(book, draft, setDraft, id);
  const by = reader(item.by);
  const others = book.editions.filter((edition) => edition.id !== id);
  const decide = (accept) => {
    const error = accept && bookError(draft);
    if (error) { say(error); return; }
    run(accept ? 'yes' : 'no', 'POST', `proposals/${item.id}`, { body: { accept, ...(accept ? { edition: changesOf(draft, editionDraft(item.edition)) } : {}) }, done: accept ? 'Приняли' : 'Отклонили' });
  };
  const findCover = () => {
    const error = bookError(draft);
    if (error) { say(error); return; }
    run('cover', 'POST', `editions/${id}/cover`, { body: { isbn: draft.isbn.trim() } });
  };
  return (
    <>
      <section className={cx('pane')} style={{ overflow: 'hidden' }}>
        <div className={cx('work')} style={{ gap: 20 }}>
          <div><h2 className={cx('h')}>Новое издание книги «{book.title}»</h2><p className={cx('t2')} style={{ marginTop: 4 }}>У издания свои обложка, издательство, год, страницы и ISBN. Описание, жанры и серия общие у всей книги.</p></div>
          {finder.offer || <>{finder.nothing}<EditionForm draft={draft} set={setDraft} edition={item.edition} large onFind={findCover} finding={busy === 'cover'}>{finder.button}</EditionForm><Will items={[['Принять', 'Сохранит правки. Издание останется у книги и уйдёт из проверки'], ['Отклонить', 'Больше никому не предложим. У тех, кто его уже выбрал, оно останется'], UNDO]} /></>}
        </div>
        <div className={cx('foot')}>{finder.offer ? finder.footer : <><Button busy={busy === 'yes'} disabled={busy !== null} onClick={() => decide(true)}>Принять</Button><Button look="white" busy={busy === 'no'} disabled={busy !== null} onClick={() => decide(false)}>Отклонить</Button><span className={cx('grow')} /><Button look="white" onClick={() => open(`books/${book.id}`)}>Открыть книгу</Button></>}</div>
      </section>
      <aside className={cx('pane paper pad')}>
        {others.length > 0 && <div><p className={cx('c t3')} style={{ marginBottom: 8 }}>Уже есть у книги</p>{others.map((edition) => <div key={edition.id} className={cx('edition')}><Cover src={edition.cover} width={40} /><div style={{ minWidth: 0 }}><p className={cx('b nw')}>{edition.name}</p><p className={cx('s t3 nw')} style={{ marginTop: 4 }}>{edition.note}</p></div></div>)}</div>}
        {by && <Sender title="Кто добавил" seen by={by} score={item.score} className={cx(others.length > 0 && 'block')} onWrite={() => setWriting(true)} />}
      </aside>
      {writing && <WriteDrawer ids={[by.id]} onClose={() => setWriting(false)} />}
    </>
  );
}
const Sender = ({ title, seen, by, score, className, onWrite }) => <div className={className}><Seen title={title}>{seen && <Badge tone="info">Уже видно читателям</Badge>}</Seen><Person name={by.name} note={score || by.handle} /><Button look="white mid full" style={{ marginTop: 16 }} onClick={onWrite}>Написать читателю</Button></div>;

/** What the outside sources say of the book; null until they answer. */
function useSources(id) {
  const [found, setFound] = useState(null);
  useEffect(() => {
    if (!id) return undefined;
    let late = false;
    api('GET', `books/${id}/sources`).then(({ sources }) => { if (!late) setFound(sources); }, () => { if (!late) setFound([]); });
    return () => { late = true; };
  }, [id]);
  return found;
}
/** Which card stays and the readers who have both; null until it is known, `{ problem }` when it did not come. */
function useShared(a, b) {
  const [shared, setShared] = useState(null);
  const load = useCallback(() => api('GET', `pairs?${new URLSearchParams({ a, b })}`).then(setShared, () => setShared({ problem: true })), [a, b]);
  useEffect(() => { load(); }, [load]);
  return [shared, load];
}
const READING = { want_to_read: 'Хочу прочитать', reading: 'Читаю', read: 'Прочитано', dropped: 'Брошено' };
const bothText = ({ both, one }) => (one ? `У одного читателя есть обе: останется статус «${READING[one.status]}»${one.rating ? ` и оценка ${one.rating}` : ''}` : both ? `У ${plural(both, 'читателя', 'читателей', 'читателей')} есть обе: их записи объединятся` : null);
const SIDES = [['title', 'Название'], ['author', 'Автор'], ['year', 'Год'], ['series', 'Серия'], ['description', 'Описание']];
const letters = (text) => plural(text.length, 'знак', 'знака', 'знаков');
const Shown = ({ id, value }) => (id === 'description' && value ? <><span style={{ whiteSpace: 'pre-line' }}>{value}</span><p className={cx('s t3')} style={{ marginTop: 8 }}>{letters(value)}</p></> : value || 'Нет');

function Duplicate({ item, onDone }) {
  const a = useBook(item.a), b = useBook(item.b);
  const [shared, again] = useShared(item.a, item.b);
  // The cards on the screen stay as they were opened: a list that comes anew does not drop what was chosen.
  const held = useRef(null);
  if (a && b && shared?.main) held.current ??= shared.main === a.id ? [a, b] : [b, a];
  if (held.current) return <Compare main={held.current[0]} extra={held.current[1]} shared={shared} onDone={onDone} />;
  return <section className={cx('pane')}>{a === null || b === null ? <Empty text="Ничего не нашли" /> : shared?.problem ? <Fail onRetry={again} /> : <Loading />}</section>;
}

const Line = ({ gone, children }) => <div className={cx('outcome')}><span style={{ color: gone ? '#8D2F42' : '#36553E' }}><Icon name={gone ? 'minus' : 'check'} /></span><span>{children}</span></div>;
/** Two cards side by side: `main` stays, `extra` joins it. Each line is taken from one of them. */
function Compare({ main: a, extra: b, shared, onDone }) {
  const { reloadBooks, genreName } = useAdmin();
  const [busy, run] = useSaving(() => { onDone(); return reloadBooks([a.id], { pairs: true }); });
  // Take what is filled in, and of two filled ones the card that stays.
  const [from, setFrom] = useState(() => Object.fromEntries(SIDES.map(([id]) => [id, a[id] || !b[id] ? 'a' : 'b'])));
  const editions = [...a.editions.map((edition) => [edition, 'Из левой карточки', a]), ...b.editions.map((edition) => [edition, 'Из правой карточки', b])];
  const [main, setMain] = useState(() => (editions.find(([edition]) => edition.main) ?? editions[0])?.[0].id);
  const chosen = editions.find(([edition]) => edition.id === main);
  // A card without editions becomes one itself.
  const total = Math.max(1, a.editions.length) + Math.max(1, b.editions.length), people = a.readers + b.readers - shared.both;
  const taken = Object.fromEntries(SIDES.map(([id]) => [id, (from[id] === 'a' ? a : b)[id]])), left = Object.fromEntries(SIDES.map(([id]) => [id, (from[id] === 'a' ? b : a)[id]]));
  const lost = (id) => left[id] && left[id] !== taken[id];
  // The genres are not chosen: those of the card that stays, or of the other when it has none.
  const genres = a.genres.length ? a.genres : b.genres, lostGenres = a.genres.length ? b.genres.filter((genre) => !a.genres.includes(genre)) : [];
  const names = (list) => list.map(genreName).join(', ') || 'Нет', sameGenres = names(a.genres) === names(b.genres);
  const merge = () => run('join', 'POST', 'pairs/join', { body: { a: a.id, b: b.id, from, main }, done: 'Объединили' });
  const apart = () => run('apart', 'POST', 'pairs/apart', { body: { a: a.id, b: b.id }, done: 'Больше не предложим' });
  const head = (book, badge) => <div className={cx('versusHead')}><Cover src={book.cover} width={56} /><div style={{ minWidth: 0 }}>{badge}<p className={cx('b')} style={{ marginTop: 8 }}>{book.title}</p><p className={cx('s t3')} style={{ marginTop: 4 }}>{plural(book.readers, 'читатель', 'читателя', 'читателей')} · {plural(book.reviews ?? 0, 'отзыв', 'отзыва', 'отзывов')}</p></div></div>;
  const same = (value) => <div className={cx('versusSame')}><span>{value}</span><span className={cx('s t3')}>Совпадает</span></div>;
  const option = (id, label, key, book) => <button type="button" role="radio" aria-checked={from[id] === key} aria-label={`${label}: ${book[id] || 'Нет'}`} className={cx('versusOption', from[id] === key && 'on')} onClick={() => setFrom({ ...from, [id]: key })}><span className={cx('radio', from[id] === key && 'on')} /><span style={{ minWidth: 0 }}><Shown id={id} value={book[id]} /></span></button>;
  return (
    <section className={cx('pane')} style={{ overflow: 'hidden' }}>
      <div className={cx('work')}>
        <div><h2 className={cx('h')}>Это одна книга?</h2><p className={cx('t2')} style={{ marginTop: 4 }}>Если да, правая карточка вольётся в левую. В каждой строке отметьте, что показывать читателям.</p><p className={cx('t2')} style={{ marginTop: 4 }}>Если нет, обе карточки останутся как есть и пару больше не предложим.</p></div>
        <div className={cx('card roomy')}>
          <div className={cx('versus')}>
            <span />{head(a, <Badge tone="good">Останется эта</Badge>)}{head(b, <Badge tone="warn">Вольётся в левую</Badge>)}
            {SIDES.map(([id, label]) => (
              <Fragment key={id}>
                {id === 'description' && <><span className={cx('versusKey s t3')}>Жанры</span>{sameGenres ? same(names(a.genres)) : <><div className={cx('versusOption', a.genres.length > 0 && 'on')}><span /><div>{names(a.genres)}{a.genres.length > 0 && <p className={cx('s t3')} style={{ marginTop: 4 }}>Останутся эти. Из правой взяли бы, если бы слева их не было</p>}</div></div><div className={cx('versusOption', !a.genres.length && 'on')}><span /><div>{names(b.genres)}</div></div></>}</>}
                <span className={cx('versusKey s t3')}>{label}</span>
                {String(a[id] || '') === String(b[id] || '') ? same(<Shown id={id} value={a[id]} />) : <div role="radiogroup" aria-label={label} style={{ display: 'contents' }}>{option(id, label, 'a', a)}{option(id, label, 'b', b)}</div>}
              </Fragment>
            ))}
          </div>
        </div>
        {editions.length > 0 && (
          <div className={cx('card roomy')} role="radiogroup" aria-label="Основное издание">
            <p className={cx('b')}>Издания, останутся все</p><p className={cx('s t3')} style={{ margin: '4px 0 12px' }}>Отметьте основное: его обложку увидят те, кто не выбрал издание</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 12 }}>
              {editions.map(([edition, where]) => <button key={edition.id} type="button" role="radio" aria-checked={edition.id === main} className={cx('choice withCover', edition.id === main && 'on')} onClick={() => setMain(edition.id)}><span className={cx('radio')} /><Cover src={edition.cover} width={40} /><span style={{ minWidth: 0 }}><p className={cx('b nw')}>{edition.name}</p><p className={cx('s t3 nw')} style={{ marginTop: 4 }}>{edition.note}</p><p className={cx('s t3 nw')} style={{ marginTop: 4 }}>{where}</p></span></button>)}
            </div>
          </div>
        )}
        <div className={cx('card will')} style={{ padding: 20 }}>
          <p className={cx('b')}>Что получится</p>
          <div className={cx('line')} style={{ gap: 16, alignItems: 'flex-start', margin: '12px 0 16px' }}>
            <Cover src={chosen?.[0].cover || chosen?.[2].cover || a.cover || b.cover} width={72} />
            <div style={{ minWidth: 0 }}><p className={cx('b')}>{taken.title}</p><p className={cx('t2')} style={{ marginTop: 2 }}>{taken.author}</p><p className={cx('s t3')} style={{ marginTop: 4 }}>{[taken.year, taken.series, names(genres) !== 'Нет' && names(genres), plural(total, 'издание', 'издания', 'изданий'), plural(people, 'читатель', 'читателя', 'читателей')].filter(Boolean).join(' · ')}</p>{taken.description && <p className={cx('t2 two')} style={{ marginTop: 8 }}>{taken.description}</p>}</div>
          </div>
          <div className={cx('outcomes')}>
            <div>
              <p className={cx('c t3')} style={{ marginBottom: 4 }}>Сохранится</p>
              <Line>{total === 2 ? 'Оба издания' : `Все ${plural(total, 'издание', 'издания', 'изданий')}`}</Line>
              {people > 0 && <Line>Оценки, отзывы, цитаты и полки {people > 1 && 'всех '}{plural(people, 'читателя', 'читателей', 'читателей')}</Line>}
              {bothText(shared) && <Line>{bothText(shared)}</Line>}
              <Line>Старые ссылки: откроют общую карточку</Line>
            </div>
            <div>
              <p className={cx('c t3')} style={{ marginBottom: 4 }}>Пропадёт из каталога</p>
              <Line gone>Вторая карточка в поиске</Line>
              {lost('title') && <Line gone>Название «{left.title}»</Line>}{lost('author') && <Line gone>Автор «{left.author}» у этой книги</Line>}{lost('year') && <Line gone>Год {left.year}</Line>}{lost('series') && <Line gone>Серия «{left.series}»</Line>}
              {lostGenres.length > 0 && <Line gone>{lostGenres.length > 1 ? 'Жанры' : 'Жанр'} {lostGenres.map((genre) => `«${genreName(genre)}»`).join(', ')}</Line>}
              {lost('description') && <Line gone>Описание на {letters(left.description)}</Line>}
            </div>
          </div>
        </div>
      </div>
      <div className={cx('foot')}><Button busy={busy === 'join'} disabled={busy !== null} onClick={merge}>Объединить</Button><Button look="white" busy={busy === 'apart'} disabled={busy !== null} onClick={apart}>Это разные книги</Button><span className={cx('grow')} /><span className={cx('s t3')}>Отменить можно в «Журнале» 30 дней, пока команда не правила карточку</span></div>
    </section>
  );
}

const TYPE = { fixes: 'fix', editions: 'edition', descriptions: 'description' };
const PAIR = /^([\da-f-]{36})_([\da-f-]{36})$/;
/** Two books put side by side by hand stand in the address and first in the list; a pair that is there already is that one. */
function withPair(duplicates, id) {
  const [, a, b] = PAIR.exec(id || '') || [];
  if (!a || a === b) return [duplicates, id];
  const known = duplicates.find((item) => [item.a, item.b].includes(a) && [item.a, item.b].includes(b));
  return known ? [duplicates, known.id] : [[{ id, a, b }, ...duplicates], id];
}
export default function CheckBooks({ path: [, tab = 'new', asked], open }) {
  const { added: fresh, proposals, duplicates, pairs, failed, reload, justLoaded, book, reader } = useAdmin();
  /** Decided here: gone from the list at once, before it comes anew. */
  const [gone, setGone] = useState([]);
  useEffect(() => { if (tab === 'duplicates' && !justLoaded()) reload(['duplicates'], true); }, [tab, justLoaded, reload]);
  const added = fresh.map(book);
  const of = (type) => proposals.filter((item) => item.type === type);
  const [all, id] = tab === 'duplicates' ? withPair(duplicates || [], asked) : [tab === 'new' ? added : of(TYPE[tab]), asked];
  const items = all.filter((item) => !gone.includes(item.id));
  const at = id ? items.findIndex((item) => item.id === id) : 0;
  const current = items[at];
  const go = (next) => open(`check/${tab}${next ? `/${next}` : ''}`);
  const next = () => { const rest = items.filter((item) => item !== current); go(rest.length ? rest[at % rest.length].id : ''); };
  const done = () => { setGone((now) => [...now, current.id]); next(); };
  const lost = tab === 'duplicates' && !current && !duplicates && (failed.includes('duplicates') ? <Fail onRetry={() => reload(['duplicates'])} /> : <Loading />);
  return (
    <>
      <Top title="Проверка книг"><Chips bare value={tab} onChange={(value) => open(`check/${value}`)} items={[['new', 'Новые книги', added.length], ['fixes', 'Исправления', of('fix').length], ['editions', 'Издания', of('edition').length], ['descriptions', 'Описания', of('description').length], ['duplicates', 'Возможные дубли', duplicates ? pairs : undefined]]} /></Top>
      {lost || (!items.length ? <Empty text={id ? 'Ничего не нашли' : undefined} /> : (
        <div className={cx('body')} style={{ gridTemplateColumns: !current || tab === 'duplicates' ? 'var(--books) minmax(0, 1fr)' : tab === 'new' ? 'var(--books) minmax(0, 1fr) var(--twin)' : 'var(--books) minmax(0, 1fr) var(--facts)' }}>
          <section className={cx('pane paper')}>
            {items.map((item) => {
              const props = { on: item === current, onClick: () => go(item.id) };
              if (tab === 'new') return <Row key={item.id} {...props} cover={item.cover} title={item.title} text={item.author} note={`${reader(item.addedBy)?.name ?? 'Читатель'} · ${item.addedAt}`} badge={item.similar && book(item.similar) ? <Badge tone="warn">Есть похожая</Badge> : !item.cover && <Badge>Нет обложки</Badge>} />;
              const one = book(item.a ?? item.book), other = book(item.b);
              if (tab === 'duplicates') return <Row key={item.id} {...props} cover={one?.cover} title={one?.title} text={one && other && (one.author === other.author ? `${one.author} ×2` : `${one.author} / ${other.author}`)} note={item.why ?? ([one, other].some((card) => card?.status === 'unverified') ? 'Новая книга от читателя' : 'Выбрали вручную')} />;
              return <Row key={item.id} {...props} cover={one.cover} title={one.title} text={one.author} note={`${tab === 'fixes' ? didBy(reader(item.by), 'Написала', 'Написал') : didBy(reader(item.by), 'Добавила', 'Добавил')} · ${item.at}`} badge={<Badge>{item.about}</Badge>} />;
            })}
          </section>
          {!current ? <section className={cx('pane')}><Empty text="Ничего не нашли" /></section>
            : tab === 'new' ? <NewBook key={current.id} book={current} onCompare={(pairId) => open(`check/duplicates/${pairId}`)} onNext={next} onDone={done} />
              : tab === 'duplicates' ? <Duplicate key={current.id} item={current} onDone={done} /> : tab === 'editions' ? <NewEdition key={current.id} item={current} open={open} onDone={done} /> : <Proposal key={current.id} item={current} open={open} onDone={done} />}
        </div>
      ))}
    </>
  );
}
