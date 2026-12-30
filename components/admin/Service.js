import { useEffect } from 'react';
import { number, plural } from '../../lib/admin/labels';
import { useAdmin } from '../../lib/admin/store';
import { Top } from './Shell';
import YearRecap from './YearRecap';
import { Badge, Event, Meter, Pairs, cx, waitingFor } from './ui';

const REFRESH_MS = 30_000;

export default function Service() {
  const { service, reloadService } = useAdmin();
  // The numbers renew themselves while the page is open.
  useEffect(() => {
    const look = () => { if (document.visibilityState === 'visible') reloadService(); };
    reloadService();
    const timer = setInterval(look, REFRESH_MS);
    document.addEventListener('visibilitychange', look);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look); };
  }, [reloadService]);
  const wait = waitingFor(service, reloadService);
  if (wait) return <><Top title="Сервис" /><div className={cx('scroll')}>{wait}</div></>;
  const title = { padding: '16px 24px 8px' };
  const card = { padding: '16px 20px' };
  // In a narrow window a table is scrolled sideways, not cut.
  const wide = { overflowX: 'auto' };
  return (
    <>
      <Top title="Сервис" />
      <div className={cx('scroll')}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 380px', gap: 16, alignItems: 'start' }}>
          <div style={{ display: 'grid', gap: 16 }}>
            <section className={cx('card flush')} style={wide}>
              <h2 className={cx('h')} style={title}>{`${service.limits.find(([id]) => id === 'ai')[1][0]}: ${service.limits.find(([id]) => id === 'ai')[1][1]}`}</h2>
              <table className={cx('table short')}>
                <thead><tr><th>На что</th><th>Модель</th><th className={cx('num')}>Запросов</th><th className={cx('num')}>За запрос</th><th className={cx('num')}>Сегодня</th><th className={cx('num')}>За месяц</th></tr></thead>
                <tbody>{service.ai.features.map(([name, model, calls, each, today, month]) => <tr key={name}><td className={cx('b')}>{name}</td><td>{model}</td><td className={cx('num')}>{calls}</td><td className={cx('num')}>{each}</td><td className={cx('num')}>{today}</td><td className={cx('num b')}>{month}</td></tr>)}</tbody>
              </table>
            </section>
            {service.ai.spenders.length > 0 && <section className={cx('card flush')} style={wide}>
              <h2 className={cx('h')} style={title}>Кто тратит ИИ</h2>
              <table className={cx('table short')}>
                <thead><tr><th>Имя</th><th>Кто</th><th className={cx('num')}>Запросов</th><th className={cx('num')}>За месяц</th></tr></thead>
                <tbody>{service.ai.spenders.map(([name, who, calls, month], index) => <tr key={index}><td>{name}</td><td>{who}</td><td className={cx('num')}>{calls}</td><td className={cx('num b')}>{month}</td></tr>)}</tbody>
              </table>
            </section>}
            <section className={cx('card flush')} style={wide}>
              <h2 className={cx('h')} style={title}>Поиск книг и обложек</h2>
              <table className={cx('table short')}>
                <thead><tr><th>Источник</th><th>Запросы сегодня</th><th className={cx('num')}>За 7 дней</th><th className={cx('num')}>В очереди</th><th>Состояние</th></tr></thead>
                <tbody>{service.sources.map(([name, used, limit, queue, state, tone, more]) => {
                  const share = Math.min(100, Math.round((used / limit) * 100));
                  return <tr key={name}><td className={cx('b')}>{name}</td><td style={{ width: 200 }}><div className={cx('s t2 line')} style={{ justifyContent: 'space-between', marginBottom: 6 }}><span>{number(used)} из {number(limit)}</span>{more.readers > 0 && <span className={cx('t3')}>читатели {number(more.readers)}</span>}</div><div className={cx('bar')} style={{ marginTop: 0 }}><i className={cx(share >= 80 && 'full')} style={{ width: `${share}%` }} /></div></td><td className={cx('num')}>{more.week}{more.note && <p className={cx('s t3')} style={{ marginTop: 2 }}>{more.note}</p>}</td><td className={cx('num')}>{number(queue)}</td><td><Badge tone={tone}>{state}</Badge></td></tr>;
                })}</tbody>
              </table>
            </section>
            <section className={cx('card flush')} style={wide}>
              <h2 className={cx('h')} style={title}>Импорт библиотек</h2>
              <table className={cx('table short')}>
                <thead><tr><th>Читатель</th><th>Откуда</th><th className={cx('num')}>Книг</th><th className={cx('num')}>Не узнали</th><th>Состояние</th></tr></thead>
                <tbody>{service.imports.map(([id, name, from, books, unknown, state, tone]) => <tr key={id}><td>{name}</td><td>{from}</td><td className={cx('num')}>{number(books)}</td><td className={cx('num')}>{number(unknown)}</td><td><Badge tone={tone}>{state}</Badge></td></tr>)}</tbody>
              </table>
            </section>
          </div>
          <div style={{ display: 'grid', gap: 16 }}>
            {service.stuck.length > 0 && <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 6 }}>Застряло</h2><Pairs items={service.stuck} /></section>}
            <YearRecap style={card} />
            <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 6 }}>Лимиты ИИ</h2>{service.ai.limits.map((item) => <Meter key={item[0]} item={item} />)}</section>
            <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 6 }}>ИИ по дням</h2>{service.ai.days.map(([at, calls, cost]) => <Event key={at} title={at} text={calls ? plural(calls, 'запрос', 'запроса', 'запросов') : null} at={cost} />)}</section>
            <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 6 }}>Место и лимиты</h2>{service.limits.filter(([id]) => id !== 'google' && id !== 'ai').map(([id, item]) => <Meter key={id} item={item} />)}</section>
            <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 6 }}>Что занимает базу</h2><Pairs items={service.parts} /></section>
            <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 6 }}>Ночные задачи</h2>{service.nightly.map(([name, text, at]) => <Event key={name} title={name} text={text} at={at} />)}</section>
          </div>
        </div>
      </div>
    </>
  );
}
