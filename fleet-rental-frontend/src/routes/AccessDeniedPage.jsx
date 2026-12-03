import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import { useAuth } from '../hooks/useAuth';
import styles from './ErrorPages.module.css';

export default function AccessDeniedPage() {
  const navigate = useNavigate();
  const { homeRoute } = useAuth();

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <div className={styles.code}>403</div>
        <h1 className={styles.title}>Access denied</h1>
        <p className={styles.description}>
          Your current role does not have permission to view this section.
        </p>
        <div className={styles.actions}>
          <Button onClick={() => navigate(homeRoute)}>Return to workspace</Button>
        </div>
      </section>
    </main>
  );
}
