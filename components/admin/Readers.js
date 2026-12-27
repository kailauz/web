import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '../../lib/admin/api';
import { eventOf } from '../../lib/admin/shape';
import { STATUS, number } from '../../lib/admin/labels';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { DeleteReaders, GiftDrawer, WriteDrawer, useRestrict } from './ReaderActions';
import { Top } from './Shell';
import { ReaderRecap } from './YearRecap';
import { PickTable, usePicked } from './table';
import { Avatar, Badge, Button, Chips, Empty, Event, Loading, Pairs, Plus, Select, cx } from './ui';

const FILTERS = {
  all: () => true,
  fresh: (item) => item.joinedDays < 7,
  plus: (item) => item.plus,
  away: (item) => item.seenDays >= 14,
  limited: (item) => item.restricted || item.hidden,
  leaving: (item) => item.deleting,
};
const SORTS = { active: (a, b) => b.seenAt - a.seenAt, fresh: (a, b) => b.joinedAt - a.joinedAt, books: (a, b) => b.books - a.books };

const Mark = ({ person }) => {
  if (person.deleting) return <Badge tone="bad">Удалится {person.deleting}</Badge>;
  if (person.restricted) return <Badge tone="warn">Без публикаций</Badge>;
  return person.plus ? <Plus /> : <span className={cx('t3')}>Free</span>;
};

function Actions({ drawer, ids, onClose, onDone }) {
  if (drawer === 'gift') return <GiftDrawer ids={ids} onClose={onClose} onDone={onDone} />;
  if (drawer === 'write') return <WriteDrawer ids={ids} onClose={onClose} onDone={onDone} />;
  if (drawer === 'delete') return <DeleteReaders ids={ids} onClose={onClose} onDone={onDone} />;
  return null;
}

function List({ open }) {
  const { readers, tickets, can } = useAdmin();
  const [saving, restrict] = useRestrict();
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('active');
  const [drawer, setDrawer] = useState(null);
  const rows = readers.filter(FILTERS[filter]).sort(SORTS[sort]);
  const picked = usePicked(rows);
  const chosen = rows.filter((item) => picked.ids.includes(item.id));
  const allRestricted = chosen.every((item) => item.restricted);
  const leaving = chosen.some((item) => item.deleting);
  const columns = [
    ['Читатель', (item) => <div className={cx('line')} style={{ gap: 12 }}><Avatar name={item.name} /><div><p className={cx('b')}>{item.name}</p><p className={cx('s t3')}>{item.handle || 'без ника'}</p></div></div>],
    can('emails') && ['Почта', (item) => item.email],
    ['Книг', (item) => number(item.books), 'num'],
    ['С нами', (item) => item.joined],
    ['Заходил', (item) => item.seen],
    ['Приложение', (item) => item.app],
    ['Подписка', (item) => <Mark person={item} />],
    ['Обращений', (item) => tickets.filter((ticket) => ticket.reader === item.id && !ticket.fromTeam).length, 'num'],
  ].filter(Boolean);
  return (
    <>
      <Top title="Читатели" />
      <div className={cx('body')}>
        <section className={cx('pane')}>
          {chosen.length ? (
            <div className={cx('bulk')}>
              <span className={cx('b')} style={{ marginRight: 8 }}>Выбрано {chosen.length}</span>
              {chosen.length < rows.length && <button type="button" className={cx('c accent')} style={{ marginRight: 8 }} onClick={picked.all}>Выбрать всех {rows.length}</button>}
              <button type="button" className={cx('c t2')} onClick={picked.clear}>Снять выбор</button><span className={cx('grow')} />
              {can('gift') && <Button look="mid" disabled={leaving} onClick={() => setDrawer('gift')}>Подарить Plus</Button>}
              <Button look="white mid" disabled={leaving} onClick={() => setDrawer('write')}>Написать</Button>
              {can('reports') && <Button look="white mid" busy={saving} onClick={async () => { if (await restrict(chosen, !allRestricted)) picked.clear(); }}>{allRestricted ? 'Разрешить публикации' : 'Запретить публикации'}</Button>}
              {can('accounts') && <Button look="white mid redText" disabled={leaving} onClick={() => setDrawer('delete')}>Удалить</Button>}
            </div>
          ) : (
            <Chips wide value={filter} onChange={setFilter} items={[['all', 'Все', number(readers.length)], ['fresh', 'Новые за неделю'], ['plus', 'С Plus'], ['away', 'Не заходили 14 дней'], ['limited', 'С ограничениями'], ['leaving', 'Удаляются']]}>
              <span className={cx('grow')} /><Select look="mid" label="Порядок" value={sort} onChange={setSort} options={[['active', 'Сначала активные'], ['fresh', 'Сначала новые'], ['books', 'Больше книг']]} />
            </Chips>
          )}
          {rows.length ? <PickTable rows={rows} columns={columns} picked={picked} name={(item) => item.name} onOpen={(item) => open(`readers/${item.id}`)} footer={`Показаны ${rows.length} из ${number(readers.length)}`} /> : <Empty />}
        </section>
      </div>
      <Actions drawer={drawer} ids={picked.ids} onClose={() => setDrawer(null)} onDone={() => { setDrawer(null); picked.clear(); }} />
    </>
  );
}

const Small = ({ count, text }) => <div className={cx('card')} style={{ padding: '14px 16px' }}><p className={cx('h')}>{number(count ?? 0)}</p><p className={cx('s t3')} style={{ marginTop: 2 }}>{text}</p></div>;
const subscription = (plus) => (plus.source === 'gift' ? [['Kailauz Plus', 'подарок'], ['До', plus.until || 'навсегда']] : [['Kailauz Plus', 'активна'], ['Магазин', plus.store], [plus.renews ? 'Следующая оплата' : 'До', plus.until]]);

function Profile({ person }) {
  const { tickets, can, say, reloadReaders } = useAdmin();
  const [busy, run] = useSaving(reloadReaders);
  const [events, setEvents] = useState(null);
  useEffect(() => { api('GET', `readers/${person.id}/events`).then((answer) => setEvents(answer.events.map(eventOf)), (error) => { setEvents([]); say(error.message); }); }, [person, say]);
  const [saving, restrict] = useRestrict();
  const [drawer, setDrawer] = useState(null);
  const own = tickets.filter((item) => item.reader === person.id);
  const facts = [can('emails') && ['Почта', person.email], ['Вход', person.signIn], ['С нами', `с ${person.joined}`], ['Язык', person.language], ['Телефон', person.phone], ['Сборка', person.build], ['Уведомления', person.notifications ? 'включены' : 'выключены'], ['Профиль', person.hidden ? 'скрыт' : person.publicProfile ? 'открытый' : 'закрытый']].filter(Boolean);
  const card = { padding: '16px 20px' };
  return (
    <>
      <Top title={person.name} back="/admin/readers" />
      <div className={cx('scroll')}>
        <div style={{ display: 'grid', gridTemplateColumns: 'var(--person) minmax(0, 1fr) var(--limits)', gap: 16, alignItems: 'start' }}>
          <section className={cx('card roomy')} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className={cx('line')} style={{ gap: 14 }}><Avatar name={person.name} size="large" /><div style={{ minWidth: 0 }}><p className={cx('h nw')}>{person.name}</p><p className={cx('s t3')}>{person.handle || 'без ника'}</p></div></div>
            {(person.deleting || person.restricted) && <div><Mark person={person} /></div>}
            <Pairs items={facts} />
            <Button look="full" disabled={Boolean(person.deleting)} onClick={() => setDrawer('write')}>Написать</Button>
            {can('gift') && <Button look="white full" disabled={Boolean(person.deleting)} onClick={() => setDrawer('gift')}>Подарить Plus</Button>}
          </section>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}><Small count={person.books} text="книг" /><Small count={person.finished} text="прочитано" /><Small count={person.reviews} text="отзывов" /><Small count={person.shelves} text="полки" /></div>
            <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 10 }}>Что происходило</h2>{events ? events.map((item, index) => <Event key={index} {...item} />) : <Loading />}</section>
            <p className={cx('s t3')}>Личные заметки, цитаты и закрытые отзывы читателя здесь не показываются.</p>
          </div>
          <div style={{ display: 'grid', gap: 16 }}>
            <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 6 }}>Подписка</h2><Pairs items={person.plus ? subscription(person.plus) : [['Kailauz Plus', 'нет']]} /></section>
            {can('recap') && <ReaderRecap id={person.id} style={card} />}
            {own.length > 0 && <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 10 }}>Обращения</h2>{own.map((item) => <Link key={item.id} href={`/admin/inbox/${item.id}`} shallow style={{ display: 'block' }}><Event title={`№${item.id} ${item.title}`} text={STATUS[item.status][0]} at={item.at} /></Link>)}</section>}
            {can('reports') && <section className={cx('card')} style={{ ...card, display: 'grid', gap: 10 }}>
              <h2 className={cx('h')}>Ограничения</h2><p className={cx('s t3')}>Каждое действие попадёт в «Журнал»</p>
              <Button look="white mid full" busy={saving} onClick={() => restrict([person], !person.restricted)}>{person.restricted ? 'Разрешить публикации' : 'Запретить публикации'}</Button>
              <Button look="white mid full" busy={busy === 'profile'} onClick={() => run('profile', 'POST', 'readers/profile', { body: { ids: [person.id], hidden: !person.hidden }, done: person.hidden ? 'Вернули' : 'Скрыли' })}>{person.hidden ? 'Вернуть профиль' : 'Скрыть профиль'}</Button>
              {can('accounts') && (person.deleting
                ? <Button look="white mid full" busy={busy === 'restore'} onClick={() => run('restore', 'POST', 'readers/restore', { body: { ids: [person.id] }, done: 'Восстановили' })}>Восстановить аккаунт</Button>
                : <Button look="white mid full redText" onClick={() => setDrawer('delete')}>Удалить аккаунт</Button>)}
            </section>}
          </div>
        </div>
      </div>
      <Actions drawer={drawer} ids={[person.id]} onClose={() => setDrawer(null)} onDone={() => setDrawer(null)} />
    </>
  );
}

export default function Readers({ path: [, id], open }) {
  const person = useAdmin().reader(id);
  if (id && !person) return <><Top title="Читатели" back="/admin/readers" /><Empty text="Ничего не нашли" /></>;
  return person ? <Profile key={id} person={person} /> : <List open={open} />;
}
