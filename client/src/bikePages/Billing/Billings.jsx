import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiEye,
  FiTrash2,
  FiPlus,
  FiEdit,
  FiFileText,
  FiCheckCircle,
  FiClock,
  FiRefreshCw,
  FiDollarSign,
  FiCalendar,
} from "react-icons/fi";
import { useTheme } from "../../contexts/ThemeContext";
import { Toaster, toast } from "react-hot-toast";
import api from "../../utils/axiosInstance";
import {
  PAGE,
  PageHeading,
  Plate,
  EmptyState,
  SearchBox,
  ConfirmDialog,
  tk,
  btnBase,
  statusClass,
  fmtDate,
  fmtMoney,
} from "../bikeUi";

export default function BillingList() {
  const { isDark } = useTheme();
  const [invoices, setInvoices] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [toDelete, setToDelete] = useState(null);

  // LOAD BIKE INVOICES
  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/bike-invoices");
      setInvoices(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch invoices error:", err);
      toast.error(err.response?.data?.message || "Failed to load invoices");
    } finally {
      setLoading(false);
    }
  };

  // SEARCH BY OWNER NAME / REG NUMBER / INVOICE NUMBER
  const filtered = useMemo(() => {
    return invoices.filter(inv =>
      inv.invoiceNumber?.toLowerCase().includes(query.toLowerCase()) ||
      inv.bike?.ownerName?.toLowerCase().includes(query.toLowerCase()) ||
      inv.bike?.regNumber?.toLowerCase().includes(query.toLowerCase()) ||
      inv.serviceCategory?.toLowerCase().includes(query.toLowerCase())
    );
  }, [query, invoices]);

  // DELETE
  // asked through the ConfirmDialog below (same delete call as before)
  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/bike-invoices/${id}`);
      setInvoices(prev => prev.filter(i => i.id !== id));
      toast.success("Invoice deleted successfully");
    } catch (err) {
      console.error("Delete invoice error:", err);
      toast.error(err.response?.data?.message || "Failed to delete invoice");
    }
  };

  // Calculate stats
  const stats = useMemo(() => {
    const totalInvoices = invoices.length;
    const paidInvoices = invoices.filter(inv => inv.status === "Paid").length;
    const pendingInvoices = invoices.filter(inv => inv.status === "Pending").length;
    
    const totalRevenue = invoices
      .filter(inv => ["paid", "Paid", "PAID", "Completed"].includes(inv.status))
      .reduce((sum, inv) => sum + Number(inv.grandTotal || 0), 0);

    const totalPending = invoices
      .filter(inv => inv.status === "Pending")
      .reduce((sum, inv) => sum + Number(inv.balanceDue || inv.grandTotal || 0), 0);

    const totalAdvance = invoices
      .reduce((sum, inv) => sum + Number(inv.advancePaid || 0), 0);

    return {
      totalInvoices,
      paidInvoices,
      pendingInvoices,
      totalRevenue: totalRevenue.toFixed(2),
      totalPending: totalPending.toFixed(2),
      totalAdvance: totalAdvance.toFixed(2),
    };
  }, [invoices]);

  const t = tk(isDark);
  const iconBtn = `flex h-8 w-8 items-center justify-center rounded-lg border-2 transition ${t.btnGhost}`;
  const money = (v) => fmtMoney(v);

  const newBtn = (
    <Link
      to="/bill/new"
      className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
    >
      <FiPlus size={14} /> New invoice
    </Link>
  );

  const actions = (inv) => (
    <div className="flex justify-end gap-1.5">
      <button
        type="button"
        onClick={() => navigate(`/bill/${inv.id}`)}
        className={iconBtn}
        title="View invoice"
      >
        <FiEye size={14} />
      </button>
      <button
        type="button"
        onClick={() => navigate(`/bill/${inv.id}/edit`)}
        className={iconBtn}
        title="Edit invoice"
      >
        <FiEdit size={14} />
      </button>
      <button
        type="button"
        onClick={() => setToDelete(inv)}
        className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-red-500/30 text-red-500 hover:bg-red-500/10"
        title="Delete invoice"
      >
        <FiTrash2 size={14} />
      </button>
    </div>
  );

  return (
    <div className={PAGE}>
      <Toaster
        position="top-right"
        toastOptions={{ style: { fontSize: 14 } }}
      />

      <div className="mx-auto max-w-[1600px] space-y-4 sm:space-y-5">
        <PageHeading
          isDark={isDark}
          badge="Billing ledger"
          title="Invoices"
          accent="& payments."
          subtitle="Track and manage all invoices and payments."
          right={
            <>
              <button
                type="button"
                onClick={fetchInvoices}
                title="Refresh"
                aria-label="Refresh invoices"
                className={`${btnBase} h-10 w-10 border-2 ${t.btnGhost}`}
              >
                <FiRefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
              {newBtn}
            </>
          }
        />

        {/* stats */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            isDark={isDark}
            icon={FiFileText}
            label={`Invoices · ${stats.paidInvoices} paid`}
            value={stats.totalInvoices}
          />
          <Stat
            isDark={isDark}
            icon={FiClock}
            label={`Pending · ${stats.pendingInvoices}`}
            value={money(stats.totalPending)}
            tone="amber"
          />
          <Stat
            isDark={isDark}
            icon={FiCheckCircle}
            label="Total revenue"
            value={money(stats.totalRevenue)}
            tone="green"
          />
          <Stat
            isDark={isDark}
            icon={FiDollarSign}
            label="Total advance"
            value={money(stats.totalAdvance)}
          />
        </div>

        {/* search */}
        <div className={`rounded-2xl border-2 p-3 sm:p-4 ${t.card}`}>
          <SearchBox
            isDark={isDark}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onClear={() => setQuery("")}
            placeholder="Search by invoice number, owner, registration or category…"
          />
          {query && (
            <p className={`mt-3 text-[12px] font-semibold ${t.muted}`}>
              {filtered.length} of {invoices.length} invoices match
            </p>
          )}
        </div>

        {/* list */}
        <div className={`overflow-hidden rounded-2xl border-2 ${t.card}`}>
          {loading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-16 animate-pulse rounded-xl ${isDark ? "bg-white/5" : "bg-slate-100"}`}
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-3">
              <EmptyState
                isDark={isDark}
                icon={FiFileText}
                title={query ? "No invoices found" : "No invoices yet"}
                text={
                  query
                    ? "Try adjusting your search."
                    : "Create your first invoice to get started."
                }
                action={!query && newBtn}
              />
            </div>
          ) : (
            <>
              {/* desktop table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr
                      className={`border-b-2 ${t.line} ${isDark ? "bg-white/5" : "bg-[#F8FAFC]"}`}
                    >
                      {[
                        "Invoice",
                        "Customer / bike",
                        "Service",
                        "Date",
                        "Amount",
                        "Status",
                        "",
                      ].map((h, i) => (
                        <th
                          key={i}
                          className={`whitespace-nowrap px-4 py-3 text-[12px] font-black uppercase tracking-[0.15em] text-slate-400 ${
                            i === 4
                              ? "text-right"
                              : i === 5
                                ? "text-center"
                                : ""
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((inv) => (
                      <tr
                        key={inv.id}
                        onClick={() => navigate(`/bill/${inv.id}`)}
                        className={`cursor-pointer border-b transition-colors last:border-0 ${
                          isDark
                            ? "border-white/5 hover:bg-white/5"
                            : "border-[#E2E8F0] hover:bg-[#F8FAFC]"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
                            >
                              <FiFileText size={14} />
                            </div>
                            <p
                              className={`font-mono text-[14px] font-bold ${t.heading}`}
                            >
                              #{inv.invoiceNumber}
                            </p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p
                            className={`text-[14px] font-semibold ${t.heading}`}
                          >
                            {inv.bike?.ownerName || "—"}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2">
                            <Plate value={inv.bike?.regNumber} size="sm" />
                            {inv.vehicle && (
                              <span className={`text-[12px] ${t.muted}`}>
                                {inv.vehicle}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="max-w-[220px] px-4 py-3">
                          <p className={`truncate text-[14px] ${t.body}`}>
                            {inv.serviceCategory || "—"}
                          </p>
                          {inv.serviceSubCategory && (
                            <p className={`truncate text-[12px] ${t.muted}`}>
                              {inv.serviceSubCategory}
                            </p>
                          )}
                        </td>
                        <td
                          className={`whitespace-nowrap px-4 py-3 text-[14px] ${t.body}`}
                        >
                          {fmtDate(inv.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <p className={`text-[14px] font-black ${t.heading}`}>
                            {money(inv.grandTotal)}
                          </p>
                          <PayNote inv={inv} />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[12px] font-bold ${statusClass(inv.status)}`}
                          >
                            {inv.status || "Pending"}
                          </span>
                        </td>
                        <td
                          className="px-4 py-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {actions(inv)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* phone / tablet cards */}
              <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-2 sm:p-3 lg:hidden">
                {filtered.map((inv) => (
                  <div
                    key={inv.id}
                    className={`rounded-xl border-2 p-3 ${t.inner}`}
                  >
                    <button
                      type="button"
                      onClick={() => navigate(`/bill/${inv.id}`)}
                      className="block w-full text-left"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p
                            className={`truncate font-mono text-[14px] font-black ${t.heading}`}
                          >
                            #{inv.invoiceNumber}
                          </p>
                          <p
                            className={`truncate text-[12px] font-semibold ${t.muted}`}
                          >
                            {inv.bike?.ownerName || "—"}
                            {inv.serviceCategory
                              ? ` · ${inv.serviceCategory}`
                              : ""}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-px text-[12px] font-bold ${statusClass(inv.status)}`}
                        >
                          {inv.status || "Pending"}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Plate value={inv.bike?.regNumber} size="sm" />
                        <span
                          className={`inline-flex items-center gap-1 text-[12px] ${t.muted}`}
                        >
                          <FiCalendar size={12} /> {fmtDate(inv.createdAt)}
                        </span>
                      </div>
                    </button>
                    <div
                      className={`mt-2 flex items-center justify-between gap-2 border-t-2 pt-2 ${t.line}`}
                    >
                      <div>
                        <span className={`text-[16px] font-black ${t.heading}`}>
                          {money(inv.grandTotal)}
                        </span>
                        <PayNote inv={inv} />
                      </div>
                      {actions(inv)}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        isDark={isDark}
        open={!!toDelete}
        title="Delete invoice?"
        message={`Invoice #${toDelete?.invoiceNumber || ""} will be removed. This can't be undone.`}
        confirmText="Delete"
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          const id = toDelete?.id;
          setToDelete(null);
          if (id) await handleDelete(id);
        }}
      />
    </div>
  );
}

/* ───────── pieces ───────── */
function PayNote({ inv }) {
  const hasBalance = Number(inv.balanceDue) > 0;
  const hasAdvance = Number(inv.advancePaid) > 0;
  if (hasBalance && inv.status === "Pending")
    return (
      <p className="text-[12px] font-bold text-red-500">
        Due {fmtMoney(inv.balanceDue)}
      </p>
    );
  if (hasAdvance)
    return (
      <p className="text-[12px] font-bold text-blue-500">
        Advance {fmtMoney(inv.advancePaid)}
      </p>
    );
  return null;
}

function Stat({ isDark, icon: Icon, label, value, tone }) {
  const t = tk(isDark);
  const chip =
    tone === "green"
      ? "bg-green-500/10 text-green-600"
      : tone === "amber"
        ? "bg-amber-500/10 text-amber-600"
        : t.chipNavy;
  return (
    <div className={`rounded-2xl border-2 p-3 sm:p-4 ${t.card}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-bold uppercase leading-tight tracking-wider text-slate-400">
          {label}
        </p>
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${chip}`}
        >
          <Icon size={14} />
        </div>
      </div>
      <p
        className={`mt-2 truncate text-[16px] font-black tracking-tight ${t.heading}`}
      >
        {value}
      </p>
    </div>
  );
}