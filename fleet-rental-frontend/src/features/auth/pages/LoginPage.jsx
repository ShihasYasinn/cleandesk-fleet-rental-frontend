import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../../components/Button';
import FormField from '../../../components/FormField';
import Input from '../../../components/Input';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../hooks/useToast';
import { extractFieldErrors } from '../../../services/api';
import { getErrorMessage } from '../../../utils/errors';
import { validateEmail, validatePassword } from '../../../utils/validators';
import { loginUser } from '../authService';
import styles from './AuthPages.module.css';

function resolvePostLoginRoute(user) {
  if (user?.is_superuser === true) return '/superadmin';
  if (user?.role === 'MANAGER') return '/manager';
  return '/coordinator';
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { loginSession } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({ email: '', password: '' });
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    setErrors({ email: emailError, password: passwordError });
    setServerError('');

    if (emailError || passwordError) return;

    setSubmitting(true);
    try {
      const result = await loginUser({ email, password });
      loginSession(result);
      showToast({
        type: 'success',
        title: 'Signed in',
        message: `${result.user.name} · ${result.user.branch_name}`,
      });
      navigate(resolvePostLoginRoute(result.user), { replace: true });
    } catch (err) {
      const apiFields = extractFieldErrors(err);
      if (Object.keys(apiFields).length > 0) {
        setErrors((prev) => ({
          ...prev,
          email: apiFields.email || prev.email,
          password: apiFields.password || prev.password,
        }));
      }
      const msg = getErrorMessage(err, 'Invalid email or password.');
      setServerError(msg);
      showToast({
        type: 'error',
        title: 'Sign in failed',
        message: msg,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.layout}>
      <section className={styles.brandPanel} aria-label="FleetOps overview">
        <div className={styles.wordmark}>
          <span className={styles.mark} aria-hidden="true">
            F
          </span>
          <span>FleetOps</span>
        </div>
        <p className={styles.brandHeadline}>
          Multi-branch fleet allocation, rental quotes, and booking operations in one workspace.
        </p>
        <div className={styles.brandMeta}>HQ · Mumbai · Bengaluru · Kochi · Chennai</div>
      </section>

      <main className={styles.formColumn}>
        <div className={styles.formCard}>
          <div className={styles.formHeader}>
            <h1 className={styles.title}>Sign in</h1>
            <p className={styles.subtitle}>
              Enter your account credentials to access your branch workspace.
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {serverError && (
              <div className={styles.serverError} role="alert">
                {serverError}
              </div>
            )}

            <FormField label="Email address" htmlFor="login-email" required error={errors.email}>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="admin@example.com"
                value={email}
                invalid={Boolean(errors.email)}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
              />
            </FormField>

            <FormField
              label="Password"
              htmlFor="login-password"
              required
              error={errors.password}
            >
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                placeholder="Minimum 6 characters"
                value={password}
                invalid={Boolean(errors.password)}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                }}
              />
            </FormField>

            <Button type="submit" fullWidth loading={submitting}>
              Sign in
            </Button>
          </form>

          <div className={styles.footerLink}>
            New to FleetOps? <Link to="/register">Create an account</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
