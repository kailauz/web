import { useRef, useState } from 'react';
import { plural } from '../../lib/admin/labels';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { WriteDrawer, useRestrict } from './ReaderActions';
import { Top } from './Shell';
import { Avatar, Badge, Button, Chips, Choice, Cover, Empty, Pairs, cx } from './ui';

const DECISIONS = [
  ['spoiler', 'Закрыть спойлером', 'Отзыв останется, выделенное место откроется по нажатию', 'Отзыв закрыт спойлером'],
  ['hide', 'Скрыть отзыв', 'Его будет видеть только автор', 'Отзыв скрыт'],
  ['keep', 'Оставить как есть', 'Правила не нарушены', 'Отзыв оставлен'],
];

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

function Report({ report, onNext }) {
  const { book, reader, reloadBooks, say } = useAdmin();
  const [busy, run] = useSaving(reloadBooks);
  const [places, setPlaces] = useState([]);
  const [saving, restrict] = useRestrict();
  const [decision, setDecision] = useState(report.decision || 'spoiler');
  const [writing, setWriting] = useState(false);
  const about = book(report.book);
  const author = reader(report.author);
  const apply = () => (decision === 'spoiler' && !places.length ? say('Выделите место в отзыве') : run('apply', 'POST', `reports/${report.id}`, { body: { decision, text: report.text, ...(decision === 'spoiler' ? { places } : {}) }, done: 'Применили' }));
  return (
    <>
      <section className={cx('pane')} style={{ overflow: 'hidden' }}>
        <div className={cx('work')}>
          <div className={cx('card')} style={{ background: '#FBF3DF', borderColor: '#EADBB6' }}><p className={cx('b')}>{report.reason}</p><p className={cx('t2')} style={{ marginTop: 4 }}>{report.by.length > 1 ? 'Пожаловались' : 'Пожаловался'} {plural(report.by.length, 'читатель', 'читателя', 'читателей')}: {report.by.join(' и ')}. Автор не увидит, кто.</p></div>
          <div className={cx('card roomy')}>
            <div className={cx('line')} style={{ gap: 16 }}><Cover src={about.cover} width={56} /><div><p className={cx('b')}>{about.title}</p><p className={cx('s t3')} style={{ marginTop: 4 }}>{about.author} · отзыв от {report.date}</p></div></div>
            <Marked text={report.text} closed={report.spoilers} places={places} onChange={decision === 'spoiler' ? setPlaces : null} />
            <p className={cx('s t3')} style={{ marginTop: 12 }}>{plural(report.likes, 'лайк', 'лайка', 'лайков')} · {plural(report.comments, 'комментарий', 'комментария', 'комментариев')}</p>
          </div>
          <p className={cx('c t3')}>Что сделать</p>
          <div role="radiogroup" aria-label="Что сделать" style={{ display: 'grid', gap: 16 }}>{DECISIONS.map(([id, title, text]) => <Choice key={id} on={decision === id} title={title} text={text} onChoose={() => setDecision(id)} />)}</div>
        </div>
        <div className={cx('foot')}><Button busy={busy !== null} disabled={decision === report.decision && !places.length} onClick={apply}>Применить</Button><span className={cx('grow')} />{onNext && <Button look="white" onClick={onNext}>Дальше</Button>}</div>
      </section>
      <aside className={cx('pane paper pad')}>
        <p className={cx('c t3')}>Автор</p>
        <div className={cx('line')} style={{ gap: 12 }}><Avatar name={author.name} size="large" /><div style={{ minWidth: 0 }}><p className={cx('b nw')}>{author.name}</p>{author.handle && <p className={cx('s t3')} style={{ marginTop: 2 }}>{author.handle}</p>}</div></div>
        <Pairs items={[['С нами', `с ${author.joined}`], ['Отзывов', author.reviews ?? 0], ['Жалоб раньше', report.earlier], ['Скрыто', report.hidden]]} />
        <Button look="white mid full" onClick={() => setWriting(true)}>Написать автору</Button>
        <Button look="white mid full redText" busy={saving} onClick={() => restrict([author], !author.restricted)}>{author.restricted ? 'Разрешить публикации' : 'Запретить публикации'}</Button>
      </aside>
      {writing && <WriteDrawer ids={[author.id]} onClose={() => setWriting(false)} />}
    </>
  );
}

export default function Reports({ path: [, id], open }) {
  const { reports, book, reader } = useAdmin();
  const [tab, setTab] = useState('open');
  const lists = { open: reports.filter((item) => !item.decision), done: reports.filter((item) => item.decision) };
  const items = lists[tab];
  const at = Math.max(0, items.findIndex((item) => item.id === id));
  const current = items[at];
  return (
    <>
      <Top title="Жалобы" />
      <div className={cx('body')} style={{ gridTemplateColumns: current ? 'var(--list) minmax(0, 1fr) var(--facts)' : 'var(--list) minmax(0, 1fr)' }}>
        <section className={cx('pane paper')}>
          <Chips value={tab} onChange={setTab} items={[['open', 'Открытые', lists.open.length], ['done', 'Решённые']]} />
          {items.map((item) => (
            <button key={item.id} type="button" className={cx('row withCover', item === current && 'on')} onClick={() => open(`reports/${item.id}`)}>
              <Cover src={book(item.book).cover} width={40} />
              <span style={{ minWidth: 0 }}><p className={cx('b nw')}>Отзыв на «{book(item.book).title}»</p><p className={cx('s t2 nw')} style={{ marginTop: 2 }}>Автор {reader(item.author).name}</p><p className={cx('s t3 nw')} style={{ marginTop: 4 }}>{item.short} · {item.at}</p>{item.decision && <span style={{ display: 'block', marginTop: 8 }}><Badge tone="good">{DECISIONS.find(([one]) => one === item.decision)[3]}</Badge></span>}</span>
            </button>
          ))}
        </section>
        {current ? <Report key={`${current.id}${current.decision}`} report={current} onNext={items.length > 1 ? () => open(`reports/${items[(at + 1) % items.length].id}`) : null} /> : <div className={cx('pane')}><Empty /></div>}
      </div>
    </>
  );
}
