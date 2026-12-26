import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/admin/api';
import { clock, dayFull, number } from '../../lib/admin/labels';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { cx, waitingFor } from './ui';

const REFRESH_MS = 10_000;
const STATES = [['off', 'Выключено'], ['team', 'Только команда'], ['all', 'Для всех']];

/** «Итоги года»: the lever of the owner. Nothing is counted before it is turned on; the numbers renew themselves while the page is open. */
export default function YearRecap({ style }) {
  const { can } = useAdmin();
  const [recap, setRecap] = useState(null);
  const load = useCallback(() => api('GET', 'year-recap').then(setRecap, (error) => setRecap((known) => (known && !known.problem ? known : { problem: error.message }))), []);
  const [busy, run] = useSaving(load);
  useEffect(() => {
    load();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);
  const wait = waitingFor(recap);
  if (wait) return <section className={cx('card')} style={style}>{wait}</section>;
  const { year, state, ready, total, turned_on_at: since } = recap;
  return (
    <section className={cx('card')} style={style}>
      <h2 className={cx('h')}>Итоги {year} года</h2>
      <div className={cx('lever')}>
        {STATES.map(([id, name]) => <button key={id} type="button" aria-pressed={state === id} disabled={Boolean(busy) || !can('recap')} onClick={() => { if (state !== id) run(id, 'PUT', 'year-recap', { body: { year, state: id }, done: 'Сохранили' }); }}>{name}</button>)}
      </div>
      {state !== 'off' && (
        <>
          <div style={{ padding: '14px 0 4px' }}>
            <div className={cx('kv')} style={{ padding: 0 }}><span style={{ color: 'inherit' }}>Готово</span><span className={cx('t2')}>{number(ready)} из {number(total)}</span></div>
            <div className={cx('bar')}><i style={{ width: `${total ? (ready / total) * 100 : 0}%` }} /></div>
          </div>
          <p className={cx('s t3')} style={{ marginTop: 6 }}>{state === 'team' ? 'Итоги видят только сотрудники.' : `Карточка на Главной появляется у каждого, когда его итоги готовы. Включено ${dayFull(since)} в ${clock(since)}.`}</p>
        </>
      )}
    </section>
  );
}
