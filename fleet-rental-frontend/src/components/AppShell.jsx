import { useState } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import styles from './AppShell.module.css';

export default function AppShell({ title, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className={styles.shell}>
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className={styles.mainColumn}>
        <Topbar
          title={title}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
