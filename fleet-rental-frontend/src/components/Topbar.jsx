import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useAvailabilitySocket } from '../hooks/useAvailabilitySocket';
import styles from './Topbar.module.css';

function getInitials(name) {
  if (!name) return 'FO';
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

function getRoleBadgeText(user) {
  if (!user) return '';
  if (user.is_superuser === true) return 'SUPERADMIN';
  return user.role === 'MANAGER' ? 'MANAGER' : 'COORDINATOR';
}

function getConnectionMeta(status) {
  if (status === 'connected') {
    return { label: 'Live Sync', dotClass: styles.liveDotConnected };
  }
  if (status === 'connecting' || status === 'reconnecting') {
    return { label: 'Reconnecting...', dotClass: styles.liveDotReconnecting };
  }
  return { label: 'Offline', dotClass: styles.liveDotOffline };
}

export default function Topbar({ title, onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const { connectionStatus } = useAvailabilitySocket();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const connection = getConnectionMeta(connectionStatus);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className={styles.topbar}>
      <div className={styles.left}>
        <button
          type="button"
          className={styles.menuBtn}
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} strokeWidth={1.75} />
        </button>
        <h1 className={styles.title}>{title}</h1>
      </div>

      <div className={styles.right}>
        {user && (
          <>
            <span className={styles.roleBadge}>{getRoleBadgeText(user)}</span>
            <span className={styles.branchTag}>{user.branch_name}</span>
          </>
        )}

        <div className={styles.livePill} aria-live="polite">
          <span
            className={`${styles.liveDot} ${connection.dotClass}`.trim()}
            aria-hidden="true"
          />
          <span>{connection.label}</span>
        </div>

        {user && (
          <div className={styles.userMenuWrap} ref={menuRef}>
            <button
              type="button"
              className={styles.userButton}
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              <span className={styles.userInitials} aria-hidden="true">
                {getInitials(user.name)}
              </span>
              <span className={styles.userNameText}>{user.name}</span>
              <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className={styles.menuDropdown} role="menu">
                <div className={styles.menuHeader}>
                  <div className={styles.menuHeaderName}>{user.name}</div>
                  <div className={styles.menuHeaderSub}>
                    {getRoleBadgeText(user)} · {user.branch_name}
                  </div>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  className={styles.menuItem}
                  onClick={handleLogout}
                >
                  <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
