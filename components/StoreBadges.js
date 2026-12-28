import styles from '../styles/Landing.module.css';

const STORES = [
  { name: 'App Store', paths: [['#fff', 'M16.4 12.8c0-2.4 2-3.5 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9s-1.9-.9-3.1-.8c-1.6 0-3.1.9-3.9 2.4-1.7 2.9-.4 7.2 1.2 9.5.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.1-1.2 2.9-2.3.9-1.3 1.3-2.6 1.3-2.7 0 0-2.6-1-2.6-3.9zM14 5.7c.7-.8 1.1-1.9 1-3-1 0-2.1.6-2.8 1.4-.6.7-1.1 1.8-1 2.9 1.1.1 2.2-.5 2.8-1.3z']] },
  { name: 'Google Play', paths: [
    ['#EA4335', 'M4.1 2.1 13.3 11.5 16.2 8.7 5.3 2.3c-.4-.3-.9-.3-1.2-.2z'],
    ['#FBBC04', 'M16.2 8.7 13.3 11.5v1l2.9 2.8 3.7-2.1c1-.6 1-1.7 0-2.3z'],
    ['#34A853', 'M4.1 21.9c.3.1.8.1 1.2-.2l10.9-6.4-2.9-2.8z'],
    ['#4285F4', 'M4.1 2.1c-.3.2-.5.6-.5 1.2v17.4c0 .6.2 1 .5 1.2l9.2-9.4v-1z'],
  ] },
];

/** The stores the app is coming to. They become links on the day of the release. */
export default function StoreBadges({ soon }) {
  return (
    <div className={styles.badges}>
      {STORES.map(({ name, paths }) => (
        <div className={`${styles.badge} ${name === 'Google Play' ? styles.google : ''}`} key={name}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{paths.map(([fill, d]) => <path key={fill} fill={fill} d={d} />)}</svg>
          <span><i>{soon}</i> <b>{name}</b></span>
        </div>
      ))}
    </div>
  );
}
