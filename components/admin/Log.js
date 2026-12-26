import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../lib/admin/api';
import { monthName, when } from '../../lib/admin/labels';
import { useAdmin } from '../../lib/admin/store';
import { Top } from './Shell';
import { Avatar, Badge, Button, Chips, Empty, Loading, Select, cx } from './ui';

/** The first moments of the months of the log, the last one first; until the log answers, this month. */
function monthsFrom(since) {
  const now = new Date(), first = new Date(since || now), months = [];
  for (let start = new Date(now.getFullYear(), now.getMonth(), 1); start >= new Date(first.getFullYear(), first.getMonth(), 1); start = new Date(start.getFullYear(), start.getMonth() - 1, 1)) months.push(start);
  return months;
}

export default function Log() {
  const { team, act, reloadTeam, reloadTickets, reloadBooks, reloadReaders, say } = useAdmin();
  const [area, setArea] = useState('all');
  const [who, setWho] = useState('');
  const [month, setMonth] = useState(() => monthsFrom()[0].toISOString());
  const [since, setSince] = useState(null);
  const [page, setPage] = useState(null);
  const [undoing, setUndoing] = useState(null);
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
      if (turn === asked.current) { say(error.message); setPage((now) => now && { ...now, next: null }); }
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
    if (await act('POST', `log/${id}/undo`, { done: 'Отменили' })) await Promise.all([load(), reloadTeam(), reloadTickets(), reloadBooks(), reloadReaders()]);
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
          {!page ? <Loading /> : page.items.length ? (
            <>
              <table className={cx('table')}>
                <thead><tr><th>Кто</th><th>Что сделано</th><th>С чем</th><th>Когда</th><th aria-label="Отмена" /></tr></thead>
                <tbody>{page.items.map((item) => (
                  <tr key={item.id}><td><div className={cx('line')} style={{ gap: 12 }}><Avatar name={item.who.name} /><span className={cx('b')}>{item.who.name}</span></div></td><td>{item.action}</td><td className={cx('t2 title')}>{item.subject}</td><td className={cx('t3')}>{when(item.created_at)}</td><td className={cx('num')}>{item.undoable ? <Button look="white mid" busy={undoing === item.id} disabled={undoing !== null} onClick={() => takeBack(item.id)}>Отменить</Button> : item.undone && <Badge>Отменено</Badge>}</td></tr>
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
