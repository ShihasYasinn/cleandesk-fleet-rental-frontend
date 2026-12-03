import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../../../components/Button';
import FormField from '../../../components/FormField';
import Input from '../../../components/Input';
import Select from '../../../components/Select';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../hooks/useToast';
import { extractFieldErrors } from '../../../services/api';
import { getErrorMessage } from '../../../utils/errors';
import { isRequired, validateEmail, validatePassword } from '../../../utils/validators';
import { registerUser } from '../authService';
import styles from './AuthPages.module.css';

const ROLE_OPTIONS = [
  { value: 'BOOKING COORDINATOR', label: 'Booking Coordinator' },
  { value: 'BRANCH MANAGER', label: 'Branch Manager' },
];

const BRANCH_SUGGESTIONS = [
  'Mumbai',
  'Bengaluru',
  'Delhi',
  'Kochi',
  'Chennai',
  'Hyderabad',
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { loginSession } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'BOOKING COORDINATOR',
    branch_name: 'Mumbai',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({
    name: '',
    email: '',
    role: '',
    branch_name: '',
    password: '',
    confirmPassword: '',
  });
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (serverError) setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const passwordErr = validatePassword(form.password, 6);
    const confirmErr = !isRequired(form.confirmPassword)
      ? 'Please confirm your password.'
      : form.confirmPassword !== form.password
        ? 'Passwords do not match.'
        : '';

    const nextErrors = {
      name: isRequired(form.name) ? '' : 'Full name is required.',
      email: validateEmail(form.email),
      role: isRequired(form.role) ? '' : 'Role is required.',
      branch_name: isRequired(form.branch_name) ? '' : 'Branch name is required.',
      password: passwordErr,
      confirmPassword: confirmErr,
    };
    setErrors(nextErrors);
    setServerError('');

    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      const result = await registerUser({
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        branch_name: form.branch_name.trim(),
        password: form.password,
      });

      if (result?.access && result?.user) {
        loginSession(result);
        showToast({
          type: 'success',
          title: 'Account created successfully',
          message: `Signed in as ${result.user.name} (${result.user.branch_name}).`,
        });
        const target =
          result.user.is_superuser === true
            ? '/superadmin'
            : result.user.role === 'MANAGER'
              ? '/manager'
              : '/coordinator';
        navigate(target, { replace: true });
      } else {
        showToast({
          type: 'success',
          title: 'Account created successfully',
          message: 'Please sign in with your credentials.',
        });
        navigate('/login', { replace: true });
      }
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrs }));
      }
      const msg = getErrorMessage(err, 'Unable to register.');
      setServerError(msg);
      showToast({
        type: 'error',
        title: 'Registration failed',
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
            <h1 className={styles.title}>Create an account</h1>
            <p className={styles.subtitle}>
              Register a Branch Manager or Booking Coordinator account.
            </p>
          </div>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            {serverError && (
              <div className={styles.serverError} role="alert">
                {serverError}
              </div>
            )}

            <FormField label="Full name" htmlFor="reg-name" required error={errors.name}>
              <Input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="Amit Coordinator"
                value={form.name}
                invalid={Boolean(errors.name)}
                onChange={(e) => updateField('name', e.target.value)}
              />
            </FormField>

            <FormField label="Email address" htmlFor="reg-email" required error={errors.email}>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="amit.coord@cleandesk.com"
                value={form.email}
                invalid={Boolean(errors.email)}
                onChange={(e) => updateField('email', e.target.value)}
              />
            </FormField>

            <FormField label="Role" htmlFor="reg-role" required error={errors.role}>
              <Select
                id="reg-role"
                options={ROLE_OPTIONS}
                value={form.role}
                invalid={Boolean(errors.role)}
                onChange={(e) => updateField('role', e.target.value)}
              />
            </FormField>

            <FormField
              label="Branch"
              htmlFor="reg-branch"
              required
              error={errors.branch_name}
            >
              <Input
                id="reg-branch"
                list="register-branch-list"
                placeholder="Mumbai"
                value={form.branch_name}
                invalid={Boolean(errors.branch_name)}
                onChange={(e) => updateField('branch_name', e.target.value)}
              />
            </FormField>

            <datalist id="register-branch-list">
              {BRANCH_SUGGESTIONS.map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>

            <FormField
              label="Password"
              htmlFor="reg-password"
              required
              error={errors.password}
              hint="Minimum 6 characters."
            >
              <Input
                id="reg-password"
                type="password"
                autoComplete="new-password"
                placeholder="Password@123"
                value={form.password}
                invalid={Boolean(errors.password)}
                onChange={(e) => updateField('password', e.target.value)}
              />
            </FormField>

            <FormField
              label="Confirm password"
              htmlFor="reg-confirm-password"
              required
              error={errors.confirmPassword}
            >
              <Input
                id="reg-confirm-password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                invalid={Boolean(errors.confirmPassword)}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
              />
            </FormField>

            <Button type="submit" fullWidth loading={submitting}>
              Create account
            </Button>
          </form>

          <div className={styles.footerLink}>
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
