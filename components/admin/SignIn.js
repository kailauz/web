import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/admin/api';
import { Button, Field, Input, Rails, cx } from './ui';

const LENGTH = 6;
const WAIT_SECONDS = 60;

/** Six cells over one hidden field: typing, pasting and the browser's own suggestion fill the same cells. */
function CodeCells({ value, onChange, disabled }) {
  const field = useRef(null);
  // The field is switched off while a code is checked; after a wrong one the next digits go in at once.
  useEffect(() => { if (!disabled) field.current.focus(); }, [disabled]);
  // The next digit after a code that did not fit begins a new one.
  const type = (text) => {
    const digits = text.replace(/\D/g, '');
    onChange((value.length === LENGTH && digits.length > LENGTH ? digits.slice(LENGTH) : digits).slice(0, LENGTH));
  };
  return (
    <label className={cx('code')}>
      <input ref={field} value={value} onChange={(event) => type(event.target.value)} disabled={disabled} inputMode="numeric" autoComplete="one-time-code" aria-label="Код из письма" />
      {Array.from({ length: LENGTH }, (_, index) => <span key={index} className={cx('h', index === value.length && 'now')} aria-hidden="true">{value[index] ?? (index === value.length && <i />)}</span>)}
    </label>
  );
}

/** Boards «Вход» (approved 26.12): the address, then the code from the letter. There are no passwords. */
export default function SignIn({ onDone }) {
  const [email, setEmail] = useState('');
  /** The id of the code asked for on this page: only here the code from the letter works. */
  const [asked, setAsked] = useState(null);
  const [code, setCode] = useState('');
  const [wait, setWait] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const address = email.trim().toLowerCase();
  useEffect(() => {
    if (!wait) return undefined;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const run = async (what, work) => {
    setBusy(what);
    setError('');
    try { await work(); } catch (problem) { setError(problem.message); }
    setBusy(null);
  };
  const send = () => run('send', async () => {
    const { code_id: id } = await api('POST', 'auth/code', { email: address });
    setAsked(id);
    setCode('');
    setWait(WAIT_SECONDS);
  });
  const enter = (digits) => {
    setCode(digits);
    setError('');
    if (digits.length === LENGTH) run('enter', async () => { await api('POST', 'auth/sign-in', { code_id: asked, code: digits }); await onDone(); });
  };
  const other = () => { setAsked(null); setCode(''); setError(''); setWait(0); };
  const problem = error && <p className={cx('notice error')}>{error}</p>;
  return (
    <main className={cx('gate')}>
      <div className={cx('gateBox')}>
        <div className={cx('center')} style={{ marginBottom: 8 }}><h1 className={cx('xl')}>Kailauz</h1><p className={cx('t2')} style={{ marginTop: 4 }}>Вход для команды</p></div>
        {!asked ? (
          <form onSubmit={(event) => { event.preventDefault(); send(); }} style={{ display: 'contents' }} noValidate>
            <Field label="Почта"><Input value={email} onChange={setEmail} type="email" autoComplete="email" autoFocus /></Field>
            <Button type="submit" look="big full" busy={busy !== null} disabled={!/^\S+@\S+\.\S+$/.test(address)} style={{ marginTop: 8 }}>Отправить код</Button>
            <div className={cx('gateNote first')} role="alert">{problem}</div>
          </form>
        ) : (
          <>
            <p className={cx('t2 center')}>Отправили код на <b className={cx('who')}>{address}</b>, если эта почта есть в команде. Вход выполнится сам.</p>
            <CodeCells value={code} onChange={enter} disabled={busy !== null} />
            <div className={cx('gateNote')} role="alert">{busy ? <div className={cx('gateWait')}><Rails width={176} /></div> : problem}</div>
            <div className={cx('gateLinks')}>
              {wait > 0 ? <p><span className={cx('c t3')}>Отправить ещё раз через {Math.floor(wait / 60)}:{String(wait % 60).padStart(2, '0')}</span></p>
                : <button type="button" disabled={busy !== null} onClick={send}><span className={cx('c accent')}>Отправить ещё раз</span></button>}
              <button type="button" disabled={busy !== null} onClick={other}><span className={cx('c t2')}>Другая почта</span></button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
