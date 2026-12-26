import { useState } from 'react';
import { Check, cx } from './ui';

/** Which rows are picked. A row that a filter hides is no longer picked, so an action never touches what is not seen. */
export function usePicked(rows) {
  const [ids, setIds] = useState([]);
  const picked = ids.filter((id) => rows.some((row) => row.id === id));
  return {
    ids: picked,
    clear: () => setIds([]),
    all: () => setIds(rows.map((row) => row.id)),
    toggle: (id) => setIds((now) => (now.includes(id) ? now.filter((one) => one !== id) : [...now, id])),
  };
}

/** columns: [title, cell(row), className]. A click on a row opens it, the square picks it. */
export function PickTable({ rows, columns, picked, name, onOpen, footer }) {
  const every = picked.ids.length > 0 && picked.ids.length === rows.length;
  return (
    <>
      <table className={cx('table')}>
        <thead><tr><th className={cx('mark')}><Check label="Выбрать все" state={every ? true : picked.ids.length ? 'some' : false} onChange={every ? picked.clear : picked.all} /></th>{columns.map(([title, , look]) => <th key={title} className={cx(look)}>{title}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className={cx('pickable', picked.ids.includes(row.id) && 'on')} onClick={() => onOpen(row)}>
              <td className={cx('mark')}><Check label={`Выбрать: ${name(row)}`} state={picked.ids.includes(row.id)} onChange={() => picked.toggle(row.id)} /></td>
              {columns.map(([title, cell, look]) => <td key={title} className={cx(look)}>{cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={cx('s t3')} style={{ padding: '16px 24px' }}>{footer}</p>
    </>
  );
}
