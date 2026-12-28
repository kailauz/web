import { postPageProps } from '../../../lib/postPage';

export { default } from '../../../components/ReviewPage';

export const getServerSideProps = postPageProps('review', 'en');
