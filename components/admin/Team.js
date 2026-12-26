import { useState } from 'react';
import { RIGHTS, ROLE, short } from '../../lib/admin/labels';
import { useAdmin, useSaving } from '../../lib/admin/store';
import { Top } from './Shell';
import { Badge, Button, Drawer, Field, Icon, Input, Person, Select, cx } from './ui';

/** «Сейчас», «14:20», «Вчера» or a dash for someone who has not been here yet. */
const seen = (at) => (!at ? '–' : Date.now() - new Date(at) < 5 * 60_000 ? 'Сейчас' : short(at));
const GIVEN = [['moderator', ROLE.moderator], ['support', ROLE.support]];

function AddMember({ onClose }) {
  const { team, reloadTeam } = useAdmin();
  const [busy, run] = useSaving(reloadTeam);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('moderator');
  const mail = email.trim().toLowerCase();
  const ready = name.trim() && /^\S+@\S+\.\S+$/.test(mail) && !team.some((item) => item.email === mail);
  const add = async () => { if (await run('add', 'POST', 'team', { body: { name: name.trim(), email: mail, role }, done: 'Добавили' })) onClose(); };
  return (
    <Drawer title="Новый сотрудник" pair onClose={onClose} footer={<><Button look="white" onClick={onClose}>Отмена</Button><Button busy={busy !== null} disabled={!ready} onClick={add}>Добавить</Button></>}>
      <Field label="Имя"><Input value={name} onChange={setName} /></Field>
      <Field label="Почта"><Input value={email} onChange={setEmail} type="email" /></Field>
      <Field label="Роль"><Select look="full" value={role} onChange={setRole} options={GIVEN} /></Field>
    </Drawer>
  );
}
function RemoveMember({ person, onClose }) {
  const { reloadTeam } = useAdmin();
  const [busy, run] = useSaving(reloadTeam);
  const remove = async () => { if (await run('remove', 'DELETE', `team/${person.id}`, { done: 'Убрали доступ' })) onClose(); };
  return (
    <Drawer title="Убрать доступ?" pair onClose={onClose} footer={<><Button look="white" onClick={onClose}>Отмена</Button><Button look="red" busy={busy !== null} onClick={remove}>Убрать</Button></>}>
      <Person name={person.name} note={person.email} /><p>Вход закроется сразу.</p>
    </Drawer>
  );
}

export default function Team() {
  const { team, rights, reloadTeam } = useAdmin();
  const [busy, run] = useSaving(reloadTeam);
  const [adding, setAdding] = useState(false);
  const [leaving, setLeaving] = useState(null);
  const setRole = (person, role) => {
    if (role === 'none') setLeaving(person);
    else run(`role:${person.id}`, 'PATCH', `team/${person.id}`, { body: { role }, done: 'Сохранили' });
  };
  const reset = (person) => run(`code:${person.id}`, 'POST', `team/${person.id}/reset-code`, { done: 'Сбросили' });
  return (
    <>
      <Top title="Команда" />
      <div className={cx('scroll')}>
        <div className={cx('halves')}>
          <section className={cx('card flush')}>
            <div className={cx('switchRow')} style={{ padding: '16px 24px' }}><h2 className={cx('h')}>Сотрудники</h2><Button look="mid" onClick={() => setAdding(true)}>Добавить</Button></div>
            <table className={cx('table')}>
              <thead><tr><th>Имя</th><th>Роль</th><th>Код с телефона</th><th>Заходил</th></tr></thead>
              <tbody>{team.map((person) => (
                <tr key={person.id}>
                  <td><Person name={person.name} note={person.email} /></td>
                  <td>{person.role === 'owner' ? ROLE.owner : busy === `role:${person.id}` ? <Button look="white mid" style={{ width: 130 }} busy>{ROLE[person.role]}</Button> : <Select look="mid" style={{ width: 130 }} label={`Роль: ${person.name}`} value={person.role} onChange={(role) => setRole(person, role)} options={[...GIVEN, ['none', 'Убрать доступ']]} />}</td>
                  <td>{!person.code ? <Badge tone="warn">Не подключён</Badge> : person.role === 'owner' ? <Badge tone="good">Включён</Badge> : <Button look="white mid" busy={busy === `code:${person.id}`} onClick={() => reset(person)}>Сбросить</Button>}</td>
                  <td className={cx('t2')}>{seen(person.last_seen_at)}</td>
                </tr>
              ))}</tbody>
            </table>
            <p className={cx('s t3')} style={{ padding: '16px 24px' }}>У каждого свои почта, пароль и код с телефона. Сменил телефон – сбросьте код, и при входе подключится новый. Уберёте доступ, и вход закроется сразу.</p>
          </section>
          <section className={cx('card flush')}>
            <h2 className={cx('h')} style={{ padding: '20px 24px 12px' }}>Что кому можно</h2>
            <table className={cx('table short')}>
              <thead><tr><th aria-label="Право" />{Object.entries(ROLE).map(([id, name]) => <th key={id} className={cx('mid')}>{name}</th>)}</tr></thead>
              <tbody>{RIGHTS.map(([id, name]) => <tr key={id}><td>{name}</td>{Object.keys(ROLE).map((role) => <td key={role} className={cx('mid')}>{rights[id].includes(role) ? <span className={cx('accent')}><Icon name="check" /></span> : <span className={cx('t3')}>–</span>}</td>)}</tr>)}</tbody>
            </table>
          </section>
        </div>
      </div>
      {adding && <AddMember onClose={() => setAdding(false)} />}
      {leaving && <RemoveMember person={leaving} onClose={() => setLeaving(null)} />}
    </>
  );
}
