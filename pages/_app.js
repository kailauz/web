import { Analytics } from '@vercel/analytics/next';
import '../styles/globals.css';

export default function App({ Component, pageProps, router }) {
  return (
    <>
      <Component {...pageProps} />
      {/* The team's pages carry reader ids in their addresses, a club's page its invitation, so they are not measured. */}
      {!/^\/admin|\/club\//.test(router.pathname) && <Analytics />}
    </>
  );
}
