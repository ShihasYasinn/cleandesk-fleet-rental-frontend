import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  CalendarCheck,
  Car,
  ExternalLink,
  LogOut,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { API_BASE_URL } from '../services/api';
import styles from './Sidebar.module.css';

function getRoleLabel(user) {
  if (!user) return '';
  if (user.is_superuser === true) return 'Superadmin';
  if (user.role === 'MANAGER') return 'Branch Manager';
  return 'Coordinator';
}

export default function Sidebar({ mobileOpen = false, onCloseMobile }) {
  const { user, isSuperuser, isManager, homeRoute, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [signingOut, setSigningOut] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab') || 'overview';

  const superadminNav = [
    {
      to: '/superadmin?tab=overview',
      tabId: 'overview',
      label: 'Overview',
      icon: BarChart3,
    },
    {
      to: '/superadmin?tab=branch-summary',
      tabId: 'branch-summary',
      label: 'Branch Summary',
      icon: Building2,
    },
    {
      to: '/superadmin?tab=users',
      tabId: 'users',
      label: 'Users',
      icon: Users,
    },
    {
      to: '/superadmin?tab=fleet',
      tabId: 'fleet',
      label: 'Fleet',
      icon: Car,
    },
    {
      to: '/superadmin?tab=bookings',
      tabId: 'bookings',
      label: 'Bookings',
      icon: CalendarCheck,
    },
  ];

  const managerNav = [
    { to: '/manager', label: 'Dashboard', icon: BarChart3, end: true },
    { to: '/manager/fleet', label: 'Fleet', icon: Car },
    { to: '/manager/bookings', label: 'Bookings', icon: CalendarCheck },
  ];

  const coordinatorNav = [
    { to: '/coordinator', label: 'Dashboard', icon: BarChart3, end: true },
    { to: '/coordinator/fleet', label: 'Fleet Explorer', icon: Car },
    { to: '/coordinator/bookings', label: 'My Bookings', icon: CalendarCheck },
  ];

  const standardNav = isManager ? managerNav : coordinatorNav;
  const adminUrl = `${API_BASE_URL.replace(/\/+$/, '')}/admin/`;

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      onCloseMobile?.();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <>
      {mobileOpen && (
        <div
          className={styles.mobileBackdrop}
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ''}`.trim()}
        aria-label="Primary navigation"
      >
        <div className={styles.brandBar}>
          <NavLink to={homeRoute} className={styles.wordmark} onClick={onCloseMobile}>
            <span className={styles.brandMark} aria-hidden="true">
              F
            </span>
            <span className={styles.wordmarkText}>FleetOps</span>
          </NavLink>
          <button
            type="button"
            className={styles.closeMobileBtn}
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <nav className={styles.nav}>
          {isSuperuser ? (
            <>
              {superadminNav.map((item) => {
                const Icon = item.icon;
                const isActive =
                  location.pathname === '/superadmin' && currentTab === item.tabId;
                return (
                  <NavLink
                    key={item.tabId}
                    to={item.to}
                    onClick={onCloseMobile}
                    className={`${styles.navLink} ${
                      isActive ? styles.navLinkActive : ''
                    }`.trim()}
                    title={item.label}
                  >
                    <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                    <span className={styles.navLabel}>{item.label}</span>
                  </NavLink>
                );
              })}

              <div className={styles.navDivider} role="separator" />

              <a
                href={adminUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.navLink}
                title="Django Admin"
                onClick={onCloseMobile}
              >
                <Shield size={17} strokeWidth={1.75} aria-hidden="true" />
                <span className={styles.navLabel}>Django Admin</span>
                <ExternalLink
                  size={13}
                  strokeWidth={1.75}
                  className={`${styles.navLabel} ${styles.externalIcon}`}
                  aria-hidden="true"
                />
              </a>
            </>
          ) : (
            standardNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`.trim()
                  }
                  title={item.label}
                >
                  <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span className={styles.navLabel}>{item.label}</span>
                </NavLink>
              );
            })
          )}
        </nav>

        <div className={styles.footer}>
          {user && (
            <div className={styles.userCard}>
              <div className={styles.userName}>{user.name}</div>
              <div className={styles.userMeta}>
                <span>{getRoleLabel(user)}</span>
                <span aria-hidden="true">·</span>
                <span>{user.branch_name}</span>
              </div>
            </div>
          )}
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={handleLogout}
            disabled={signingOut}
            title="Sign out"
          >
            <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
            <span className={styles.logoutLabel}>
              {signingOut ? 'Signing out…' : 'Sign out'}
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
