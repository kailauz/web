import { clubPageProps } from '../../../lib/clubPage';

export { default } from '../../../components/ClubPage';

export const getServerSideProps = clubPageProps('en');
