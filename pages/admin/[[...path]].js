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
import { Shell } from '../../components/admin/Shell';
import SignIn from '../../components/admin/SignIn';
import Team from '../../components/admin/Team';
import Today from '../../components/admin/Today';
import { Loading, cx } from '../../components/admin/ui';
import { SIGNED_OUT, api } from '../../lib/admin/api';
import { AdminProvider, loadAdmin } from '../../lib/admin/store';

const manrope = Manrope({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '600', '700'], variable: '--font-manrope', display: 'swap' });
const literata = Literata({ subsets: ['latin', 'cyrillic'], weight: '400', variable: '--font-literata', display: 'swap' });

const SECTIONS = { '': Today, inbox: Inbox, check: CheckBooks, reports: Reports, readers: Readers, books: Books, service: Service, log: Log, team: Team };

export function getServerSideProps({ params }) {
  const [section = ''] = params.path || [];
  if (!Object.hasOwn(SECTIONS, section)) return { notFound: true };
  return { props: {} };
}

export default function Admin() {
  const router = useRouter();
  // undefined: not known yet, null: signed out.
  const [start, setStart] = useState(undefined);
  const enter = useCallback(async () => setStart(await loadAdmin()), []);
  useEffect(() => {
    const leave = () => setStart(null);
    window.addEventListener(SIGNED_OUT, leave);
    enter().catch(leave);
    return () => window.removeEventListener(SIGNED_OUT, leave);
  }, [enter]);
  const open = useCallback((path) => router.push(`/admin/${path}`.replace(/\/$/, ''), undefined, { shallow: true }), [router]);
  const signOut = async () => { setStart(undefined); await api('POST', 'auth/sign-out').catch(() => undefined); setStart(null); };
  const path = router.query.path || [''];
  const Section = SECTIONS[path[0]] || Today;
  return (
    <div className={`${cx('root')} ${manrope.variable} ${literata.variable}`}>
      <Head><title>Kailauz · команда</title><meta name="robots" content="noindex, nofollow" /><meta name="viewport" content="width=1180" /></Head>
      {start === undefined && <div className={cx('gate')}><Loading /></div>}
      {start === null && <SignIn onDone={enter} />}
      {start && <AdminProvider start={start}><Shell section={path[0]} onSignOut={signOut}><Section path={path} open={open} /></Shell></AdminProvider>}
    </div>
  );
}
