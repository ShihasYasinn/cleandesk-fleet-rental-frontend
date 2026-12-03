import { useEffect, useId, useState } from 'react';
import { AlertTriangle, Eye, Pencil, Plus, Trash2, Users } from 'lucide-react';
import Button from '../../../components/Button';
import ConfirmDialog from '../../../components/ConfirmDialog';
import EmptyState from '../../../components/EmptyState';
import Input from '../../../components/Input';
import Pagination from '../../../components/Pagination';
import SearchInput from '../../../components/SearchInput';
import Select from '../../../components/Select';
import { Skeleton } from '../../../components/Skeleton';
import StatusBadge from '../../../components/StatusBadge';
import Tooltip from '../../../components/Tooltip';
import { useAuth } from '../../../hooks/useAuth';
import { useToast } from '../../../hooks/useToast';
import { deleteUser, getUsers } from '../../../services/userService';
import { getErrorMessage } from '../../../utils/errors';
import { formatDate } from '../../../utils/format';
import UserDetailModal from './UserDetailModal';
import UserFormDrawer from './UserFormDrawer';
import styles from './UsersTab.module.css';

const ROLE_FILTER_OPTIONS = [
  { value: 'ALL', label: 'All roles' },
  { value: 'MANAGER', label: 'Branch Manager' },
  { value: 'COORDINATOR', label: 'Booking Coordinator' },
];

function getRolePillLabel(user) {
  if (user.is_superuser) return 'SUPERADMIN';
  return user.role === 'MANAGER' ? 'BRANCH MANAGER' : 'BOOKING COORDINATOR';
}

export default function UsersTab({ onUsersChanged }) {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const roleId = useId();
  const branchId = useId();

  const [filters, setFilters] = useState({
    search: '',
    role: 'ALL',
    branch_name: '',
    page: 1,
    page_size: 10,
  });
  const [reloadTick, setReloadTick] = useState(0);

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    total_items: 0,
    total_pages: 1,
    current_page: 1,
    page_size: 10,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [viewingUserId, setViewingUserId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      getUsers(filters)
        .then((res) => {
          if (!active) return;
          setUsers(res.items);
          setPagination(res.pagination);
          setError('');
          setLoading(false);
        })
        .catch((err) => {
          if (!active) return;
          setError(getErrorMessage(err));
          setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, reloadTick]);

  const updateFilters = (patch) => {
    setLoading(true);
    setError('');
    setFilters((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  };

  const triggerReload = () => {
    setLoading(true);
    setError('');
    setReloadTick((t) => t + 1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteUser(deleteTarget.id);
      showToast({
        type: 'success',
        title: 'User deleted',
        message: `${deleteTarget.name} was removed.`,
      });
      setDeleteTarget(null);
      triggerReload();
      onUsersChanged?.();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Unable to delete user',
        message: getErrorMessage(err),
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={styles.section}>
      <div className={styles.filterCard}>
        <div className={styles.filterGrid}>
          <div className={styles.field}>
            <span className={styles.fieldLabel}>Search name or email</span>
            <SearchInput
              value={filters.search}
              onChange={(search) => updateFilters({ search })}
              placeholder="Search Rahul or email…"
              ariaLabel="Search users by name or email"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor={roleId} className={styles.fieldLabel}>
              Role
            </label>
            <Select
              id={roleId}
              options={ROLE_FILTER_OPTIONS}
              value={filters.role}
              onChange={(e) => updateFilters({ role: e.target.value })}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor={branchId} className={styles.fieldLabel}>
              Branch
            </label>
            <Input
              id={branchId}
              placeholder="All branches"
              value={filters.branch_name}
              onChange={(e) => updateFilters({ branch_name: e.target.value })}
            />
          </div>

          <div className={styles.actionGroup}>
            <Button
              variant="secondary"
              onClick={() =>
                updateFilters({
                  search: '',
                  role: 'ALL',
                  branch_name: '',
                  page: 1,
                })
              }
            >
              Reset
            </Button>
            <Button
              icon={Plus}
              onClick={() => {
                setEditingUser(null);
                setFormOpen(true);
              }}
            >
              Create user
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <EmptyState
          icon={AlertTriangle}
          title="Could not load users"
          description={error}
          action={
            <Button variant="secondary" onClick={triggerReload}>
              Retry
            </Button>
          }
        />
      ) : (
        <div className={styles.tableCard}>
          {loading ? (
            <div className={styles.scrollWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.stickyCol}>User</th>
                    <th>Role</th>
                    <th>Branch</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th className={styles.numeric}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx}>
                      <td colSpan={6} className={styles.skeletonCell}>
                        <Skeleton height={24} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : users.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No users match these filters"
              description="Try clearing the search query, role, or branch filter."
            />
          ) : (
            <>
              <div className={styles.scrollWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th className={styles.stickyCol}>User</th>
                      <th>Role</th>
                      <th>Branch</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th className={styles.numeric}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((row) => {
                      const isSelf = currentUser && row.id === currentUser.id;
                      return (
                        <tr key={row.id}>
                          <td className={styles.stickyCol}>
                            <div className={styles.userName}>{row.name}</div>
                            <div className={styles.userEmail}>{row.email}</div>
                          </td>
                          <td>
                            <span
                              className={`${styles.rolePill} ${
                                row.is_superuser ? styles.roleSuper : ''
                              }`.trim()}
                            >
                              {getRolePillLabel(row)}
                            </span>
                          </td>
                          <td>
                            <span className={styles.branchTag}>
                              {row.branch_name || '—'}
                            </span>
                          </td>
                          <td>
                            <StatusBadge
                              status={row.is_active ? 'ACTIVE' : 'INACTIVE'}
                            />
                          </td>
                          <td>{formatDate(row.created_at)}</td>
                          <td className={styles.numeric}>
                            <div className={styles.rowActions}>
                              <Button
                                variant="ghost"
                                size="sm"
                                icon={Eye}
                                onClick={() => setViewingUserId(row.id)}
                                aria-label={`View ${row.name}`}
                              >
                                View
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                icon={Pencil}
                                onClick={() => {
                                  setEditingUser(row);
                                  setFormOpen(true);
                                }}
                                aria-label={`Edit ${row.name}`}
                              >
                                Edit
                              </Button>
                              {isSelf ? (
                                <Tooltip content="Cannot delete the currently logged-in superadmin">
                                  <Button
                                    variant="dangerOutline"
                                    size="sm"
                                    icon={Trash2}
                                    disabled
                                  >
                                    Delete
                                  </Button>
                                </Tooltip>
                              ) : (
                                <Button
                                  variant="dangerOutline"
                                  size="sm"
                                  icon={Trash2}
                                  onClick={() => setDeleteTarget(row)}
                                  aria-label={`Delete ${row.name}`}
                                >
                                  Delete
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={pagination.current_page || filters.page}
                pageSize={pagination.page_size || filters.page_size}
                totalItems={pagination.total_items ?? users.length}
                totalPages={pagination.total_pages || 1}
                pageSizeOptions={[10, 20, 50]}
                onPageChange={(page) => updateFilters({ page })}
                onPageSizeChange={(page_size) => updateFilters({ page_size, page: 1 })}
              />
            </>
          )}
        </div>
      )}

      <UserFormDrawer
        open={formOpen}
        user={editingUser}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          triggerReload();
          onUsersChanged?.();
        }}
      />

      <UserDetailModal
        key={viewingUserId || 'closed'}
        open={Boolean(viewingUserId)}
        userId={viewingUserId}
        onClose={() => setViewingUserId(null)}
        onEdit={(u) => {
          setEditingUser(u);
          setFormOpen(true);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete user?"
        description={
          deleteTarget
            ? `Permanently delete ${deleteTarget.name} (${deleteTarget.email})? Accounts with linked bookings cannot be deleted.`
            : ''
        }
        confirmLabel="Delete user"
        confirmVariant="danger"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
