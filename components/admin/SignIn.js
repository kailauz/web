import { useState } from 'react';
import { api } from '../../lib/admin/api';
import { Button, Field, Input, cx } from './ui';

/** Email and password of the member's Kailauz account. */
export default function SignIn({ onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('POST', 'auth/sign-in', { email, password });
      await onDone();
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  };
  return (
    <main className={cx('gate')}>
      <div className={cx('gateBox')}>
        <div className={cx('center')} style={{ marginBottom: 8 }}><h1 className={cx('xl')}>Kailauz</h1><p className={cx('t2')} style={{ marginTop: 4 }}>Вход для команды</p></div>
        <form onSubmit={send} style={{ display: 'contents' }} noValidate>
          <Field label="Почта"><Input value={email} onChange={setEmail} type="email" autoComplete="username" autoFocus /></Field>
          <Field label="Пароль"><Input value={password} onChange={setPassword} type="password" autoComplete="current-password" /></Field>
          <Button type="submit" look="big full" busy={busy} disabled={!email.trim() || !password} style={{ marginTop: 8 }}>Войти</Button>
          <div className={cx('gateNote')} role="alert">{error && <p className={cx('notice error')}>{error}</p>}</div>
        </form>
      </div>
    </main>
  );
}
