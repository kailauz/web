import Head from 'next/head';
import { Literata, Manrope } from 'next/font/google';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useState } from 'react';
import Books from '../../components/admin/Books';
import CheckBooks from '../../components/admin/CheckBooks';
import Inbox from '../../components/admin/Inbox';
import Log from '../../components/admin/Log';
import Readers from '../../components/admin/Readers';
import Reports from '../../components/admin/Reports';
import Service from '../../components/admin/Service';
import { Shell, Top } from '../../components/admin/Shell';
import SignIn from '../../components/admin/SignIn';
import Team from '../../components/admin/Team';
import Today from '../../components/admin/Today';
import { Fail, Loading, cx } from '../../components/admin/ui';
import { SIGNED_OUT, api } from '../../lib/admin/api';
import { SECTION } from '../../lib/admin/labels';
import { AdminProvider, loadAdmin, useAdmin } from '../../lib/admin/store';

const manrope = Manrope({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '600', '700'], variable: '--font-manrope', display: 'swap' });
const literata = Literata({ subsets: ['latin', 'cyrillic'], weight: '400', variable: '--font-literata', display: 'swap' });

const SECTIONS = { '': Today, inbox: Inbox, check: CheckBooks, reports: Reports, readers: Readers, books: Books, service: Service, log: Log, team: Team };
/** The lists a section cannot do without. */
const NEEDS = { '': ['tickets', 'readers', 'checks', 'reports'], inbox: ['tickets', 'templates', 'team'], check: ['checks', 'genres'], reports: ['reports'], readers: ['readers'], books: ['genres'], service: [], log: ['team'], team: ['team'] };

export function getServerSideProps({ params }) {
  const [section = ''] = params.path || [];
  if (!Object.hasOwn(SECTIONS, section)) return { notFound: true };
  return { props: {} };
}

/** A list that did not come closes only the sections that need it. */
function Section({ path, open }) {
  const { failed, reload } = useAdmin();
  const name = path[0], Page = SECTIONS[name] || Today;
  const missing = (NEEDS[name] || NEEDS['']).filter((list) => failed.includes(list));
  if (missing.length) return <><Top title={SECTION[name] || SECTION['']} /><Fail onRetry={() => reload(missing)} /></>;
  return <Page path={path} open={open} />;
}

export default function Admin() {
  const router = useRouter();
  // undefined: not known yet, null: signed out, false: the server did not answer.
  const [start, setStart] = useState(undefined);
  const enter = useCallback(async () => setStart(await loadAdmin()), []);
  const first = useCallback(() => enter().catch((error) => setStart(error.status === 401 ? null : false)), [enter]);
  useEffect(() => {
    const leave = () => setStart(null);
    window.addEventListener(SIGNED_OUT, leave);
    first();
    return () => window.removeEventListener(SIGNED_OUT, leave);
  }, [first]);
  const open = useCallback((path) => router.push(`/admin/${path}`.replace(/\/$/, ''), undefined, { shallow: true }), [router]);
  const signOut = async () => { setStart(undefined); await api('POST', 'auth/sign-out').catch(() => undefined); setStart(null); };
  const path = router.query.path || [''];
  return (
    <div className={`${cx('root')} ${manrope.variable} ${literata.variable}`}>
      <Head><title>Kailauz · команда</title><meta name="robots" content="noindex, nofollow" /><meta name="viewport" content="width=1180" /></Head>
      {start === undefined && <div className={cx('gate')}><Loading /></div>}
      {start === false && <div className={cx('gate')}><Fail onRetry={first} /></div>}
      {start === null && <SignIn onDone={enter} />}
      {start && <AdminProvider start={start}><Shell section={path[0]} onSignOut={signOut}><Section path={path} open={open} /></Shell></AdminProvider>}
    </div>
  );
}
