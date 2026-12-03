import { useEffect, useState } from 'react';
import Button from '../../../components/Button';
import Modal from '../../../components/Modal';
import { Skeleton } from '../../../components/Skeleton';
import StatusBadge from '../../../components/StatusBadge';
import { getErrorMessage } from '../../../utils/errors';
import { formatCurrency, formatDateTime } from '../../../utils/format';
import { getVehicleById } from '../../fleet/fleetService';
import styles from './VehicleDetailModal.module.css';

export default function VehicleDetailModal({
  open,
  vehicleId,
  onClose,
  onEdit,
}) {
  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !vehicleId) return undefined;
    let active = true;

    getVehicleById(vehicleId)
      .then((data) => {
        if (!active) return;
        setVehicle(data);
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
  }, [open, vehicleId]);

  if (!open) return null;

  return (
    <Modal
      open={open}
      title={vehicle ? vehicle.model_name : 'Vehicle details'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          {vehicle && onEdit && (
            <Button
              onClick={() => {
                onClose?.();
                onEdit(vehicle);
              }}
            >
              Edit vehicle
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
      ) : vehicle ? (
        <dl className={styles.list}>
          <div className={styles.row}>
            <dt className={styles.label}>Vehicle ID</dt>
            <dd className={`${styles.value} ${styles.mono}`}>#{vehicle.id}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Registration</dt>
            <dd className={`${styles.value} ${styles.mono}`}>
              {vehicle.registration_number}
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Branch</dt>
            <dd className={styles.value}>{vehicle.branch_name}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Category</dt>
            <dd className={styles.value}>{vehicle.category}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Daily rate</dt>
            <dd className={styles.value}>{formatCurrency(vehicle.daily_rate)}</dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <StatusBadge status={vehicle.status} />
            </dd>
          </div>
          <div className={styles.row}>
            <dt className={styles.label}>Created</dt>
            <dd className={styles.value}>{formatDateTime(vehicle.created_at)}</dd>
          </div>
        </dl>
      ) : null}
    </Modal>
  );
}
