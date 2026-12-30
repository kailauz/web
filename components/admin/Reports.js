import { useRef, useState } from 'react';
import { dayFull, listed, plural, when } from '../../lib/admin/labels';
import { low, reportTitle } from '../../lib/admin/shape';
import { useAdmin, useSaving } from '../../lib/admin/store';
import Club from './Club';
import { RestrictDrawer, WriteDrawer, useRestrict } from './ReaderActions';
import { Top } from './Shell';
import { Avatar, Badge, Button, Chips, Choice, Cover, Empty, Pairs, Will, cx } from './ui';

const KEEP = 'Правила не нарушены. Автору не сообщим';
const AUTHOR = 'Его будет видеть только автор. Автор получит уведомление';
/** What can be done with each kind: the decision, its words and the mark in the list once it is taken. */
const DECISIONS = {
  review: [['spoiler', 'Закрыть спойлером', 'Отметьте место в тексте отзыва. Читатели откроют его по нажатию. Автору не сообщим', 'Отзыв закрыт спойлером'], ['hide', 'Скрыть отзыв', AUTHOR, 'Отзыв скрыт'], ['keep', 'Оставить как есть', KEEP, 'Отзыв оставлен']],
  comment: [['hide', 'Скрыть комментарий', AUTHOR, 'Комментарий скрыт'], ['keep', 'Оставить как есть', KEEP, 'Комментарий оставлен']],
  shelf: [['hide', 'Скрыть полку', 'Её будет видеть только автор. Автор получит уведомление', 'Полка скрыта'], ['keep', 'Оставить как есть', KEEP, 'Полка оставлена']],
  profile: [['hide', 'Скрыть профиль', 'Его не увидят другие читатели', 'Профиль скрыт'], ['keep', 'Оставить как есть', KEEP, 'Профиль оставлен']],
  club: [['hide', 'Закрыть клуб', 'Создатель не сможет его вернуть, книги и отзывы у людей останутся', 'Клуб закрыт'], ['unlist', 'Убрать из поиска', 'Участники останутся, новые войдут только по приглашению', 'Клуб убран из поиска'], ['keep', 'Оставить как есть', KEEP, 'Клуб оставлен']],
  club_message: [['hide', 'Скрыть сообщение', 'В чате будет «Сообщение удалено», ответы останутся', 'Сообщение скрыто'], ['keep', 'Оставить как есть', KEEP, 'Сообщение оставлено']],
};
const WHO = { club: 'Создатель', profile: 'Читатель' };
const likes = (count) => plural(count, 'лайк', 'лайка', 'лайков');
const comments = (count) => plural(count, 'комментарий', 'комментария', 'комментариев');
/** The cover, or the face when a reader was reported. */
export function ReportIcon({ report, width }) {
  const { book } = useAdmin();
  if (report.type === 'profile') return <span style={{ width, display: 'flex', justifyContent: 'center' }}><Avatar name={report.name} /></span>;
  return <Cover src={book(report.book)?.cover} width={width} />;
}
/** The card of what was reported: its name, the line under it, the words and the line below them. */
function subjectOf({ type, about, name }, book, handle) {
  if (type === 'review') return [book?.title, `${book?.author} · отзыв от ${about.published_at ? dayFull(about.published_at) : '–'}`, `${likes(about.likes)} · ${comments(about.comments)}`];
  if (type === 'comment') return [about.shelf ? `Полка «${about.shelf}»` : `Отзыв на «${book?.title}»`, [about.to && `Автор ${about.to}`, `комментарий ${low(when(about.at))}`].filter(Boolean).join(' · '), `${likes(about.likes)} · ${plural(about.answers, 'ответ', 'ответа', 'ответов')}`];
  if (type === 'shelf') return [`Полка «${about.name}»`, plural(about.books, 'книга', 'книги', 'книг'), `${likes(about.likes)} · ${comments(about.comments)}`];
  if (type === 'profile') return [name, handle];
  if (type === 'club') return [about.name, `${about.open ? 'Открытый клуб' : 'Закрытый клуб'} · ${plural(about.people, 'участник', 'участника', 'участников')}`, about.reading_since && `Читают «${book?.title}» · с ${dayFull(about.reading_since)}`];
  return [`Клуб «${about.club}»`, `${about.part || (about.percent ? `До ${about.percent}%` : 'Общий чат')} · ${low(when(about.at))}`, 'Остальной чат команде не виден'];
}
/** What the author has of the kind that was reported. */
const countOf = ({ type, about }, author) => ({ comment: ['Комментариев', about.count], shelf: ['Полок', author?.shelves ?? 0], club: ['Клубов', about.count], club_message: ['Клубов', about.count] })[type] || ['Отзывов', author?.reviews ?? 0];

/** Places in order, those that touch are one. */
function joined(places) {
  const next = [];
  for (const { start, end } of [...places].sort((a, b) => a.start - b.start)) {
    const last = next.at(-1);
    if (last && start <= last.end) last.end = Math.max(last.end, end);
    else next.push({ start, end });
  }
  return next;
}
/** The review with the places under a spoiler. What is selected in it joins them; a click on a chosen place lets it go. */
function Marked({ text, closed, places, onChange }) {
  const box = useRef(null);
  const all = [...closed.map((place) => ({ ...place, own: true })), ...(onChange ? places : [])];
  const edges = [...new Set([0, text.length, ...all.flatMap(({ start, end }) => [start, end])])].sort((a, b) => a - b);
  const select = () => {
    const selection = window.getSelection();
    if (!onChange || !selection.rangeCount || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    if (!box.current.contains(range.startContainer) || !box.current.contains(range.endContainer)) return;
    const before = document.createRange();
    before.setStart(box.current, 0);
    before.setEnd(range.startContainer, range.startOffset);
    const picked = range.toString();
    const start = before.toString().length + picked.length - picked.trimStart().length;
    const end = start + picked.trim().length;
    selection.removeAllRanges();
    if (end > start) onChange(joined([...places, { start, end }]));
  };
  return (
    <p ref={box} onMouseUp={select} style={{ marginTop: 16, whiteSpace: 'pre-line' }}>
      {edges.slice(1).map((end, index) => {
        const start = edges[index];
        const inside = all.filter((place) => place.start <= start && place.end >= end);
        const mine = inside.find((place) => !place.own);
        const drop = () => { if (window.getSelection().isCollapsed) onChange(places.filter((place) => place.start !== mine.start)); };
        return <span key={start} className={cx(inside.length > 0 && 'spoiler', mine && 'chosen')} onClick={mine && drop}>{text.slice(start, end)}</span>;
      })}
    </p>
  );
}

function Report({ report, onNext, onDone, onClub }) {
  const { book, reader, reloadBooks, say } = useAdmin();
  const [busy, run] = useSaving(() => { onDone(); return reloadBooks(); });
  const [places, setPlaces] = useState([]);
  const [saving, restrict] = useRestrict();
  const { type, by } = report;
  const decisions = DECISIONS[type];
  const [decision, setDecision] = useState(report.decision || null);
  const [drawer, setDrawer] = useState(null);
  const about = book(report.book);
  const author = reader(report.author);
  const [title, under, below] = subjectOf(report, about, author?.handle);
  const review = type === 'review';
  const words = type === 'club_message' ? ['участник', 'участника', 'участников'] : ['читатель', 'читателя', 'читателей'];
  const apply = () => (decision === 'spoiler' && !places.length ? say('Выделите место в отзыве')
    : run('apply', 'POST', `reports/${type}/${report.id}`, { body: { decision, ...(review && { text: report.text }), ...(decision === 'spoiler' && { places }) }, done: 'Применили' }));
  return (
    <>
      <section className={cx('pane')} style={{ overflow: 'hidden' }}>
        <div className={cx('work')}>
          <div className={cx('card')} style={{ background: '#FBF3DF', borderColor: '#EADBB6' }}><p className={cx('b')}>{report.reason}</p><p className={cx('t2')} style={{ marginTop: 4 }}>{by.length > 1 ? 'Пожаловались' : 'Пожаловался'} {plural(by.length, ...words)}: {listed(by)}. {WHO[type] || 'Автор'} не увидит, кто.</p></div>
          <div className={cx('card roomy')}>
            <div className={cx('line')} style={{ gap: 16 }}><ReportIcon report={report} width={56} /><div style={{ minWidth: 0 }}><p className={cx('b')}>{title}</p>{under && <p className={cx('s t3')} style={{ marginTop: 4 }}>{under}</p>}</div></div>
            {report.text && <Marked text={report.text} closed={review ? report.about.spoilers : []} places={places} onChange={decision === 'spoiler' ? setPlaces : null} />}
            {below && <p className={cx('s t3')} style={{ marginTop: 12 }}>{below}</p>}
            {decision === 'spoiler' && places.length > 0 && <p className={cx('s t2')} style={{ marginTop: 12 }}>Розовое закроем спойлером. Нажатие на него снимет отметку</p>}
          </div>
          <p className={cx('c t3')}>Что сделать</p>
          <div role="radiogroup" aria-label="Что сделать" style={{ display: 'grid', gap: 16 }}>{decisions.map(([id, name, text]) => <Choice key={id} on={decision === id} title={name} text={text} onChoose={() => setDecision(id)} />)}</div>
          <Will title="При любом решении" items={[[listed(by), by.length > 1 ? 'Узнают, что жалобу рассмотрели' : 'Узнает, что жалобу рассмотрели'], ['Вернуть', 'В «Журнале», 30 дней']]} />
        </div>
        <div className={cx('foot')}><Button busy={busy !== null} disabled={!decision || (decision === report.decision && !places.length)} onClick={apply}>Применить</Button><span className={cx('grow')} />{onNext && <Button look="white" disabled={busy !== null} onClick={onNext}>Пропустить</Button>}</div>
      </section>
      <aside className={cx('pane paper pad')}>
        <p className={cx('c t3')}>{WHO[type] || 'Автор'}</p>
        <div className={cx('line')} style={{ gap: 12 }}><Avatar name={report.name} size="large" /><div style={{ minWidth: 0 }}><p className={cx('b nw')}>{report.name}</p>{author?.handle && <p className={cx('s t3')} style={{ marginTop: 2 }}>{author.handle}</p>}</div></div>
        {author && <Pairs items={[['С нами', `с ${author.joined}`], countOf(report, author), ['Жалоб раньше', report.earlier], ['Скрыто', report.hidden]]} />}
        {type === 'club' && <Button look="white mid full" onClick={onClub}>Открыть клуб</Button>}
        {author && <Button look="white mid full" onClick={() => setDrawer('write')}>{{ club: 'Написать создателю', profile: 'Написать' }[type] || 'Написать автору'}</Button>}
        {author && <Button look="white mid full redText" busy={saving} onClick={() => (author.restricted ? restrict([author], false) : setDrawer('restrict'))}>{author.restricted ? 'Разрешить публикации' : 'Запретить публикации'}</Button>}
      </aside>
      {drawer === 'write' && <WriteDrawer ids={[author.id]} onClose={() => setDrawer(null)} />}
      {drawer === 'restrict' && <RestrictDrawer ids={[author.id]} onClose={() => setDrawer(null)} />}
    </>
  );
}

function Queue({ id, open }) {
  const { reports, book, reader } = useAdmin();
  const [tab, setTab] = useState(reports.find((item) => item.id === id)?.decision ? 'done' : 'open');
  /** Decided here: gone from the open ones at once, before the list comes anew. */
  const [gone, setGone] = useState([]);
  const lists = { open: reports.filter((item) => !item.decision && !gone.includes(item.id)), done: reports.filter((item) => item.decision) };
  const items = lists[tab];
  const at = id ? items.findIndex((item) => item.id === id) : 0;
  const current = items[at];
  const pick = (next) => { setTab(next); open('reports'); };
  const done = () => {
    if (tab === 'done') return;
    const rest = items.filter((item) => item !== current);
    setGone((now) => [...now, current.id]);
    open(rest.length ? `reports/${rest[at % rest.length].id}` : 'reports');
  };
  const whose = (item) => (item.type === 'profile' ? reader(item.author)?.handle : `${WHO[item.type] || 'Автор'} ${item.name}`);
  return (
    <>
      <Top title="Жалобы" />
      <div className={cx('body')} style={{ gridTemplateColumns: current ? 'var(--list) minmax(0, 1fr) var(--facts)' : 'var(--list) minmax(0, 1fr)' }}>
        <section className={cx('pane paper')}>
          <Chips value={tab} onChange={pick} items={[['open', 'Открытые', lists.open.length], ['done', 'Решённые']]} />
          {items.map((item) => (
            <button key={item.id} type="button" className={cx('row withCover', item === current && 'on')} onClick={() => open(`reports/${item.id}`)}>
              <ReportIcon report={item} width={40} />
              <span style={{ minWidth: 0 }}><p className={cx('b nw')}>{reportTitle(item, book(item.book))}</p><p className={cx('s t2 nw')} style={{ marginTop: 2 }}>{whose(item)}</p><p className={cx('s t3 nw')} style={{ marginTop: 4 }}>{item.short} · {item.at}</p>{item.decision && <span style={{ display: 'block', marginTop: 8 }}><Badge tone="good">{DECISIONS[item.type].find(([one]) => one === item.decision)[3]}</Badge></span>}</span>
            </button>
          ))}
        </section>
        {current ? <Report key={`${current.id}${current.decision}`} report={current} onDone={done} onClub={() => open(`reports/club/${current.id}`)} onNext={items.length > 1 ? () => open(`reports/${items[(at + 1) % items.length].id}`) : null} /> : <div className={cx('pane')}><Empty text={id ? 'Ничего не нашли' : undefined} /></div>}
      </div>
    </>
  );
}

export default function Reports({ path: [, id, club], open }) {
  return id === 'club' && club ? <Club key={club} id={club} /> : <Queue id={id} open={open} />;
}
