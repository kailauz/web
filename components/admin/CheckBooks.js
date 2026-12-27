import { useEffect, useState } from 'react';
import { api } from '../../lib/admin/api';
import { plural } from '../../lib/admin/labels';
import { sourceOf } from '../../lib/admin/shape';
import { useAdmin, useBook, useSaving } from '../../lib/admin/store';
import { DeleteBooks } from './BookEditor';
import { BookForm, CoverField, bookError, changesOf, editable } from './BookForm';
import { useFinder } from './FindBook';
import { EditionForm, editionDraft } from './Editions';
import { Top } from './Shell';
import { Badge, Button, Chips, Cover, Empty, Loading, Pairs, Person, Switch, cx } from './ui';
import { WriteDrawer } from './ReaderActions';

const Row = ({ on, cover, title, text, note, badge, onClick }) => (
  <button type="button" className={cx('row withCover', on && 'on')} onClick={onClick}>
    <Cover src={cover} width={40} />
    <span style={{ minWidth: 0 }}><p className={cx('b nw')}>{title}</p><p className={cx('s t2 nw')} style={{ marginTop: 2 }}>{text}</p><p className={cx('s t3 nw')} style={{ marginTop: 4 }}>{note}</p>{badge && <span style={{ display: 'block', marginTop: 8 }}>{badge}</span>}</span>
  </button>
);

function NewBook({ book, onCompare, onNext }) {
  const { book: find, reader, pair, reloadBooks, say } = useAdmin();
  const [busy, run] = useSaving(() => reloadBooks([book.id]));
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
    if (confirm) onNext();
    else setDraft((current) => ({ ...current, picture: undefined, link: undefined, publisher: undefined }));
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
        {finder.offer ? <div className={cx('work')}><div className={cx('line')} style={{ gap: 16 }}><Cover src={draft.cover} width={72} /><div style={{ minWidth: 0 }}><h2 className={cx('h')}>{draft.title}</h2><p className={cx('t2')} style={{ marginTop: 4 }}>{draft.author}</p></div></div>{finder.offer}</div> : <div className={cx('work')}>{finder.nothing}<div className={cx('bookPane')}><CoverField draft={draft} set={setDraft} width="var(--cover)" labels={['Заменить обложку', 'Найти обложку']} finding={busy === 'cover'} onFind={() => run('cover', 'POST', 'books/covers', { body: { ids: [book.id] }, done: 'Поставили в очередь поиска' })}>{finder.button}</CoverField><BookForm draft={draft} set={setDraft} full /></div></div>}
        <div className={cx('foot')}>{finder.offer ? finder.footer : <><Button busy={busy === 'confirm'} disabled={busy !== null} onClick={() => save(true)}>Подтвердить</Button><Button look="white" busy={busy === 'save'} disabled={busy !== null} onClick={() => save(false)}>Сохранить</Button><span className={cx('grow')} /><Button look="white redText" disabled={busy !== null} onClick={() => setDrawer('delete')}>Удалить</Button></>}</div>
      </section>
      <aside className={cx('pane paper pad')}>
        {twin && (
          <>
            <h2 className={cx('h')}>Уже есть в каталоге</h2>
            <div className={cx('card')} style={{ display: 'grid', gridTemplateColumns: '56px minmax(0, 1fr)', gap: 12 }}><Cover src={twin.cover} width={56} /><div style={{ minWidth: 0 }}><p className={cx('b nw')}>{twin.title}</p><p className={cx('s t2')} style={{ marginTop: 2 }}>{twin.author}</p><p className={cx('s t3')} style={{ marginTop: 4 }}>{twin.year} · {plural(twin.readers, 'читатель', 'читателя', 'читателей')}</p></div><Button look="tint mid" style={{ gridColumn: '1 / 3' }} onClick={() => onCompare(pair(twin, book, 'Новая книга от читателя'))}>Сравнить и объединить</Button></div>
          </>
        )}
        {by && <div className={cx(twin && 'block')}><p className={cx('c t3')} style={{ marginBottom: 8 }}>Кто добавил</p><Person name={by.name} note={by.added || by.handle} /><Button look="white mid full" style={{ marginTop: 16 }} onClick={() => setDrawer('write')}>Написать читателю</Button></div>}
        <div className={cx('block')}><p className={cx('c t3')} style={{ marginBottom: 6 }}>Сейчас у читателей</p><Pairs items={[['В библиотеках', book.readers], ['Прочтений', book.reads ?? 0], ['Отзывов', book.reviews ?? 0]]} /></div>
        <p className={cx('line keys s t3')} style={{ marginTop: 'auto' }}>{[['Y', 'подтвердить'], ['D', 'удалить'], ['↓', 'дальше']].map(([key, what]) => <span key={key} className={cx('line')}><span className={cx('key')}>{key}</span>{what}</span>)}</p>
      </aside>
      {drawer === 'delete' && <DeleteBooks ids={[book.id]} onClose={() => setDrawer(null)} onDone={onNext} />}
      {drawer === 'write' && <WriteDrawer ids={[by.id]} onClose={() => setDrawer(null)} />}
    </>
  );
}

function Proposal({ item, open }) {
  const { book: find, reader, reloadBooks } = useAdmin();
  const book = find(item.book);
  const [busy, run] = useSaving(() => reloadBooks([book.id]));
  const elsewhere = useSources(item.kind === 'data' && book.id);
  const by = reader(item.by);
  const [taken, setTaken] = useState(() => new Set(item.fields.map((field) => field[0])));
  const [writing, setWriting] = useState(false);
  const toggle = (id) => setTaken((current) => { const next = new Set(current); if (!next.delete(id)) next.add(id); return next; });
  const decide = (accept) => run(accept ? 'yes' : 'no', 'POST', `proposals/${item.id}`, { body: { accept }, done: accept ? 'Приняли' : 'Отклонили' });
  return (
    <>
      <section className={cx('pane')} style={{ overflow: 'hidden' }}>
        <div className={cx('work')}>
          <div className={cx('line')} style={{ gap: 16 }}><Cover src={book.cover} width={72} /><div><h2 className={cx('h')}>{book.title}</h2><p className={cx('t2')} style={{ marginTop: 4 }}>{book.author} · {plural(book.readers, 'читатель', 'читателя', 'читателей')}</p></div></div>
          {item.fields.length > 0 && <div className={cx('card')} style={{ padding: '4px 20px 8px' }}>
            <div className={cx('compare head c t3')}><span /><span>Сейчас</span><span>Предлагает {by?.name ?? 'читатель'}</span><span>Взять</span></div>
            {item.fields.map(([id, label, now, next]) => <div key={id} className={cx('compare')}><span className={cx('s t3')}>{label}</span><span className={cx(taken.has(id) && now ? 'was' : 't3')}>{now || 'Не указано'}</span><span className={cx('b')}>{next}</span><Switch on={taken.has(id)} onChange={() => toggle(id)} label={`Взять: ${label}`} /></div>)}
          </div>}
          {item.comment && <div className={cx('bubble')} style={{ maxWidth: 'none' }}><p className={cx('c accent')} style={{ marginBottom: 4 }}>{by?.name ?? 'Читатель'}</p><p>{item.comment}</p></div>}
          {item.subject && <div className={cx('card')}><p className={cx('c t3')}>{item.subject[0]}</p><p style={{ marginTop: 8, whiteSpace: 'pre-line' }}>{item.subject[1]}</p></div>}
          {item.kind === 'data' && (elsewhere === null ? <Loading /> : elsewhere.length > 0 && <div className={cx('card')}><p className={cx('b')}>Что в других источниках</p><p className={cx('t2')} style={{ marginTop: 4 }}>{elsewhere.map(sourceOf).join(' · ')}</p></div>)}
        </div>
        <div className={cx('foot')}><Button busy={busy === 'yes'} disabled={busy !== null || (item.fields.length > 0 && !taken.size)} onClick={() => decide(true)}>Принять</Button><Button look="white" busy={busy === 'no'} disabled={busy !== null} onClick={() => decide(false)}>Отклонить</Button><span className={cx('grow')} /><Button look="white" onClick={() => open(`books/${book.id}`)}>Открыть книгу</Button></div>
      </section>
      <aside className={cx('pane paper pad')}>
        {by && <Sender by={by} score={item.score} onWrite={() => setWriting(true)} />}
      </aside>
      {writing && <WriteDrawer ids={[by.id]} onClose={() => setWriting(false)} />}
    </>
  );
}

/** An edition from a reader: corrected in place and taken, or declined. */
function NewEdition({ item, open }) {
  const { book: find, reader, reloadBooks, say } = useAdmin();
  const book = find(item.book);
  const [busy, run] = useSaving(() => reloadBooks([book.id]));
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
          {finder.offer || <>{finder.nothing}<EditionForm draft={draft} set={setDraft} edition={item.edition} large onFind={findCover} finding={busy === 'cover'}>{finder.button}</EditionForm></>}
        </div>
        <div className={cx('foot')}>{finder.offer ? finder.footer : <><Button busy={busy === 'yes'} disabled={busy !== null} onClick={() => decide(true)}>Принять</Button><Button look="white" busy={busy === 'no'} disabled={busy !== null} onClick={() => decide(false)}>Отклонить</Button><span className={cx('grow')} /><Button look="white" onClick={() => open(`books/${book.id}`)}>Открыть книгу</Button></>}</div>
      </section>
      <aside className={cx('pane paper pad')}>
        {others.length > 0 && <div><p className={cx('c t3')} style={{ marginBottom: 8 }}>Уже есть у книги</p>{others.map((edition) => <div key={edition.id} className={cx('edition')}><Cover src={edition.cover} width={40} /><div style={{ minWidth: 0 }}><p className={cx('b nw')}>{edition.name}</p><p className={cx('s t3 nw')} style={{ marginTop: 4 }}>{edition.note}</p></div></div>)}</div>}
        {by && <Sender by={by} score={item.score} className={cx(others.length > 0 && 'block')} onWrite={() => setWriting(true)} />}
      </aside>
      {writing && <WriteDrawer ids={[by.id]} onClose={() => setWriting(false)} />}
    </>
  );
}
const Sender = ({ by, score, className, onWrite }) => <div className={className}><p className={cx('c t3')} style={{ marginBottom: 8 }}>Кто предложил</p><Person name={by.name} note={score || by.handle} /><Button look="white mid full" style={{ marginTop: 16 }} onClick={onWrite}>Написать читателю</Button></div>;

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
/** The readers who have both cards; null until it is known. */
function useShared(a, b) {
  const { say } = useAdmin();
  const [shared, setShared] = useState(null);
  useEffect(() => {
    let late = false;
    api('GET', `pairs?${new URLSearchParams({ a, b })}`).then((answer) => { if (!late) setShared(answer); }, (error) => { if (!late) say(error.message); });
    return () => { late = true; };
  }, [a, b, say]);
  return shared;
}
const READING = { want_to_read: 'Хочу прочитать', reading: 'Читаю', read: 'Прочитано', dropped: 'Брошено' };
const bothText = ({ both, one }) => (one ? ` У одного читателя есть обе: останется статус «${READING[one.status]}»${one.rating ? ` и оценка ${one.rating}` : ''}.` : both ? ` У ${plural(both, 'читателя', 'читателей', 'читателей')} есть обе: их записи объединятся.` : '');
const SIDES = [['title', 'Название'], ['author', 'Автор'], ['year', 'Год'], ['description', 'Описание'], ['series', 'Серия']];
const shown = (id, value) => (id === 'description' ? (value ? `Есть, ${plural(value.length, 'знак', 'знака', 'знаков')}` : 'Нет') : value || 'Нет');
function Duplicate({ item }) {
  const a = useBook(item.a);
  const b = useBook(item.b);
  if (a === undefined || b === undefined) return <section className={cx('pane')}><Loading /></section>;
  return a && b ? <Compare item={item} a={a} b={b} /> : <section className={cx('pane')}><Empty text="Ничего не нашли" /></section>;
}
function Compare({ item, a, b }) {
  const { reloadBooks } = useAdmin();
  const [busy, run] = useSaving(() => reloadBooks([a.id]));
  const shared = useShared(a.id, b.id);
  // Take what is filled in, and of two filled ones the card more readers have.
  const [from, setFrom] = useState(() => Object.fromEntries(SIDES.map(([id]) => [id, a[id] || !b[id] ? 'a' : 'b'])));
  const editions = [...a.editions, ...b.editions];
  const [main, setMain] = useState(() => (editions.find((item) => item.main) ?? editions[0])?.id);
  // A card without editions becomes one itself.
  const total = Math.max(1, a.editions.length) + Math.max(1, b.editions.length);
  const merge = () => run('join', 'POST', 'pairs/join', { body: { a: a.id, b: b.id, from, main }, done: 'Объединили' });
  const apart = () => run('apart', 'POST', 'pairs/apart', { body: { a: a.id, b: b.id }, done: 'Больше не предложим' });
  const side = (key, book) => (
    <div className={cx('card roomy')} role="group" aria-label={book.title}>
      <div className={cx('line')} style={{ gap: 16, marginBottom: 12 }}><Cover src={book.cover} width={56} /><div style={{ minWidth: 0 }}><p className={cx('b')}>{book.title}</p><p className={cx('s t3')} style={{ marginTop: 4 }}>{plural(book.readers, 'читатель', 'читателя', 'читателей')} · {plural(book.reviews ?? 0, 'отзыв', 'отзыва', 'отзывов')}</p></div></div>
      {SIDES.map(([id, label]) => <button key={id} type="button" role="radio" aria-checked={from[id] === key} className={cx('pick')} onClick={() => setFrom({ ...from, [id]: key })}><span className={cx('radio', from[id] === key && 'on')} /><span className={cx('s t3')}>{label}</span><span className={cx('nw')}>{shown(id, book[id])}</span></button>)}
    </div>
  );
  return (
    <section className={cx('pane')} style={{ overflow: 'hidden' }}>
      <div className={cx('work')}>
        <div><h2 className={cx('h')}>Это одна книга?</h2><p className={cx('t2')} style={{ marginTop: 4 }}>Отметьте, что взять для общей карточки. Издания обеих книг сохранятся.</p></div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>{side('a', a)}{side('b', b)}</div>
        {editions.length > 0 && (
          <div className={cx('card roomy')} role="radiogroup" aria-label="Основное издание">
            <p className={cx('b')}>Издания, останутся все</p><p className={cx('s t3')} style={{ margin: '4px 0 12px' }}>Отметьте основное: его обложку увидят те, кто не выбрал издание</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              {editions.map((item) => <button key={item.id} type="button" role="radio" aria-checked={item.id === main} className={cx('choice withCover', item.id === main && 'on')} onClick={() => setMain(item.id)}><span className={cx('radio')} /><Cover src={item.cover} width={40} /><span style={{ minWidth: 0 }}><p className={cx('b nw')}>{item.name}</p><p className={cx('s t3 nw')} style={{ marginTop: 4 }}>{item.note}</p></span></button>)}
            </div>
          </div>
        )}
        <div className={cx('card')} style={{ background: '#F6F1FA', borderColor: '#E1D3EB' }}><p className={cx('b')}>Что получится</p><div className={cx('t2')} style={{ marginTop: 4 }}>{shared ? `Одна карточка, ${plural(total, 'издание', 'издания', 'изданий')}, ${plural(a.readers + b.readers - shared.both, 'читатель', 'читателя', 'читателей')}.${bothText(shared)}` : <Loading />}</div></div>
      </div>
      <div className={cx('foot')}><Button busy={busy === 'join'} disabled={busy !== null} onClick={merge}>Объединить</Button><Button look="white" busy={busy === 'apart'} disabled={busy !== null} onClick={apart}>Это разные книги</Button><span className={cx('grow')} /><span className={cx('s t3')}>Объединение можно отменить в «Журнале» 30 дней</span></div>
    </section>
  );
}

const TYPE = { fixes: 'fix', editions: 'edition', descriptions: 'description' };
export default function CheckBooks({ path: [, tab = 'new', id], open }) {
  const { added: fresh, proposals, duplicates, book, reader } = useAdmin();
  const added = fresh.map(book);
  const of = (type) => proposals.filter((item) => item.type === type);
  const items = tab === 'new' ? added : tab === 'duplicates' ? duplicates : of(TYPE[tab]);
  const at = Math.max(0, items.findIndex((item) => item.id === id));
  const current = items[at];
  const go = (next) => open(`check/${tab}${next ? `/${next}` : ''}`);
  const next = () => { const rest = items.filter((item) => item !== current); go(rest.length ? rest[at % rest.length].id : ''); };
  return (
    <>
      <Top title="Проверка книг"><Chips bare value={tab} onChange={(value) => open(`check/${value}`)} items={[['new', 'Новые книги', added.length], ['fixes', 'Исправления', of('fix').length], ['editions', 'Издания', of('edition').length], ['descriptions', 'Описания', of('description').length], ['duplicates', 'Возможные дубли', duplicates.length]]} /></Top>
      {!current ? <Empty /> : (
        <div className={cx('body')} style={{ gridTemplateColumns: tab === 'duplicates' ? 'var(--books) minmax(0, 1fr)' : tab === 'new' ? 'var(--books) minmax(0, 1fr) var(--twin)' : 'var(--books) minmax(0, 1fr) var(--facts)' }}>
          <section className={cx('pane paper')}>
            {items.map((item) => {
              const props = { on: item === current, onClick: () => go(item.id) };
              if (tab === 'new') return <Row key={item.id} {...props} cover={item.cover} title={item.title} text={item.author} note={`${reader(item.addedBy)?.name ?? 'Читатель'} · ${item.addedAt}`} badge={item.similar && book(item.similar) ? <Badge tone="warn">Есть похожая</Badge> : !item.cover && <Badge>Нет обложки</Badge>} />;
              if (tab === 'duplicates') return <Row key={item.id} {...props} cover={book(item.a).cover} title={book(item.a).title} text={book(item.a).author === book(item.b).author ? `${book(item.a).author} ×2` : `${book(item.a).author} / ${book(item.b).author}`} note={item.why} />;
              return <Row key={item.id} {...props} cover={book(item.book).cover} title={book(item.book).title} text={book(item.book).author} note={`${reader(item.by)?.name ?? 'Читатель'} · ${item.at}`} badge={<Badge>{item.about}</Badge>} />;
            })}
          </section>
          {tab === 'new' ? <NewBook key={current.id} book={current} onCompare={(pairId) => open(`check/duplicates/${pairId}`)} onNext={next} /> : tab === 'duplicates' ? <Duplicate key={current.id} item={current} /> : tab === 'editions' ? <NewEdition key={current.id} item={current} open={open} /> : <Proposal key={current.id} item={current} open={open} />}
        </div>
      )}
    </>
  );
}
