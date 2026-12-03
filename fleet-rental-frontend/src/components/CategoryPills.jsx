import styles from './CategoryPills.module.css';

export default function CategoryPills({ options = [], value, onChange }) {
  return (
    <div className={styles.group} role="group" aria-label="Vehicle category filter">
      {options.map((cat) => {
        const isActive = value === cat;
        return (
          <button
            key={cat}
            type="button"
            className={`${styles.pill} ${isActive ? styles.active : ''}`.trim()}
            aria-pressed={isActive}
            onClick={() => onChange(cat)}
          >
            {cat}
          </button>
        );
      })}
    </div>
  );
}
