import { ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './Pagination.module.css';

function buildPageList(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push('ellipsis-start');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) pages.push('ellipsis-end');
  pages.push(total);
  return pages;
}

export default function Pagination({
  page,
  pageSize,
  totalItems,
  totalPages: totalPagesProp = null,
  pageSizeOptions = null,
  onPageChange,
  onPageSizeChange,
}) {
  const totalPages = Math.max(
    1,
    totalPagesProp || Math.ceil(totalItems / pageSize)
  );
  const startItem = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, page * pageSize);
  const pageList = buildPageList(page, totalPages);

  return (
    <div className={styles.pagination}>
      <div className={styles.left}>
        <div className={styles.info}>
          Showing {startItem}–{endItem} of {totalItems}
        </div>
        {pageSizeOptions && onPageSizeChange && (
          <label className={styles.pageSizeWrap}>
            <span>Rows</span>
            <select
              className={styles.pageSizeSelect}
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              aria-label="Rows per page"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className={styles.controls} role="navigation" aria-label="Pagination">
        <button
          type="button"
          className={styles.pageBtn}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft size={14} strokeWidth={1.75} />
        </button>

        {pageList.map((item) =>
          typeof item === 'string' ? (
            <span key={item} className={styles.ellipsis} aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              className={`${styles.pageBtn} ${item === page ? styles.active : ''}`.trim()}
              onClick={() => onPageChange(item)}
              aria-current={item === page ? 'page' : undefined}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          className={styles.pageBtn}
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight size={14} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  );
}
