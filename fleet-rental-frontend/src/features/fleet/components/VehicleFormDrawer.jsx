import { useState } from 'react';
import Button from '../../../components/Button';
import Drawer from '../../../components/Drawer';
import FormField from '../../../components/FormField';
import Input from '../../../components/Input';
import Select from '../../../components/Select';
import { useToast } from '../../../hooks/useToast';
import { extractFieldErrors } from '../../../services/api';
import { getErrorMessage } from '../../../utils/errors';
import { isRequired } from '../../../utils/validators';
import { createVehicle, updateVehicle } from '../fleetService';
import styles from './VehicleFormDrawer.module.css';

const CATEGORY_OPTIONS = [
  { value: 'SEDAN', label: 'Sedan' },
  { value: 'SUV', label: 'SUV' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'LUXURY', label: 'Luxury' },
];

const STATUS_OPTIONS = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'INACTIVE', label: 'Inactive' },
];

const BRANCH_SUGGESTIONS = [
  'Mumbai',
  'Bengaluru',
  'Kochi',
  'Chennai',
  'Delhi',
  'Hyderabad',
];

function buildInitialForm(vehicle, defaultBranch = 'Mumbai') {
  if (vehicle) {
    return {
      registration_number: vehicle.registration_number || '',
      model_name: vehicle.model_name || '',
      category: String(vehicle.category || 'SEDAN').toUpperCase(),
      branch_name: vehicle.branch_name || defaultBranch,
      daily_rate: String(vehicle.daily_rate || ''),
      status: String(vehicle.status || 'AVAILABLE').toUpperCase(),
    };
  }
  return {
    registration_number: '',
    model_name: '',
    category: 'SEDAN',
    branch_name: defaultBranch || 'Mumbai',
    daily_rate: '',
    status: 'AVAILABLE',
  };
}

function VehicleFormBody({
  vehicle,
  defaultBranch,
  lockBranch = false,
  onClose,
  onSaved,
}) {
  const { showToast } = useToast();
  const isEdit = Boolean(vehicle);

  const [form, setForm] = useState(() => buildInitialForm(vehicle, defaultBranch));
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
    const rateNum = Number(form.daily_rate);
    const regClean = String(form.registration_number || '').trim();
    const nextErrors = {
      registration_number:
        regClean.length >= 6
          ? ''
          : 'Enter a valid vehicle registration number (e.g. MH01AB1234).',
      model_name: isRequired(form.model_name) ? '' : 'Model name is required.',
      category: isRequired(form.category) ? '' : 'Category is required.',
      branch_name: isRequired(form.branch_name) ? '' : 'Branch name is required.',
      daily_rate:
        Number.isFinite(rateNum) && rateNum > 0
          ? ''
          : 'Enter a valid daily rate greater than ₹0.',
      status: isRequired(form.status) ? '' : 'Status is required.',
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
        ? await updateVehicle(vehicle.id, form)
        : await createVehicle(form);

      showToast({
        type: 'success',
        title: isEdit ? 'Vehicle updated' : 'Vehicle added',
        message: `${saved.model_name} (${saved.registration_number})`,
      });
      onSaved?.(saved);
      onClose?.();
    } catch (err) {
      const fieldErrs = extractFieldErrors(err);
      if (Object.keys(fieldErrs).length > 0) {
        setErrors((prev) => ({ ...prev, ...fieldErrs }));
      }
      if (err.error_code === 'DUPLICATE_REGISTRATION' || err.code === 'DUPLICATE_REGISTRATION') {
        setErrors((prev) => ({
          ...prev,
          registration_number: getErrorMessage(err),
        }));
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
      title={isEdit ? 'Edit vehicle' : 'Add vehicle'}
      subtitle={
        isEdit
          ? `Updating ${vehicle.registration_number}`
          : 'Register a new vehicle into a branch fleet.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="vehicle-form" loading={saving}>
            {isEdit ? 'Save changes' : 'Add vehicle'}
          </Button>
        </>
      }
    >
      <form id="vehicle-form" className={styles.form} onSubmit={handleSubmit} noValidate>
        {serverError && (
          <div className={styles.bannerError} role="alert">
            {serverError}
          </div>
        )}

        <FormField
          label="Registration number"
          htmlFor="veh-reg"
          required
          error={errors.registration_number}
          hint="Example: MH01AB1234 or KL-07-AB-1234"
        >
          <Input
            id="veh-reg"
            mono
            placeholder="MH01AB1234"
            value={form.registration_number}
            invalid={Boolean(errors.registration_number)}
            onChange={(e) =>
              updateField('registration_number', e.target.value.toUpperCase())
            }
          />
        </FormField>

        <FormField
          label="Model name"
          htmlFor="veh-model"
          required
          error={errors.model_name}
        >
          <Input
            id="veh-model"
            placeholder="Toyota Innova Crysta"
            value={form.model_name}
            invalid={Boolean(errors.model_name)}
            onChange={(e) => updateField('model_name', e.target.value)}
          />
        </FormField>

        <div className={styles.row}>
          <FormField
            label="Category"
            htmlFor="veh-category"
            required
            error={errors.category}
          >
            <Select
              id="veh-category"
              options={CATEGORY_OPTIONS}
              value={form.category}
              invalid={Boolean(errors.category)}
              onChange={(e) => updateField('category', e.target.value)}
            />
          </FormField>

          <FormField
            label="Branch name"
            htmlFor="veh-branch"
            required={!lockBranch}
            error={errors.branch_name}
            hint={lockBranch ? 'Locked to your assigned branch.' : ''}
          >
            <Input
              id="veh-branch"
              list="vehicle-branch-list"
              placeholder="Mumbai"
              value={form.branch_name}
              disabled={lockBranch}
              invalid={Boolean(errors.branch_name)}
              onChange={(e) => updateField('branch_name', e.target.value)}
            />
          </FormField>
        </div>

        <datalist id="vehicle-branch-list">
          {BRANCH_SUGGESTIONS.map((b) => (
            <option key={b} value={b} />
          ))}
        </datalist>

        <div className={styles.row}>
          <FormField
            label="Daily rate (₹)"
            htmlFor="veh-rate"
            required
            error={errors.daily_rate}
          >
            <Input
              id="veh-rate"
              type="number"
              min="1"
              step="50"
              placeholder="3500"
              value={form.daily_rate}
              invalid={Boolean(errors.daily_rate)}
              onChange={(e) => updateField('daily_rate', e.target.value)}
            />
          </FormField>

          <FormField label="Status" htmlFor="veh-status" required error={errors.status}>
            <Select
              id="veh-status"
              options={STATUS_OPTIONS}
              value={form.status}
              invalid={Boolean(errors.status)}
              onChange={(e) => updateField('status', e.target.value)}
            />
          </FormField>
        </div>
      </form>
    </Drawer>
  );
}

export default function VehicleFormDrawer({
  open,
  vehicle = null,
  defaultBranch = 'Mumbai',
  lockBranch = false,
  onClose,
  onSaved,
}) {
  if (!open) return null;
  return (
    <VehicleFormBody
      key={vehicle ? vehicle.id : 'new'}
      vehicle={vehicle}
      defaultBranch={defaultBranch}
      lockBranch={lockBranch}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}
