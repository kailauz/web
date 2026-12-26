import { Analytics } from '@vercel/analytics/next';
import '../styles/globals.css';

export default function App({ Component, pageProps, router }) {
  return (
    <>
      <Component {...pageProps} />
      {/* The team's pages carry reader ids in their addresses, so they are not measured. */}
      {!router.pathname.startsWith('/admin') && <Analytics />}
    </>
  );
}
