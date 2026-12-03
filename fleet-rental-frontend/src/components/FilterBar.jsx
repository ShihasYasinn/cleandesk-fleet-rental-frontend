import { useId, useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react';
import CategoryPills from './CategoryPills';
import DateRangePicker from './DateRangePicker';
import SearchInput from './SearchInput';
import Select from './Select';
import styles from './FilterBar.module.css';

export default function FilterBar({
  branches = [],
  categories = [],
  filters,
  onChange,
  onClear,
  minDate,
}) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const branchId = useId();
  const searchId = useId();

  const branchOptions = [
    { value: 'ALL', label: 'All branches' },
    ...branches.map((b) => ({ value: b, label: b })),
  ];

  const activeFilterCount = [
    filters.branch_name !== 'ALL',
    filters.category !== 'All',
    Boolean(filters.search.trim()),
    Boolean(filters.start_date),
    Boolean(filters.end_date),
  ].filter(Boolean).length;

  return (
    <section className={styles.filterBar} aria-label="Fleet filters">
      <div className={styles.mobileHeader}>
        <button
          type="button"
          className={styles.mobileToggle}
          onClick={() => setMobileExpanded((prev) => !prev)}
          aria-expanded={mobileExpanded}
        >
          <SlidersHorizontal size={15} strokeWidth={1.75} aria-hidden="true" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className={styles.activeCount}>{activeFilterCount}</span>
          )}
          {mobileExpanded ? (
            <ChevronUp size={15} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <ChevronDown size={15} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          className={styles.clearBtn}
          onClick={onClear}
          disabled={activeFilterCount === 0}
        >
          Clear filters
        </button>
      </div>

      <div
        className={`${styles.body} ${!mobileExpanded ? styles.bodyCollapsed : ''}`.trim()}
      >
        <div className={styles.topRow}>
          <div className={styles.controlGroup}>
            <label htmlFor={branchId} className={styles.controlLabel}>
              Branch
            </label>
            <Select
              id={branchId}
              options={branchOptions}
              value={filters.branch_name}
              onChange={(e) => onChange({ branch_name: e.target.value })}
            />
          </div>

          <div className={styles.controlGroup}>
            <label htmlFor={searchId} className={styles.controlLabel}>
              Search model or registration
            </label>
            <SearchInput
              id={searchId}
              value={filters.search}
              onChange={(search) => onChange({ search })}
              placeholder="e.g. Innova or KL-07-AB-1234"
              ariaLabel="Search model or registration number"
            />
          </div>

          <div className={styles.datesWrap}>
            <DateRangePicker
              startDate={filters.start_date}
              endDate={filters.end_date}
              onStartDateChange={(start_date) => onChange({ start_date })}
              onEndDateChange={(end_date) => onChange({ end_date })}
              minDate={minDate}
            />
          </div>
        </div>

        <div className={styles.bottomRow}>
          <CategoryPills
            options={categories}
            value={filters.category}
            onChange={(category) => onChange({ category })}
          />
          <button
            type="button"
            className={styles.clearBtn}
            onClick={onClear}
            disabled={activeFilterCount === 0}
          >
            Clear filters
          </button>
        </div>
      </div>
    </section>
  );
}
