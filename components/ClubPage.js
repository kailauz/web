import styles from '../styles/LinkPage.module.css';
import LinkPage from './LinkPage';
import PageActions from './PageActions';

const copy = {
  ru: {
    after: 'После установки откройте клуб отсюда',
    club: 'Книжный клуб', people: { one: 'участник', few: 'участника', many: 'участников', other: 'участника' },
    dead: 'Ссылка больше не действует', deadHint: 'Попросите у ведущего новую',
  },
  en: {
    after: 'Once installed, open the club from here',
    club: 'Book club', people: { one: 'member', other: 'members' },
    dead: 'This link no longer works', deadHint: 'Ask a leader for a new one',
  },
};

/** Where a link to a club leads without the app (boards `club-site` and `club-site-android`). */
export default function ClubPage({ lang, code, club, dead, stores }) {
  const t = copy[lang];
  // When the API does not answer, the club is still there: the app opens it.
  const name = club ? club.name : dead ? t.dead : t.club;

  return (
    <LinkPage lang={lang} tone={dead ? 'dead' : 'club'} path={`/club/${code}`} title={`${name} — Kailauz`} description={club ? club.description : dead ? t.deadHint : undefined}
      actions={<PageActions lang={lang} stores={stores} open={dead ? null : `kailauz://club/${code}`} after={t.after} />}>
      {club?.cover_url ? <img className={styles.cover} src={club.cover_url} alt="" width="180" height="270" /> : null}
      <h1>{name}</h1>
      {dead ? <p>{t.deadHint}</p> : null}
      {club?.description ? <p className={styles.about}>{club.description}</p> : null}
      {club ? <p className={styles.strong}>{t.club} · {club.people} {t.people[new Intl.PluralRules(lang).select(club.people)]}</p> : null}
    </LinkPage>
  );
}
