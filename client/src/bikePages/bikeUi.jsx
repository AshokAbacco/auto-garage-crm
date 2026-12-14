// client/src/bikePages/bikeUi.jsx
// Shared UI for the Bike CRM pages – same MotorDesk navy theme as the Car CRM.
// Re-exports the Car client UI kit and adds the few pieces the bike pages need.
// Text sizes used: 12px, 14px, 16px.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  FiAlertCircle,
  FiArrowLeft,
  FiCalendar,
  FiRefreshCw,
} from "react-icons/fi";
import { Bike } from "lucide-react";
import { tk, btnBase } from "../pages/clients/components/clientUi";

/* Same look as SectionCard, but it does NOT clip its children, so inline
   dropdowns / suggestion menus can spill over the card border. */
export function OpenSectionCard({
  isDark,
  icon: Icon,
  step,
  title,
  subtitle,
  right,
  children,
  bodyClass = "p-4 sm:p-5",
  className = "",
}) {
  const t = tk(isDark);
  return (
    <section className={`relative rounded-2xl border-2 ${t.card} ${className}`}>
      <div
        className={`flex items-center gap-3 rounded-t-[14px] border-b-2 px-4 py-3 sm:px-5 ${t.cardHead}`}
      >
        {Icon && (
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
          >
            <Icon size={14} />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h2
            className={`truncate text-[14px] font-black uppercase tracking-tight ${t.heading}`}
          >
            {title}
          </h2>
          {subtitle && (
            <p className={`truncate text-[12px] font-medium ${t.muted}`}>
              {subtitle}
            </p>
          )}
        </div>
        {right}
        {step && (
          <span className="hidden text-[12px] font-black italic tracking-widest text-slate-400 sm:inline">
            {step}
          </span>
        )}
      </div>
      <div className={bodyClass}>{children}</div>
    </section>
  );
}

/* Dropdown menu classes (inline suggestion lists) */
export const menuClass = (isDark) =>
  `absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border-2 shadow-2xl ${tk(isDark).menu}`;
export const optionClass = (isDark) =>
  `flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left text-[14px] ${tk(isDark).option}`;

export {
  tk,
  btnBase,
  SectionCard,
  FieldLabel,
  TextField,
  SelectField,
  Plate,
  Modal,
  ConfirmDialog,
  PageHeading,
  statusClass,
  fmtDate,
  fmtMoney,
  toCode,
} from "../pages/clients/components/clientUi";

/* Page wrapper – the bike shell already offsets the desktop rail, so this only
   adds the same padding the car layout gives its pages. */
export const PAGE = "min-h-screen px-3 py-4 sm:px-4 lg:px-6 lg:py-6";

/* Input classes matching the car forms */
export const inputClass = (isDark, extra = "") =>
  `h-11 w-full rounded-xl border-2 px-3.5 text-[14px] font-semibold outline-none transition ${tk(isDark).input} ${
    isDark ? "[&>option]:bg-[#000814] [color-scheme:dark]" : ""
  } ${extra}`;

export const smallInputClass = (isDark, extra = "") =>
  `h-10 w-full min-w-0 rounded-xl border-2 px-3 text-[14px] font-semibold outline-none transition [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${tk(isDark).input} ${
    isDark ? "[&>option]:bg-[#000814] [color-scheme:dark]" : ""
  } ${extra}`;

export const textAreaClass = (isDark, extra = "") =>
  `w-full resize-none rounded-xl border-2 px-3.5 py-2.5 text-[14px] font-medium outline-none transition ${tk(isDark).input} ${extra}`;

/* Danger (outline) button used across the car pages */
export const btnDanger =
  "border-2 border-red-500/30 text-red-500 hover:bg-red-500/10";

/* Sticky bar shown above the bottom nav on phones (forms) */
export const stickyBarClass = (isDark) =>
  `fixed inset-x-0 z-30 border-t-2 p-3 backdrop-blur lg:hidden ${
    isDark ? "border-white/5 bg-[#000814]/95" : "border-[#CBD5E1] bg-white/95"
  }`;
export const stickyBarStyle = {
  bottom: "calc(66px + env(safe-area-inset-bottom))",
};

/* ---------- back link ---------- */
export function BackLink({ to, onClick, label, isDark }) {
  const t = tk(isDark);
  const cls = `inline-flex items-center gap-1.5 text-[12px] font-black uppercase tracking-[0.15em] ${t.muted} ${
    isDark ? "hover:text-white" : "hover:text-[#001F3F]"
  }`;
  return to ? (
    <Link to={to} className={cls}>
      <FiArrowLeft size={14} /> {label}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      <FiArrowLeft size={14} /> {label}
    </button>
  );
}

/* ---------- bike image with graceful fallback ---------- */
export function BikeImage({ src, alt = "Bike", className = "", label }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#001F3F] to-[#000814] text-white/40 ${className}`}
      >
        <Bike size={28} />
        {label && (
          <span className="px-2 text-center text-[12px] font-bold uppercase tracking-widest">
            {label}
          </span>
        )}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={`object-cover ${className}`}
      onError={() => setFailed(true)}
      draggable="false"
    />
  );
}

/* ---------- small stat (list pages) ---------- */
export function MiniStat({ isDark, icon: Icon, label, value }) {
  const t = tk(isDark);
  return (
    <div
      className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 ${t.card}`}
    >
      <div
        className={`hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg sm:flex ${t.chipNavy}`}
      >
        <Icon size={12} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[12px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p className={`truncate text-[14px] font-black ${t.heading}`}>
          {value}
        </p>
      </div>
    </div>
  );
}

/* ---------- label / value tile ---------- */
export function InfoItem({ isDark, icon: Icon, label, value, href, mono }) {
  const t = tk(isDark);
  const content = (
    <>
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${t.chipNavy}`}
      >
        <Icon size={12} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p
          className={`truncate text-[14px] font-bold ${t.heading} ${mono ? "font-mono" : ""}`}
        >
          {value || "—"}
        </p>
      </div>
    </>
  );
  const cls = `flex items-center gap-3 rounded-xl border-2 p-3 ${t.inner}`;
  return href ? (
    <a href={href} className={`${cls} hover:underline`}>
      {content}
    </a>
  ) : (
    <div className={cls}>{content}</div>
  );
}

/* ---------- empty state ---------- */
export function EmptyState({ isDark, icon: Icon, title, text, action }) {
  const t = tk(isDark);
  return (
    <div className={`rounded-2xl border-2 px-4 py-14 text-center ${t.card}`}>
      <div
        className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl ${t.chipNavy}`}
      >
        <Icon size={18} />
      </div>
      <p
        className={`text-[16px] font-black uppercase tracking-tight ${t.heading}`}
      >
        {title}
      </p>
      {text && <p className={`mt-1 text-[14px] ${t.muted}`}>{text}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

/* ---------- error banner ---------- */
export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border-2 border-red-500/30 bg-red-500/10 px-4 py-3 text-[14px] font-semibold text-red-500">
      <span className="flex items-center gap-2">
        <FiAlertCircle size={16} /> {message}
      </span>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1 text-[12px] font-black uppercase tracking-wider hover:underline"
        >
          <FiRefreshCw size={12} /> Retry
        </button>
      )}
    </div>
  );
}

/* ---------- loading skeleton grid ---------- */
export function SkeletonGrid({ isDark, count = 6, h = "h-[260px]", cols }) {
  return (
    <div
      className={
        cols ||
        "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
      }
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={`${h} animate-pulse rounded-2xl ${isDark ? "bg-white/5" : "bg-slate-200"}`}
        />
      ))}
    </div>
  );
}

/* ---------- centered loader ---------- */
export function PageLoader({ isDark, text = "Loading…" }) {
  const t = tk(isDark);
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <FiRefreshCw className={`animate-spin ${t.heading}`} size={22} />
      <p className={`text-[14px] font-semibold ${t.muted}`}>{text}</p>
    </div>
  );
}

/* ---------- pagination bar (client-side paging) ---------- */
export function PaginationBar({
  isDark,
  from,
  to,
  total,
  page,
  totalPages,
  onPrev,
  onNext,
  pageSize,
  pageSizes,
  onPageSize,
}) {
  const t = tk(isDark);
  return (
    <div
      className={`flex flex-col items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 sm:flex-row ${t.card}`}
    >
      <div className="flex flex-wrap items-center gap-3">
        {pageSizes && (
          <label
            className={`flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider ${t.muted}`}
          >
            Rows
            <select
              value={pageSize}
              onChange={(e) => onPageSize(e.target.value)}
              className={`h-9 rounded-xl border-2 px-2 text-[12px] font-bold outline-none ${t.input} ${
                isDark ? "[&>option]:bg-[#000814]" : ""
              }`}
            >
              {pageSizes.map((s) => (
                <option key={s} value={s}>
                  {s === "all" ? "All" : s}
                </option>
              ))}
            </select>
          </label>
        )}
        <p className={`text-[12px] font-semibold ${t.muted}`}>
          Showing <b className={t.heading}>{from}</b>–
          <b className={t.heading}>{to}</b> of{" "}
          <b className={t.heading}>{total}</b>
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPrev}
          disabled={page <= 1}
          className={`${btnBase} h-9 border-2 px-3 ${t.btnGhost}`}
        >
          ‹ Prev
        </button>
        <span
          className={`flex h-9 min-w-[64px] items-center justify-center rounded-xl px-3 text-[12px] font-black ${t.chipNavy}`}
        >
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={onNext}
          disabled={page >= totalPages}
          className={`${btnBase} h-9 border-2 px-3 ${t.btnGhost}`}
        >
          Next ›
        </button>
      </div>
    </div>
  );
}

/* ---------- search box ---------- */
export function SearchBox({ isDark, value, onChange, placeholder, onClear }) {
  const t = tk(isDark);
  return (
    <div className="relative">
      <svg
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
      <input
        type="search"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`h-11 w-full rounded-xl border-2 pl-10 pr-10 text-[14px] font-semibold outline-none transition ${t.input}`}
      />
      {value && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label="Clear search"
          className={`absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[16px] ${t.muted} ${t.hoverRow}`}
        >
          ×
        </button>
      )}
    </div>
  );
}

/* ---------- table shell (navy header row) ---------- */
export const tableTokens = (isDark) =>
  isDark
    ? {
        thead: "bg-white/5 text-slate-400",
        row: "hover:bg-white/5",
        divide: "divide-white/5",
      }
    : {
        thead: "bg-[#F8FAFC] text-slate-500",
        row: "hover:bg-[#F8FAFC]",
        divide: "divide-[#E2E8F0]",
      };

/* ======================= dashboard pieces ======================= */

const TONES = {
  navy: { light: "bg-[#001F3F] text-white", dark: "bg-white text-[#001F3F]" },
  green: {
    light: "bg-green-500/10 text-green-600",
    dark: "bg-green-500/15 text-green-400",
  },
  amber: {
    light: "bg-amber-500/10 text-amber-600",
    dark: "bg-amber-500/15 text-amber-400",
  },
  red: {
    light: "bg-red-500/10 text-red-600",
    dark: "bg-red-500/15 text-red-400",
  },
  blue: {
    light: "bg-blue-500/10 text-blue-600",
    dark: "bg-blue-500/15 text-blue-400",
  },
};

export const SectionTitle = ({ icon: Icon, title, isDark }) => (
  <div className="flex items-center gap-3">
    <Icon size={14} className={isDark ? "text-white" : "text-[#001F3F]"} />
    <h2
      className={`text-[12px] font-black uppercase tracking-[0.2em] ${
        isDark ? "text-white" : "text-[#001F3F]"
      }`}
    >
      {title}
    </h2>
    <div className={`h-px flex-1 ${isDark ? "bg-white/10" : "bg-[#CBD5E1]"}`} />
  </div>
);

export const StatCard = ({
  title,
  value,
  icon: Icon,
  currency,
  tone = "navy",
  isDark,
}) => (
  <div
    className={`group rounded-2xl border-2 p-3 transition-all duration-300 hover:-translate-y-0.5 sm:p-4 ${
      isDark
        ? "border-white/5 bg-[#001F3F] shadow-xl shadow-black/20"
        : "border-[#CBD5E1] bg-white shadow-sm hover:border-[#001F3F]"
    }`}
  >
    <div className="flex items-start justify-between gap-2">
      <p className="text-[12px] font-bold uppercase leading-tight tracking-wider text-slate-400">
        {title}
      </p>
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
          (TONES[tone] || TONES.navy)[isDark ? "dark" : "light"]
        }`}
      >
        <Icon size={14} />
      </div>
    </div>
    <p
      className={`mt-2 truncate text-[16px] font-black tracking-tight ${
        isDark ? "text-white" : "text-[#001F3F]"
      }`}
    >
      {currency && <span className="mr-0.5 font-semibold opacity-60">₹</span>}
      {value}
    </p>
  </div>
);

export const Panel = ({
  title,
  subtitle,
  icon: Icon,
  children,
  isDark,
  className = "",
  footer,
  right,
  bodyClass = "p-3 sm:p-5",
}) => (
  <div
    className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border-2 ${
      isDark
        ? "border-white/5 bg-[#001F3F] shadow-2xl shadow-black/20"
        : "border-[#CBD5E1] bg-white shadow-sm"
    } ${className}`}
  >
    <div
      className={`flex items-center gap-3 border-b px-3 py-3 sm:px-5 ${
        isDark ? "border-white/5 bg-white/5" : "border-[#CBD5E1] bg-[#F8FAFC]"
      }`}
    >
      {Icon && (
        <Icon size={14} className={isDark ? "text-white" : "text-[#001F3F]"} />
      )}
      <div className="min-w-0 flex-1">
        <h3
          className={`truncate text-[14px] font-black ${isDark ? "text-white" : "text-[#001F3F]"}`}
        >
          {title}
        </h3>
        {subtitle && (
          <p className="truncate text-[12px] font-medium text-slate-400">
            {subtitle}
          </p>
        )}
      </div>
      {right}
    </div>
    <div className={`min-w-0 flex-1 ${bodyClass}`}>{children}</div>
    {footer}
  </div>
);

export const EmptyList = ({ text, isDark, icon: Icon = FiCalendar }) => (
  <div className="flex flex-col items-center justify-center py-10 text-center">
    <div
      className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${
        isDark ? "bg-white/5 text-slate-500" : "bg-[#F8FAFC] text-slate-400"
      }`}
    >
      <Icon size={16} />
    </div>
    <p className="text-[12px] font-semibold text-slate-400">{text}</p>
  </div>
);