import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import { useAuth } from '../hooks/useAuth';
import styles from './ErrorPages.module.css';

export default function NotFoundPage() {
  const navigate = useNavigate();
  const { homeRoute } = useAuth();

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <div className={styles.code}>404</div>
        <h1 className={styles.title}>Page not found</h1>
        <p className={styles.description}>
          The page you requested does not exist or may have moved.
        </p>
        <div className={styles.actions}>
          <Button onClick={() => navigate(homeRoute)}>Go to workspace</Button>
          <Button variant="secondary" onClick={() => navigate(-1)}>
            Go back
          </Button>
        </div>
      </section>
    </main>
  );
}
