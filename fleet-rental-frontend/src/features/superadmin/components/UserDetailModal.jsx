import { useEffect, useState } from 'react';
import Button from '../../../components/Button';
import Modal from '../../../components/Modal';
import { Skeleton } from '../../../components/Skeleton';
import StatusBadge from '../../../components/StatusBadge';
import { getUserById } from '../../../services/userService';
import { getErrorMessage } from '../../../utils/errors';
import { formatDateTime } from '../../../utils/format';
import styles from './UserDetailModal.module.css';

function formatRoleLabel(user) {
  if (!user) return '—';
  if (user.is_superuser) return 'Superadmin';
  return user.role === 'MANAGER' ? 'Branch Manager' : 'Booking Coordinator';
}

export default function UserDetailModal({
  open,
  userId,
  onClose,
  onEdit,
}) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !userId) return undefined;
    let active = true;

    getUserById(userId)
      .then((data) => {
        if (!active) return;
        setUser(data);
        setError('');
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, userId]);

  if (!open) return null;

  return (
    <Modal
      open={open}
      title={user ? user.name : 'User details'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {user && onEdit && (
            <Button
              onClick={() => {
                onClose?.();
                onEdit(user);
              }}
            >
              Edit user
            </Button>
          )}
        </>
      }
    >
      {loading ? (
        <div className={styles.list}>
          <Skeleton height={20} />
          <Skeleton height={20} />
          <Skeleton height={20} />
          <Skeleton height={20} />
        </div>
      ) : error ? (
        <div className={styles.errorBox} role="alert">
          {error}
        </div>
      ) : user ? (
        <dl className={styles.list}>
          <div className={styles.row}>
            <dt className={styles.label}>User ID</dt>
            <dd className={`${styles.value} ${styles.mono}`}>#{user.id}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Email</dt>
            <dd className={styles.value}>{user.email}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Role</dt>
            <dd className={styles.value}>{formatRoleLabel(user)}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Branch</dt>
            <dd className={styles.value}>{user.branch_name}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <StatusBadge status={user.is_active ? 'ACTIVE' : 'INACTIVE'} />
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Created</dt>
            <dd className={styles.value}>{formatDateTime(user.created_at)}</dd>
          </div>
        </dl>
      ) : null}
    </Modal>
  );
}
