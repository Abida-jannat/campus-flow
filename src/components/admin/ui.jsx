"use client";

import { Search, ChevronLeft, ChevronRight, AlertTriangle, RefreshCw, Loader2 } from "lucide-react";

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold text-white">{title}</h1>
        {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = "Search..." }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 outline-none focus:border-indigo-500 transition"
      />
    </div>
  );
}

export function FilterSelect({ value, onChange, options, label }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-sm text-slate-200 outline-none focus:border-indigo-500 transition"
    >
      {options.map(([val, text]) => (
        <option key={val} value={val}>
          {text}
        </option>
      ))}
    </select>
  );
}

const TONES = {
  slate: "bg-slate-800 text-slate-300",
  green: "bg-emerald-500/10 text-emerald-400",
  amber: "bg-amber-500/10 text-amber-400",
  red: "bg-red-500/10 text-red-400",
  indigo: "bg-indigo-500/10 text-indigo-300",
};
export function Badge({ tone = "slate", children }) {
  return <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-medium ${TONES[tone]}`}>{children}</span>;
}

export function StatCard({ label, value, hint, icon }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">{icon}</div>
        <span className="text-3xl font-bold text-white">{value}</span>
      </div>
      <p className="text-sm text-slate-300 mt-4">{label}</p>
      {hint && <p className="text-xs text-slate-500 mt-1">{hint}</p>}
    </div>
  );
}

export function Pagination({ page, pages, total, onPage }) {
  return (
    <div className="flex items-center justify-between px-5 py-3 border-t border-slate-800 text-xs text-slate-400">
      <span>
        {total} {total === 1 ? "item" : "items"}
      </span>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onPage(page - 1)}
          disabled={page <= 1}
          className="p-2 rounded-lg border border-slate-800 hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition"
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button
          onClick={() => onPage(page + 1)}
          disabled={page >= pages}
          className="p-2 rounded-lg border border-slate-800 hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition"
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="py-12 text-center">
      <AlertTriangle className="mx-auto text-amber-400 mb-3" size={28} />
      <p className="text-slate-300 text-sm max-w-md mx-auto">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition"
        >
          <RefreshCw size={15} /> Try again
        </button>
      )}
    </div>
  );
}

export function TableCard({ loading, error, onRetry, empty, isEmpty, children, footer }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
      {loading && (
        <div className="py-14 flex justify-center">
          <Loader2 className="animate-spin text-indigo-400" size={26} />
        </div>
      )}
      {!loading && error && <ErrorBox message={error} onRetry={onRetry} />}
      {!loading && !error && isEmpty && <p className="py-14 text-center text-sm text-slate-500">{empty}</p>}
      {!loading && !error && !isEmpty && <div className="overflow-x-auto">{children}</div>}
      {footer}
    </div>
  );
}

export const Th = ({ children, className = "" }) => (
  <th className={`px-5 py-3 text-left text-xs uppercase tracking-wider text-slate-500 font-medium ${className}`}>{children}</th>
);
export const Td = ({ children, className = "" }) => <td className={`px-5 py-3.5 text-sm text-slate-300 ${className}`}>{children}</td>;

export function DangerButton({ onClick, children, disabled, title }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 disabled:opacity-30 disabled:hover:bg-red-500/10 transition"
    >
      {children}
    </button>
  );
}

export function SoftButton({ onClick, children, disabled, title }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:bg-slate-700 disabled:opacity-30 transition"
    >
      {children}
    </button>
  );
}

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "-";
export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : "-";

