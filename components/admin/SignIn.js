import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/admin/api';
import { Button, Field, Input, Loading, cx } from './ui';

/** Six digits typed or pasted; the sixth one sends them. */
function Code({ onDone }) {
  const [digits, setDigits] = useState('');
  const field = useRef(null);
  useEffect(() => field.current.focus(), []);
  const type = (text) => {
    const next = text.replace(/\D/g, '').slice(0, 6);
    setDigits(next);
    if (next.length === 6) onDone(next);
  };
  return (
    <div className={cx('cells')}>
      {Array.from({ length: 6 }, (_, i) => <span key={i} className={cx('cell h', i === digits.length && 'on')} aria-hidden="true">{digits[i]}</span>)}
      <input ref={field} value={digits} onChange={(event) => type(event.target.value)} inputMode="numeric" autoComplete="one-time-code" aria-label="Код из 6 цифр" />
    </div>
  );
}

const Alert = ({ text }) => <div className={cx('gateNote')} role="alert">{text && <p className={cx('notice error')}>{text}</p>}</div>;

/** Email and password, then the code from the phone; on the first sign-in the phone is connected here. */
export default function SignIn({ onDone }) {
  const [step, setStep] = useState('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState(null);
  const [tries, setTries] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (work) => {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (problem) {
      setError(problem.message);
      // The password's session is short: when it is over, the sign-in starts again.
      if (problem.status === 401) setStep('password');
      setTries((count) => count + 1);
    }
    setBusy(false);
  };
  const send = (event) => {
    event.preventDefault();
    run(async () => {
      const { next_step: next } = await api('POST', 'auth/sign-in', { email, password });
      if (next === 'setup') setPhone(await api('POST', 'auth/setup'));
      setPassword('');
      setStep(next);
    });
  };
  const enter = (code) => run(async () => { await api('POST', 'auth/code', { code }); await onDone(); });
  const code = busy ? <div className={cx('gateWait')}><Loading /></div> : <Code key={tries} onDone={enter} />;
  const other = <button type="button" className={cx('linkButton')} disabled={busy} onClick={() => { setError(''); setStep('password'); }}>Другой аккаунт</button>;
  return (
    <main className={cx('gate')}>
      <div className={cx('gateBox')}>
        <div className={cx('center')} style={{ marginBottom: 8 }}><h1 className={cx('xl')}>Kailauz</h1><p className={cx('t2')} style={{ marginTop: 4 }}>Вход для команды</p></div>
        {step === 'password' && (
          <form onSubmit={send} style={{ display: 'contents' }} noValidate>
            <Field label="Почта"><Input value={email} onChange={setEmail} type="email" autoComplete="username" autoFocus /></Field>
            <Field label="Пароль"><Input value={password} onChange={setPassword} type="password" autoComplete="current-password" /></Field>
            <Button type="submit" look="big full" busy={busy} disabled={!email.trim() || !password} style={{ marginTop: 8 }}>Войти</Button>
            <Alert text={error} />
          </form>
        )}
        {step === 'code' && (
          <>
            <p className={cx('t2 center')}>Введите 6 цифр из приложения с кодами на телефоне. Вход выполнится сам.</p>
            {code}{other}<Alert text={error} />
          </>
        )}
        {step === 'setup' && (
          <>
            <p className={cx('t2 center')}>Отсканируйте код в Google Authenticator<br />или в «Паролях» на iPhone</p>
            <div className={cx('card roomy')} style={{ alignSelf: 'center', display: 'grid' }}><img src={`data:image/svg+xml;utf-8,${encodeURIComponent(phone.qr)}`} width="180" height="180" alt="QR-код" /></div>
            <p className={cx('s t3 center')}>Не сканируется? Впишите ключ<br /><span className={cx('c')} style={{ color: '#26221F', letterSpacing: '.06em' }}>{phone.secret.replace(/(.{4})(?=.)/g, '$1 ')}</span></p>
            <p className={cx('c t2 center')} style={{ marginTop: 8 }}>И введите 6 цифр, которые появятся</p>
            {code}{other}<Alert text={error} />
          </>
        )}
      </div>
    </main>
  );
}
