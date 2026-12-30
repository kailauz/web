import { useEffect, useRef, useState } from 'react';
import { number } from '../../lib/admin/labels';
import styles from '../../styles/Admin.module.css';

/** Class names of the admin stylesheet: cx('btn white') → the hashed names. */
export const cx = (...names) => names.filter(Boolean).join(' ').split(' ').map((name) => styles[name] || '').join(' ').trim();

const PATHS = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z',
  chat: 'M4 5h16v11H9l-5 4z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  flag: 'M6 21V4h11l-2 4 2 4H6',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5',
  book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',
  gauge: 'M4 18a8 8 0 1 1 16 0M12 18l4-6',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  team: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c.6-3.5 3-5 6-5s5.4 1.5 6 5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 15.5c1.7.7 2.7 2.2 3 4.5',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  clip: 'M19 11l-7.5 7.5a4.5 4.5 0 0 1-6.4-6.4L13 4.3a3 3 0 0 1 4.3 4.3l-7.7 7.7a1.5 1.5 0 0 1-2.2-2.2L14 7.5',
  minus: 'M6 12h12',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  close: 'M6 6l12 12M18 6L6 18',
};
export function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: 'none' }}>
      <path d={PATHS[name]} />
    </svg>
  );
}

const PALETTE = [['#E9DDF2', '#59416B'], ['#F3DEE1', '#783D50'], ['#DDEAF0', '#315567'], ['#F3E6C8', '#684A28'], ['#DDE9DA', '#36553E'], ['#F4DED2', '#71483A']];
/** The colour follows the name, so a person looks the same on every screen. */
export function Avatar({ name, size }) {
  const [background, color] = PALETTE[[...name].reduce((sum, letter) => (sum * 31 + letter.codePointAt(0)) % 9973, 7) % PALETTE.length];
  return <span className={cx('avatar', size)} style={{ background, color }} aria-hidden="true">{name[0].toUpperCase()}</span>;
}

export function Cover({ src, width, empty }) {
  const [broken, setBroken] = useState(null);
  const size = typeof width === 'number' ? { width, height: width * 1.5 } : { width, aspectRatio: '2 / 3' };
  if (!src || broken === src) return <span className={cx('cover', empty && 'words')} style={size}>{empty}</span>;
  return <img className={cx('cover')} src={src} alt="" loading="lazy" style={size} onError={() => setBroken(src)} />;
}

export const Badge = ({ tone = 'quiet', children }) => <span className={cx('badge', tone)}>{children}</span>;
/** While `busy` the wagon runs in the button's own place, so nothing moves. */
export const Button = ({ look, busy, disabled, children, ...rest }) => (
  <button type="button" className={cx('btn', look, busy && 'busy')} disabled={busy || disabled} aria-busy={busy || undefined} {...rest}><span>{children}</span>{busy && <i><Rails width={176} /></i>}</button>
);

export function Chips({ items, value, onChange, wide, bare, children }) {
  const chips = items.map(([id, label, count]) => (
    <button key={id} type="button" className={cx('chip', id === value && 'on')} aria-pressed={id === value} onClick={() => onChange(id)}>
      {label}{count === undefined ? '' : ` · ${count}`}
    </button>
  ));
  return bare ? <div className={cx('line')}>{chips}</div> : <div className={cx('chips', wide && 'wide')}>{chips}{children}</div>;
}

export function Select({ value, onChange, options, label, look, style }) {
  return (
    <select className={cx('select', look)} style={style} aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
    </select>
  );
}
export const Field = ({ label, children }) => <label className={cx('field')}><span>{label}</span>{children}</label>;
export function Input({ value, onChange, rows, look, ...rest }) {
  const props = { className: cx('input', look), value: value ?? '', onChange: (event) => onChange(event.target.value), ...rest };
  return rows ? <textarea rows={rows} {...props} /> : <input {...props} />;
}
export function Switch({ on, onChange, label, disabled }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={cx('switch', on && 'on')} disabled={disabled} onClick={() => onChange(!on)} />;
}
/** While `busy` the wagon runs where the switch stands. */
export const SwitchRow = ({ label, on, busy, onChange }) => <div className={cx('switchRow')}><span>{label}</span>{busy ? <Rails width={88} /> : <Switch label={label} on={on} onChange={onChange} />}</div>;
export function Check({ state, onChange, label }) {
  return (
    <button type="button" role="checkbox" aria-checked={state === 'some' ? 'mixed' : Boolean(state)} aria-label={label} className={cx('check', state && 'on')} onClick={(event) => { event.stopPropagation(); onChange(); }}>
      {state === 'some' ? <i /> : state ? <Icon name="check" size={14} /> : null}
    </button>
  );
}
export function Choice({ on, title, text, onChoose }) {
  return (
    <button type="button" role="radio" aria-checked={on} className={cx('choice', on && 'on')} onClick={onChoose}>
      <span className={cx('radio')} />
      <span><p className={cx('b')}>{title}</p><p className={cx('s t2')} style={{ marginTop: 4 }}>{text}</p></span>
    </button>
  );
}

export const Pairs = ({ items }) => <div>{items.map(([key, value], index) => <div key={index} className={cx('kv')}><span>{key}</span><span>{value}</span></div>)}</div>;
export function Meter({ item: [name, value, percent] }) {
  return (
    <div className={cx('meter')}>
      <div className={cx('kv')} style={{ padding: 0 }}><span style={{ color: 'inherit' }}>{name}</span><span className={cx('t2')}>{value}</span></div>
      {percent !== null && <div className={cx('bar')}><i className={cx(percent >= 80 && 'full')} style={{ width: `${percent}%` }} /></div>}
    </div>
  );
}
/** A number with its word under it. */
export const Small = ({ count, text }) => <div className={cx('card')} style={{ padding: '14px 16px' }}><p className={cx('h')}>{number(count ?? 0)}</p><p className={cx('s t3')} style={{ marginTop: 2 }}>{text}</p></div>;
export const Event = ({ title, text, at }) => (
  <div className={cx('event')}>
    <div style={{ minWidth: 0 }}><p className={cx('nw')}>{title}</p>{text && <p className={cx('s t3 nw')} style={{ marginTop: 2 }}>{text}</p>}</div>
    <span className={cx('s t3')}>{at}</span>
  </div>
);
export const Person = ({ name, note }) => (
  <div className={cx('line')} style={{ gap: 12 }}>
    <Avatar name={name} />
    <div style={{ minWidth: 0 }}><p className={cx('b nw')}>{name}</p>{note && <p className={cx('s t3 nw')}>{note}</p>}</div>
  </div>
);

export function Drawer({ title, wide, pair, onClose, footer, children }) {
  const box = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement;
    box.current.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') close.current();
      if (event.key !== 'Tab') return;
      const items = [...box.current.querySelectorAll('button:not(:disabled), input, select, textarea')];
      const edge = event.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge || !box.current.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? items[items.length - 1] : items[0])?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); before?.focus?.(); };
  }, []);
  return (
    <>
      <div className={cx('dim')} onClick={onClose} />
      <section ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={cx('drawer', wide && 'wide')} style={{ outline: 0 }}>
        <div className={cx('drawerHead')}><h2 className={cx('h')}>{title}</h2><button type="button" className={cx('t2')} aria-label="Закрыть" onClick={onClose}><Icon name="close" size={22} /></button></div>
        <div className={cx('drawerBody')}>{children}</div>
        {footer && <div className={cx('drawerFoot', pair && 'pair')}>{footer}</div>}
      </section>
    </>
  );
}

const INK = '#26221F';
const Sleepers = ({ from, count }) => Array.from({ length: count }, (_, i) => <rect key={i} x={from + i * 20} y="57" width="8" height="5" rx="1.5" fill="#D8D1C9" stroke={INK} strokeWidth="2" />);
function Cart({ delay, full }) {
  return (
    <g className={full ? cx('cart') : undefined} style={full ? { animationDelay: delay } : undefined} transform={full ? undefined : 'translate(323 0)'}>
      {full && (
        <g className={cx('load')} stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
          <rect x="6" y="14" width="10" height="20" rx="2" fill="#D9C6EA" /><rect x="17" y="10" width="11" height="24" rx="2" fill="#F0D0D7" />
          <rect x="29" y="16" width="10" height="18" rx="2" fill="#DDE3D4" /><rect x="40" y="12" width="9" height="22" rx="2" fill="#F4E0A6" />
        </g>
      )}
      <path d="M2 32h52l-5 16H7z" fill="#D9C6EA" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <line x1="12" y1="38" x2="44" y2="38" stroke="#A48DB8" strokeWidth="2.5" strokeLinecap="round" />
      {[16, 40].map((x) => <g key={x} className={full ? cx('wheel') : undefined}><circle cx={x} cy="51" r="5" fill="#FFFDF8" stroke={INK} strokeWidth="2.5" /><line x1={x} y1="47" x2={x} y2="55" stroke={INK} strokeWidth="1.8" /></g>)}
    </g>
  );
}
export const Rails = ({ width }) => (
  <svg width={width} height={(width * 72) / 702} viewBox="0 0 702 72" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
    <Sleepers from={6} count={34} /><line x1="0" y1="57" x2="702" y2="57" stroke={INK} strokeWidth="2.5" />
    {['0s', '-2.6s', '-5.2s'].map((delay) => <Cart key={delay} delay={delay} full />)}
  </svg>
);
/** The wagons of the app: running ones while something loads, an empty one where there is nothing. */
export const Loading = () => <div className={cx('state')} role="status" aria-label="Загрузка"><div className={cx('rails')}><Rails width={390} /></div></div>;
/** The plug of the app out of its socket: something did not load. A press on it asks again. */
export function Fail({ onRetry }) {
  const [busy, setBusy] = useState(false);
  const retry = async () => { setBusy(true); await onRetry(); setBusy(false); };
  if (busy) return <Loading />;
  const cord = 'M80 160 C 96 160, 104 152, 118 152 C 142 152, 146 126, 128 126 C 110 126, 112 156, 140 156 L 180 156';
  return (
    <div className={cx('state')} role="alert">
      <button type="button" aria-label="Попробовать снова" onClick={retry}>
        <svg width="96" height="34" viewBox="104 112 190 66" aria-hidden="true" style={{ display: 'block' }}>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={cord} stroke={INK} strokeWidth="10" /><path d={cord} stroke="#7A6690" strokeWidth="5" /></g>
          <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
            <rect x="214" y="147" width="20" height="6" rx="3" fill="#D8D1C9" /><rect x="214" y="159" width="20" height="6" rx="3" fill="#D8D1C9" /><rect x="178" y="140" width="38" height="32" rx="8" fill="#D9C6EA" />
            <rect x="246" y="112" width="40" height="56" rx="10" fill="#FFFDF8" /><circle cx="266" cy="146" r="13" fill="#F4EEE5" />
          </g>
          {[190, 197, 204].map((x) => <line key={x} x1={x} y1="148" x2={x} y2="164" stroke="#A48DB8" strokeWidth="2.5" strokeLinecap="round" />)}
          {[139, 149].map((y) => <rect key={y} x="262" y={y} width="8" height="4" rx="2" fill={INK} />)}
        </svg>
      </button>
      <p className={cx('b')} style={{ marginTop: 4 }}>Не получилось</p><p className={cx('s t2')}>Нажмите на вилку — попробуем снова</p>
    </div>
  );
}
/** What stands in the place of the numbers until they came; null when they are here. */
export const waitingFor = (known, retry) => (!known ? <Loading /> : known.problem ? <Fail onRetry={retry} /> : null);
/** What each button on the page does, or what a decision changes. */
export const Will = ({ title = 'Что произойдёт', items }) => (
  <div className={cx('card will')}><p className={cx('b')} style={{ marginBottom: 5 }}>{title}</p>{items.map(([key, text]) => <div key={key}><span className={cx('b')}>{key}</span><span className={cx('t2')}>{text}</span></div>)}</div>
);
export const Empty = ({ text = 'Здесь пока пусто' }) => (
  <div className={cx('state')}>
    <svg width="86.67" height="40" viewBox="273 0 156 72" aria-hidden="true"><Sleepers from={286} count={7} /><line x1="273" y1="57" x2="429" y2="57" stroke={INK} strokeWidth="2.5" /><Cart /></svg>
    <p className={cx('b')}>{text}</p>
  </div>
);
