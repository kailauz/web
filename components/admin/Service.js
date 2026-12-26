import { useEffect } from 'react';
import { number } from '../../lib/admin/labels';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { Top } from './Shell';
import { Badge, Event, Meter, SwitchRow, cx, waitingFor } from './ui';

export default function Service() {
  const { service, notices, reloadService, reloadNotices } = useAdmin();
  const [busy, run] = useSaving(reloadNotices);
  useEffect(() => { reloadService(); }, [reloadService]);
  const tell = (name, label) => <SwitchRow label={label} on={notices[name]} busy={busy === name} onChange={(on) => { if (!busy) run(name, 'PATCH', 'me/notices', { body: { [name]: on }, done: 'Сохранили' }); }} />;
  const wait = waitingFor(service);
  if (wait) return <><Top title="Сервис" /><div className={cx('scroll')}>{wait}</div></>;
  const title = { padding: '16px 24px 8px' };
  const card = { padding: '16px 20px' };
  return (
    <>
      <Top title="Сервис" />
      <div className={cx('scroll')}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 380px', gap: 16, alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: 16 }}>
            <section className={cx('card flush')}>
              <h2 className={cx('h')} style={title}>Поиск книг и обложек</h2>
              <table className={cx('table short')}>
                <thead><tr><th>Источник</th><th>Запросы сегодня</th><th className={cx('num')}>В очереди</th><th>Состояние</th></tr></thead>
                <tbody>{service.sources.map(([name, used, limit, queue, state, tone]) => {
                  const share = Math.min(100, Math.round((used / limit) * 100));
                  return <tr key={name}><td className={cx('b')}>{name}</td><td style={{ width: 284 }}><div className={cx('s t2')} style={{ marginBottom: 6 }}>{number(used)} из {number(limit)}</div><div className={cx('bar')} style={{ marginTop: 0 }}><i className={cx(share >= 80 && 'full')} style={{ width: `${share}%` }} /></div></td><td className={cx('num')}>{number(queue)}</td><td><Badge tone={tone}>{state}</Badge></td></tr>;
                })}</tbody>
              </table>
            </section>
            <section className={cx('card flush')}>
              <h2 className={cx('h')} style={title}>Импорт библиотек</h2>
              <table className={cx('table short')}>
                <thead><tr><th>Читатель</th><th>Откуда</th><th className={cx('num')}>Книг</th><th className={cx('num')}>Не узнали</th><th>Состояние</th></tr></thead>
                <tbody>{service.imports.map(([id, name, from, books, unknown, state, tone]) => <tr key={id}><td>{name}</td><td>{from}</td><td className={cx('num')}>{number(books)}</td><td className={cx('num')}>{number(unknown)}</td><td><Badge tone={tone}>{state}</Badge></td></tr>)}</tbody>
              </table>
            </section>
          </div>
          <div style={{ display: 'grid', gap: 16 }}>
            <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 6 }}>Место и лимиты</h2>{service.limits.filter(([id]) => id !== 'google').map(([id, item]) => <Meter key={id} item={item} />)}</section>
            <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 6 }}>Ночные задачи</h2>{service.nightly.map(([name, text, at]) => <Event key={name} title={name} text={text} at={at} />)}</section>
            <section className={cx('card')} style={{ ...card, display: 'grid', gap: 14 }}><h2 className={cx('h')}>Сообщать мне</h2>{tell('ticket', 'Новое обращение')}{tell('limit', 'Лимит заканчивается')}</section>
          </div>
        </div>
      </div>
    </>
  );
}
