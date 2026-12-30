import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../lib/admin/api';
import { monthName, plural, when } from '../../lib/admin/labels';
import { useAdmin } from '../../lib/admin/store';
import { Top } from './Shell';
import { Avatar, Badge, Button, Chips, Empty, Fail, Loading, Select, cx } from './ui';

/** The first moments of the months of the log, the last one first; until the log answers, this month. */
function monthsFrom(since) {
  const now = new Date(), first = new Date(since || now), months = [];
  for (let start = new Date(now.getFullYear(), now.getMonth(), 1); start >= new Date(first.getFullYear(), first.getMonth(), 1); start = new Date(start.getFullYear(), start.getMonth() - 1, 1)) months.push(start);
  return months;
}

const readers = (count) => plural(count, 'читатель', 'читателя', 'читателей');
const Part = ({ title, line, note }) => <div><p className={cx('c t3')} style={{ marginBottom: 8 }}>{title}</p><p>{line}</p><p className={cx('t3')} style={{ marginTop: 4 }}>{note}</p></div>;
const named = ({ title, author }) => [title, author].filter(Boolean).join(', ');
/** Which card stayed, which one joined it and what the undo brings back. */
const Joined = ({ item: { joined: { kept, gone }, undoable } }) => (
  <div className={cx('joined')}>
    <Part title="Осталась" line={named(kept)} note={`${readers(kept.readers)} до объединения`} />
    <Part title="Влилась в неё" line={named(gone)} note={`${readers(gone.readers)}, ${plural(gone.editions, 'издание', 'издания', 'изданий')}`} />
    {undoable && <Part title="Отмена вернёт" line="Обе карточки со своими описаниями и изданиями" note="30 дней, пока команда не правила карточку" />}
  </div>
);

export default function Log() {
  const { team, act, reloadTeam, reloadTickets, reloadBooks, reloadReaders, say } = useAdmin();
  const [area, setArea] = useState('all');
  const [who, setWho] = useState('');
  const [month, setMonth] = useState(() => monthsFrom()[0].toISOString());
  const [since, setSince] = useState(null);
  const [page, setPage] = useState(null);
  const [undoing, setUndoing] = useState(null);
  /** The entry that is open under its row. */
  const [opened, setOpened] = useState(null);
  const asked = useRef(0);
  const end = useRef(null);

  /** The next part, or the list anew; an answer to an older question is dropped. */
  const load = useCallback(async (cursor) => {
    asked.current += 1;
    const turn = asked.current;
    const start = new Date(month);
    const query = new URLSearchParams({ from: month, to: new Date(start.getFullYear(), start.getMonth() + 1, 1).toISOString(), ...(area === 'all' ? {} : { area }), ...(who ? { who } : {}), ...(cursor ? { cursor } : {}) });
    try {
      const next = await api('GET', `log?${query}`);
      if (turn !== asked.current) return;
      setSince(next.since);
      setPage((now) => ({ items: cursor ? [...now.items, ...next.items] : next.items, next: next.next_cursor }));
    } catch (error) {
      if (turn === asked.current) { say(error.message); setPage((now) => (now?.items ? { ...now, next: null } : { problem: true })); }
    }
  }, [area, who, month, say]);
  useEffect(() => { setPage(null); load(); }, [load]);
  useEffect(() => {
    if (!page?.next) return undefined;
    const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { watch.disconnect(); load(page.next); } });
    watch.observe(end.current);
    return () => watch.disconnect();
  }, [page, load]);

  const takeBack = async (id) => {
    setUndoing(id);
    if (await act('POST', `log/${id}/undo`, { done: 'Отменили' })) await Promise.all([load(), reloadTeam(), reloadTickets(), reloadBooks([], { pairs: true }), reloadReaders()]);
    setUndoing(null);
  };
  return (
    <>
      <Top title="Журнал" />
      <div className={cx('body')}>
        <section className={cx('pane')}>
          <Chips wide value={area} onChange={setArea} items={[['all', 'Все'], ['books', 'Книги'], ['readers', 'Читатели'], ['reports', 'Жалобы'], ['tickets', 'Обращения'], ['team', 'Команда'], ['service', 'Сервис']]}>
            <span className={cx('grow')} /><Select look="mid" label="Кто" value={who} onChange={setWho} options={[['', 'Все сотрудники'], ...team.map((item) => [item.id, item.name])]} /><Select look="mid" label="Месяц" value={month} onChange={setMonth} options={monthsFrom(since).map((start) => [start.toISOString(), monthName(start)])} />
          </Chips>
          {!page ? <Loading /> : page.problem ? <Fail onRetry={() => load()} /> : page.items.length ? (
            <>
              <table className={cx('table')}>
                <thead><tr><th>Кто</th><th>Что сделано</th><th>С чем</th><th>Когда</th><th aria-label="Отмена" /></tr></thead>
                <tbody>{page.items.map((item) => (
                  <Fragment key={item.id}>
                  <tr className={cx(item.joined && 'pickable', item.id === opened && 'on')} onClick={item.joined ? () => setOpened(item.id === opened ? null : item.id) : undefined}><td><div className={cx('line')} style={{ gap: 12 }}><Avatar name={item.who.name} /><span className={cx('b')}>{item.who.name}</span></div></td><td>{item.joined ? <button type="button" aria-expanded={item.id === opened}>{item.action}</button> : item.action}</td><td className={cx('t2 title')}>{item.subject}</td><td className={cx('t3')}>{when(item.created_at)}</td><td className={cx('num')}>{item.undoable ? <Button look="white mid" busy={undoing === item.id} disabled={undoing !== null} onClick={(event) => { event.stopPropagation(); takeBack(item.id); }}>Отменить</Button> : item.undone && <Badge>Отменено</Badge>}</td></tr>
                  {item.joined && item.id === opened && <tr className={cx('on')}><td colSpan={5}><Joined item={item} /></td></tr>}
                  </Fragment>
                ))}</tbody>
              </table>
              {page.next && <div ref={end}><Loading /></div>}
            </>
          ) : <Empty />}
        </section>
      </div>
    </>
  );
}
