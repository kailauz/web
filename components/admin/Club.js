import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/admin/api';
import { word } from '../../lib/admin/labels';
import { clubOf } from '../../lib/admin/shape';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { WriteDrawer } from './ReaderActions';
import { Top } from './Shell';
import { Button, Cover, Empty, Event, Loading, Pairs, Small, cx } from './ui';

const card = { padding: '16px 20px' };

/** A club without its talk: who leads it, what it reads, what was reported and what the team may do. */
export default function Club({ id }) {
  const { genreName, reloadBooks, say } = useAdmin();
  // undefined while it comes, null when there is none.
  const [club, setClub] = useState(undefined);
  const load = useCallback(() => api('GET', `clubs/${id}`).then((answer) => setClub(clubOf(answer.club)), (error) => { setClub((known) => known || null); say(error.message); }), [id, say]);
  useEffect(() => { load(); }, [load]);
  const [busy, run] = useSaving(() => Promise.all([load(), reloadBooks()]));
  const [writing, setWriting] = useState(false);
  if (!club) return <><Top title="Клуб" back="/admin/reports" />{club === null ? <Empty text="Ничего не нашли" /> : <Loading />}</>;
  const decide = (decision, done) => run(decision, 'POST', `reports/club/${id}`, { body: { decision }, done });
  const facts = [['Создатель', club.creator?.name || '–'], ['Ведущие', club.leads.map((one) => one.name).join(', ') || '–'], ['Создан', club.created], ['Язык', club.language], ['Жанры', club.genres.map(genreName).join(', ') || '–'], ['В поиске', club.listed && !club.closed_at ? 'виден' : 'не виден']];
  return (
    <>
      <Top title={club.name} back={`/admin/reports/${id}`} />
      <div className={cx('scroll')}>
        <div style={{ display: 'grid', gridTemplateColumns: 'var(--person) minmax(0, 1fr) var(--limits)', gap: 16, alignItems: 'start' }}>
          <section className={cx('card roomy')} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className={cx('line')} style={{ gap: 14 }}><Cover src={club.cover} width={48} /><div style={{ minWidth: 0 }}><p className={cx('h')}>{club.name}</p><p className={cx('s t3')}>{club.kind}</p></div></div>
            {club.description && <p>{club.description}</p>}
            <Pairs items={facts} />
            {club.creator && <Button look="full" onClick={() => setWriting(true)}>Написать создателю</Button>}
          </section>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
              <Small count={club.people} text={word(club.people, 'участник', 'участника', 'участников')} /><Small count={club.books} text={word(club.books, 'книга', 'книги', 'книг')} />
              <Small count={club.messages} text={word(club.messages, 'сообщение', 'сообщения', 'сообщений')} /><Small count={club.complaints} text={word(club.complaints, 'жалоба', 'жалобы', 'жалоб')} />
            </div>
            <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 10 }}>Что происходило</h2>{club.events.map((item, index) => <Event key={index} {...item} />)}</section>
            <p className={cx('s t3')}>Сообщения клуба команде не видны, кроме тех, на которые пожаловались.</p>
          </div>
          <div style={{ display: 'grid', gap: 16 }}>
            {club.reports.length > 0 && <section className={cx('card')} style={card}><h2 className={cx('h')} style={{ marginBottom: 10 }}>Жалобы</h2>{club.reports.map((item, index) => <Event key={index} {...item} />)}</section>}
            <section className={cx('card')} style={{ ...card, display: 'grid', gap: 10 }}>
              <h2 className={cx('h')}>Ограничения</h2><p className={cx('s t3')}>Каждое действие попадёт в «Журнал»</p>
              {!club.byTeam && <Button look="white mid full" busy={busy === 'unlist' || (club.unlisted && busy === 'back')} disabled={busy !== null || (!club.listed && !club.unlisted)} onClick={() => (club.unlisted ? decide('back', 'Вернули') : decide('unlist', 'Убрали'))}>{club.unlisted ? 'Вернуть в поиск' : 'Убрать из поиска'}</Button>}
              {club.byTeam ? <Button look="white mid full" busy={busy !== null} onClick={() => decide('back', 'Вернули')}>Вернуть клуб</Button> : <Button look="white mid full redText" busy={busy === 'hide'} disabled={busy !== null} onClick={() => decide('hide', 'Закрыли')}>Закрыть клуб</Button>}
            </section>
          </div>
        </div>
      </div>
      {writing && <WriteDrawer ids={[club.creator.id]} onClose={() => setWriting(false)} />}
    </>
  );
}
