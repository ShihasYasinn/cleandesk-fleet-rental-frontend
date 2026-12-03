import { useState } from 'react';
import Button from '../../../components/Button';
import Drawer from '../../../components/Drawer';
import FormField from '../../../components/FormField';
import Input from '../../../components/Input';
import Select from '../../../components/Select';
import { useToast } from '../../../hooks/useToast';
import { extractFieldErrors } from '../../../services/api';
import { createUser, updateUser } from '../../../services/userService';
import { getErrorMessage } from '../../../utils/errors';
import { isRequired, validateEmail, validatePassword } from '../../../utils/validators';
import styles from './UserFormDrawer.module.css';

const ROLE_OPTIONS = [
  { value: 'MANAGER', label: 'Branch Manager' },
  { value: 'COORDINATOR', label: 'Booking Coordinator' },
];

const BRANCH_SUGGESTIONS = [
  'Mumbai',
  'Bengaluru',
  'Kochi',
  'Chennai',
  'Delhi',
  'Hyderabad',
  'HQ',
];

function buildInitialForm(user) {
  if (user) {
    return {
      name: user.name || '',
      email: user.email || '',
      role: user.role === 'MANAGER' ? 'MANAGER' : 'COORDINATOR',
      branch_name: user.branch_name || '',
      password: '',
      is_active: user.is_active !== false,
    };
  }
  return {
    name: '',
    email: '',
    role: 'MANAGER',
    branch_name: 'Mumbai',
    password: '',
    is_active: true,
  };
}

function UserFormBody({ user, onClose, onSaved }) {
  const { showToast } = useToast();
  const isEdit = Boolean(user);

  const [form, setForm] = useState(() => buildInitialForm(user));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (serverError) setServerError('');
  };

  const validate = () => {
    const nextErrors = {
      name: isRequired(form.name) ? '' : 'Name is required.',
      email: validateEmail(form.email),
      role: isRequired(form.role) ? '' : 'Role is required.',
      branch_name: isRequired(form.branch_name) ? '' : 'Branch name is required.',
      password:
        !isEdit || form.password.length > 0
          ? validatePassword(form.password, 6)
          : '',
    };
    setErrors(nextErrors);
    return !Object.values(nextErrors).some(Boolean);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSaving(true);
    setServerError('');
    try {
      const saved = isEdit
        ? await updateUser(user.id, form)
        : await createUser(form);

      showToast({
        type: 'success',
        title: isEdit ? 'User updated' : 'User created',
        message: `${saved.name} (${saved.branch_name})`,
      });
      onSaved?.(saved);
      onClose?.();
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrs }));
      }
      const msg = getErrorMessage(err);
      setServerError(msg);
      showToast({
        type: 'error',
        title: isEdit ? 'Update failed' : 'Create failed',
        message: msg,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      open
      onClose={saving ? undefined : onClose}
      title={isEdit ? 'Edit user' : 'Create user'}
      subtitle={
        isEdit
          ? `Updating account #${user.id} (${user.email})`
          : 'Provision a branch manager or booking coordinator account.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="user-crud-form" loading={saving}>
            {isEdit ? 'Save changes' : 'Create user'}
          </Button>
        </>
      }
    >
      <form id="user-crud-form" className={styles.form} onSubmit={handleSubmit} noValidate>
        {serverError && (
          <div className={styles.bannerError} role="alert">
            {serverError}
          </div>
        )}

        <FormField label="Full name" htmlFor="usr-name" required error={errors.name}>
          <Input
            id="usr-name"
            placeholder="Rahul Sharma"
            value={form.name}
            invalid={Boolean(errors.name)}
            onChange={(e) => updateField('name', e.target.value)}
          />
        </FormField>

        <FormField label="Email address" htmlFor="usr-email" required error={errors.email}>
          <Input
            id="usr-email"
            type="email"
            placeholder="rahul.manager@cleandesk.com"
            value={form.email}
            invalid={Boolean(errors.email)}
            onChange={(e) => updateField('email', e.target.value)}
          />
        </FormField>

        <div className={styles.row}>
          <FormField label="Role" htmlFor="usr-role" required error={errors.role}>
            <Select
              id="usr-role"
              options={ROLE_OPTIONS}
              value={form.role}
              invalid={Boolean(errors.role)}
              onChange={(e) => updateField('role', e.target.value)}
            />
          </FormField>

          <FormField
            label="Branch name"
            htmlFor="usr-branch"
            required
            error={errors.branch_name}
          >
            <Input
              id="usr-branch"
              list="superadmin-branch-list"
              placeholder="Mumbai"
              value={form.branch_name}
              invalid={Boolean(errors.branch_name)}
              onChange={(e) => updateField('branch_name', e.target.value)}
            />
          </FormField>
        </div>

        <datalist id="superadmin-branch-list">
          {BRANCH_SUGGESTIONS.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>

        <FormField
          label={isEdit ? 'Reset password (optional)' : 'Password'}
          htmlFor="usr-password"
          required={!isEdit}
          error={errors.password}
          hint={
            isEdit
              ? 'Leave blank to keep the existing password.'
              : 'Minimum 6 characters.'
          }
        >
          <Input
            id="usr-password"
            type="password"
            autoComplete="new-password"
            placeholder={isEdit ? 'Leave blank to keep unchanged' : 'Password@123'}
            value={form.password}
            invalid={Boolean(errors.password)}
            onChange={(e) => updateField('password', e.target.value)}
          />
        </FormField>

        {isEdit && (
          <label className={styles.toggleField} htmlFor="usr-active">
            <div className={styles.toggleInfo}>
              <span className={styles.toggleTitle}>Account active</span>
              <span className={styles.toggleHint}>
                Inactive users cannot sign in to the portal.
              </span>
            </div>
            <input
              id="usr-active"
              type="checkbox"
              className={styles.checkbox}
              checked={form.is_active}
              onChange={(e) => updateField('is_active', e.target.checked)}
            />
          </label>
        )}
      </form>
    </Drawer>
  );
}

export default function UserFormDrawer({ open, user = null, onClose, onSaved }) {
  if (!open) return null;
  return (
    <UserFormBody
      key={user ? user.id : 'new-user'}
      user={user}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}
