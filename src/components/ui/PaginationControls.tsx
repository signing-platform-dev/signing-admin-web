import { useId } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";

type PaginationControlsProps = {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange: (newPageSize: number) => void;
};

export default function PaginationControls({
  currentPage,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: PaginationControlsProps) {
  const pageSizeSelectId = useId();
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  function goToPage(page: number) {
    const safePage = Math.min(Math.max(page, 1), totalPages);
    onPageChange(safePage);
  }

  const buttonClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-col gap-4 border-t border-slate-200/80 bg-slate-50/80 px-4 py-4 md:flex-row md:items-center md:justify-between"
    >
      <p className="text-sm text-slate-500" role="status" aria-live="polite">
        Showing{" "}
        <span className="font-bold text-slate-900">{startItem}</span> to{" "}
        <span className="font-bold text-slate-900">{endItem}</span> of{" "}
        <span className="font-bold text-slate-900">{totalItems}</span> records
      </p>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="flex items-center gap-2">
          <label
            htmlFor={pageSizeSelectId}
            className="text-sm font-medium text-slate-500"
          >
            Rows
          </label>

          <select
            id={pageSizeSelectId}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm"
            value={pageSize}
            onChange={(event) => {
              onPageSizeChange(Number(event.target.value));
              onPageChange(1);
            }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={buttonClass}
            disabled={currentPage === 1}
            onClick={() => goToPage(1)}
            aria-label="First page"
          >
            <ChevronsLeft size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={buttonClass}
            disabled={currentPage === 1}
            onClick={() => goToPage(currentPage - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>

          <span
            className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200"
            aria-current="page"
          >
            Page <span className="text-slate-950">{currentPage}</span> of{" "}
            <span className="text-slate-950">{totalPages}</span>
          </span>

          <button
            type="button"
            className={buttonClass}
            disabled={currentPage === totalPages}
            onClick={() => goToPage(currentPage + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={buttonClass}
            disabled={currentPage === totalPages}
            onClick={() => goToPage(totalPages)}
            aria-label="Last page"
          >
            <ChevronsRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </nav>
  );
}
