import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/admin/api';
import { clock, dayFull, number } from '../../lib/admin/labels';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { Event, cx, waitingFor } from './ui';

const REFRESH_MS = 10_000;
const STATES = [['off', 'Выключено'], ['team', 'Только команда'], ['all', 'Для всех']];
const OWN = [[null, 'Как у всех'], [true, 'Включено'], [false, 'Выключено']];
const Lever = ({ items, value, disabled, onChange }) => (
  <div className={cx('lever')}>
    {items.map(([id, name]) => <button key={name} type="button" aria-pressed={value === id} disabled={disabled} onClick={() => { if (value !== id) onChange(id); }}>{name}</button>)}
  </div>
);

/** «Итоги года»: the lever of the owner. Nothing is counted before it is turned on; the numbers renew themselves while the page is open. */
/** The state of the lever, renewed while the page is open. */
function useRecap() {
  const [recap, setRecap] = useState(null);
  const load = useCallback(() => api('GET', 'year-recap').then(setRecap, (error) => setRecap((known) => (known && !known.problem ? known : { problem: error.message }))), []);
  const [busy, run] = useSaving(load);
  useEffect(() => {
    load();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);
  return [recap, busy, run, load];
}

export default function YearRecap({ style }) {
  const { can } = useAdmin();
  const [recap, busy, run, load] = useRecap();
  const wait = waitingFor(recap, load);
  if (wait) return <section className={cx('card')} style={style}>{wait}</section>;
  const { year, state, ready, total, turned_on_at: since, people } = recap;
  return (
    <section className={cx('card')} style={style}>
      <h2 className={cx('h')}>Итоги {year} года</h2>
      <Lever items={STATES} value={state} disabled={Boolean(busy) || !can('recap')} onChange={(id) => run(id, 'PUT', 'year-recap', { body: { year, state: id }, done: 'Сохранили' })} />
      {state !== 'off' && (
        <>
          <div style={{ padding: '14px 0 4px' }}>
            <div className={cx('kv')} style={{ padding: 0 }}><span style={{ color: 'inherit' }}>Готово</span><span className={cx('t2')}>{number(ready)} из {number(total)}</span></div>
            <div className={cx('bar')}><i style={{ width: `${total ? (ready / total) * 100 : 0}%` }} /></div>
          </div>
          <p className={cx('s t3')} style={{ marginTop: 6 }}>{state === 'team' ? 'Итоги видят только сотрудники.' : `Карточка на Главной появляется у каждого, когда его итоги готовы. Включено ${dayFull(since)} в ${clock(since)}.`}</p>
        </>
      )}
      {people.length > 0 && <div style={{ marginTop: 14 }}>{people.map((item) => <Link key={item.id} href={`/admin/readers/${item.id}`} shallow style={{ display: 'block' }}><Event title={item.name} at={!item.shown ? 'Выключено' : item.ready ? 'Включено' : 'Включено, итогов пока нет'} /></Link>)}</div>}
    </section>
  );
}

/** The reader's own switch on their card: it wins over the lever. */
export function ReaderRecap({ id, style }) {
  const [recap, busy, run, load] = useRecap();
  const wait = waitingFor(recap, load);
  if (wait) return <section className={cx('card')} style={style}>{wait}</section>;
  return (
    <section className={cx('card')} style={style}>
      <h2 className={cx('h')}>Итоги {recap.year} года</h2>
      <Lever items={OWN} value={recap.people.find((item) => item.id === id)?.shown ?? null} disabled={Boolean(busy)} onChange={(shown) => run('own', 'PUT', `year-recap/readers/${id}`, { body: { year: recap.year, shown }, done: 'Сохранили' })} />
    </section>
  );
}
