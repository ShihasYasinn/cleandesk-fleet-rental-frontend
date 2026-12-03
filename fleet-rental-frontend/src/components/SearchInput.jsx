import { Search, X } from 'lucide-react';
import Input from './Input';
import styles from './SearchInput.module.css';

export default function SearchInput({
  id,
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
}) {
  return (
    <Input
      id={id}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      leftIcon={Search}
      rightAdornment={
        value ? (
          <button
            type="button"
            className={styles.clearBtn}
            onClick={() => onChange('')}
            aria-label="Clear search"
          >
            <X size={14} strokeWidth={1.75} />
          </button>
        ) : null
      }
    />
  );
}
