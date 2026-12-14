// client/src/bikePages/services/services.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiPlus,
  FiRefreshCw,
  FiTool,
  FiClock,
  FiLoader,
  FiEye,
  FiTrash2,
  FiCalendar,
  FiChevronRight,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import { Toaster, toast } from "react-hot-toast";
import { useTheme } from "../../contexts/ThemeContext";
import api from "../../utils/axiosInstance";
import {
  PAGE,
  PageHeading,
  Plate,
  EmptyState,
  PaginationBar,
  SearchBox,
  ConfirmDialog,
  tk,
  btnBase,
  btnDanger,
  statusClass,
} from "../bikeUi";

const STATUSES = ["Pending", "In Progress", "Completed", "Cancelled"];
const PAGE_SIZES = [10, 30, 50, "all"];

const money = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
const serviceTitle = (s) =>
  s.subService?.name ||
  s.subServiceText ||
  s.category?.name ||
  s.categoryText ||
  "Service";

export default function Services() {
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [deleting, setDeleting] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/bike-services");
      setServices(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Fetch services error:", err);
      toast.error(err.response?.data?.message || "Failed to load services");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  /* ---------------- actions ---------------- */
  const updateStatus = async (serviceId, newStatus) => {
    const service = services.find((s) => s.id === serviceId);
    if (!service || service.status === newStatus) return;

    try {
      setUpdatingId(serviceId);
      await api.put(`/api/bike-services/${serviceId}`, {
        clientId: service.clientId,
        categoryId: service.categoryId,
        subServiceId: service.subServiceId,
        categoryText: service.categoryText || "",
        subServiceText: service.subServiceText || "",
        inDate: service.inDate,
        outDate: service.outDate || null,
        expectedDelivery: service.expectedDelivery || null,
        status: newStatus,
        priority: service.priority || "Normal",
        assignedMechanic: service.assignedMechanic || "",
        notes: service.notes || "",
        discountType: service.discountType || "Fixed Amount",
        // the saved discount lives in `discount` (there is no `discountValue` field)
        discountValue: service.discount ?? service.discountValue ?? 0,
        advancePaid: Number(service.advancePaid || 0),
        invoiceStatus: service.invoiceStatus || "draft",
        parsedServiceItems: service.serviceItems || [],
      });
      setServices((prev) =>
        prev.map((s) => (s.id === serviceId ? { ...s, status: newStatus } : s)),
      );
      toast.success(`Marked as ${newStatus}`);
    } catch (err) {
      console.error("Status update error:", err);
      toast.error(err.response?.data?.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(`/api/bike-services/${deleting.id}`);
      setServices((prev) => prev.filter((s) => s.id !== deleting.id));
      toast.success("Service deleted");
    } catch (err) {
      console.error("Delete service error:", err);
      toast.error(err.response?.data?.message || "Failed to delete service");
    } finally {
      setDeleting(null);
    }
  };

  /* ---------------- derived ---------------- */
  const counts = useMemo(() => {
    const c = { All: services.length };
    STATUSES.forEach((s) => (c[s] = 0));
    services.forEach((s) => (c[s.status] = (c[s.status] || 0) + 1));
    return c;
  }, [services]);

  const revenue = useMemo(
    () => services.reduce((sum, s) => sum + Number(s.grandTotal || 0), 0),
    [services],
  );
  const due = useMemo(
    () =>
      services
        .filter((s) => s.paymentStatus !== "Paid")
        .reduce((sum, s) => sum + Math.max(0, Number(s.balanceDue || 0)), 0),
    [services],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services
      .filter((s) => statusFilter === "All" || s.status === statusFilter)
      .filter(
        (s) =>
          !q ||
          [
            serviceTitle(s),
            s.category?.name,
            s.categoryText,
            s.client?.ownerName,
            s.client?.regNumber,
            s.client?.phone,
            s.assignedMechanic,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q),
      )
      .sort(
        (a, b) =>
          new Date(b.inDate || b.createdAt) - new Date(a.inDate || a.createdAt),
      );
  }, [services, search, statusFilter]);

  useEffect(() => setPage(1), [search, statusFilter, pageSize]);

  const perPage = pageSize === "all" ? Math.max(filtered.length, 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const first = (safePage - 1) * perPage;
  const last = Math.min(first + perPage, filtered.length);
  const pageItems = filtered.slice(first, last);

  /* ---------------- styles ---------------- */
  const t = tk(isDark);

  const StatusSelect = ({ s }) => (
    <span
      onClick={(e) => e.stopPropagation()}
      className={`inline-flex h-7 items-center gap-1.5 rounded-full border pl-2.5 pr-1 ${statusClass(s.status || "Pending")} ${updatingId === s.id ? "opacity-60" : ""}`}
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      <select
        value={s.status || "Pending"}
        disabled={updatingId === s.id}
        onChange={(e) => updateStatus(s.id, e.target.value)}
        aria-label="Change status"
        className="h-6 cursor-pointer rounded-full border-0 bg-transparent py-0 pl-0 pr-1 text-[12px] font-bold text-current outline-none disabled:cursor-wait"
      >
        {STATUSES.map((st) => (
          <option
            key={st}
            value={st}
            className={
              isDark ? "bg-[#000814] text-white" : "bg-white text-[#001F3F]"
            }
          >
            {st}
          </option>
        ))}
      </select>
    </span>
  );

  const Payment = ({ s }) =>
    s.paymentStatus === "Paid" ? (
      <p className="text-[12px] font-bold text-green-600">
        Paid
        {s.bikeInvoice?.paymentMode ? ` · ${s.bikeInvoice.paymentMode}` : ""}
      </p>
    ) : Number(s.balanceDue) > 0 ? (
      <p className="text-[12px] font-bold text-red-500">
        Due {money(s.balanceDue)}
      </p>
    ) : null;

  const newBtn = (
    <button
      type="button"
      onClick={() => navigate("/bike-services/add")}
      className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
    >
      <FiPlus size={14} /> New service
    </button>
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
          badge="Workshop jobs"
          title="Services"
          accent="ledger."
          subtitle="Track every bike in the workshop, from check-in to delivery."
          right={
            <>
              <button
                type="button"
                onClick={fetchServices}
                title="Refresh"
                aria-label="Refresh services"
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
            icon={FiTool}
            label="Total services"
            value={counts.All}
          />
          <Stat
            isDark={isDark}
            icon={FiClock}
            label="Pending"
            value={counts.Pending}
            tone="amber"
          />
          <Stat
            isDark={isDark}
            icon={FiLoader}
            label="In progress"
            value={counts["In Progress"]}
            tone="blue"
          />
          <Stat
            isDark={isDark}
            icon={FaRupeeSign}
            label="Revenue"
            value={money(revenue)}
            sub={due > 0 ? `${money(due)} due` : null}
            tone="green"
          />
        </div>

        {/* search + status filter */}
        <div className={`rounded-2xl border-2 p-3 sm:p-4 ${t.card}`}>
          <SearchBox
            isDark={isDark}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch("")}
            placeholder="Search service, customer, reg. number, phone or mechanic…"
          />
          <div
            className={`mt-3 flex gap-1 overflow-x-auto rounded-xl border-2 p-1 ${isDark ? "border-white/10 bg-[#000814]/40" : "border-[#CBD5E1] bg-[#F8FAFC]"}`}
          >
            {["All", ...STATUSES].map((st) => {
              const on = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[12px] font-black uppercase tracking-wider transition ${
                    on
                      ? t.chipNavy
                      : `${t.muted} ${isDark ? "hover:text-white" : "hover:text-[#001F3F]"}`
                  }`}
                >
                  {st}
                  <span
                    className={`rounded-md px-1.5 text-[12px] ${on ? (isDark ? "bg-[#001F3F]/10" : "bg-white/20") : isDark ? "bg-white/10" : "bg-white"}`}
                  >
                    {counts[st] || 0}
                  </span>
                </button>
              );
            })}
          </div>
          {(statusFilter !== "All" || search) && (
            <p className={`mt-3 text-[12px] font-semibold ${t.muted}`}>
              {filtered.length} of {services.length} services match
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
          ) : pageItems.length === 0 ? (
            <div className="p-3">
              <EmptyState
                isDark={isDark}
                icon={FiTool}
                title={services.length ? "No services found" : "No services yet"}
                text={
                  services.length
                    ? "Try another search or status."
                    : "Create the first service job for a customer's bike."
                }
                action={!services.length && newBtn}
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
                        "Service",
                        "Customer / bike",
                        "In date",
                        "Status",
                        "Amount",
                        "",
                      ].map((h, i) => (
                        <th
                          key={i}
                          className={`whitespace-nowrap px-4 py-3 text-[12px] font-black uppercase tracking-[0.15em] text-slate-400 ${
                            i === 4 || i === 5 ? "text-right" : ""
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => navigate(`/bike-services/${s.id}`)}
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
                              <FiTool size={14} />
                            </div>
                            <div className="min-w-0">
                              <p
                                className={`max-w-[260px] truncate text-[14px] font-bold ${t.heading}`}
                                title={serviceTitle(s)}
                              >
                                {serviceTitle(s)}
                              </p>
                              <p className={`text-[12px] ${t.muted}`}>
                                #{s.id}
                                {s.category?.name || s.categoryText
                                  ? ` · ${s.category?.name || s.categoryText}`
                                  : ""}
                                {s.priority && s.priority !== "Normal"
                                  ? ` · ${s.priority}`
                                  : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className={`text-[14px] font-semibold ${t.heading}`}>
                            {s.client?.ownerName || "—"}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            <Plate value={s.client?.regNumber} size="sm" />
                            <span className={`text-[12px] ${t.muted}`}>
                              {[s.client?.bikeBrand, s.client?.bikeModel]
                                .filter(Boolean)
                                .join(" ")}
                            </span>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p className={`text-[14px] ${t.body}`}>
                            {fmtDate(s.inDate)}
                          </p>
                          {s.assignedMechanic && (
                            <p className={`text-[12px] ${t.muted}`}>
                              {s.assignedMechanic}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusSelect s={s} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <p className={`text-[14px] font-black ${t.heading}`}>
                            {money(s.grandTotal)}
                          </p>
                          <Payment s={s} />
                        </td>
                        <td
                          className="px-4 py-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/bike-services/${s.id}`)}
                              className={`${btnBase} h-8 border-2 px-3 ${t.btnGhost}`}
                            >
                              <FiEye size={12} /> View
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleting(s)}
                              title="Delete"
                              aria-label="Delete service"
                              className={`${btnBase} h-8 w-8 ${btnDanger}`}
                            >
                              <FiTrash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* phone / tablet cards */}
              <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-2 sm:p-3 lg:hidden">
                {pageItems.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => navigate(`/bike-services/${s.id}`)}
                    className={`flex cursor-pointer flex-col gap-2 rounded-xl border-2 p-3 text-left transition ${t.inner} ${t.hoverRow}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p
                          className={`truncate text-[14px] font-black ${t.heading}`}
                        >
                          {s.client?.ownerName || "—"}
                        </p>
                        <p
                          className={`truncate text-[12px] font-semibold ${t.muted}`}
                        >
                          {serviceTitle(s)}
                        </p>
                      </div>
                      <div
                        className="shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <StatusSelect s={s} />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Plate value={s.client?.regNumber} size="sm" />
                      <span
                        className={`inline-flex items-center gap-1 text-[12px] ${t.muted}`}
                      >
                        <FiCalendar size={12} /> {fmtDate(s.inDate)}
                      </span>
                    </div>
                    <div
                      className={`flex items-center justify-between gap-2 border-t-2 pt-2 ${t.line}`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleting(s);
                        }}
                        className="inline-flex items-center gap-1 text-[12px] font-black uppercase tracking-wider text-red-500"
                      >
                        <FiTrash2 size={12} /> Delete
                      </button>
                      <div className="text-right">
                        <span
                          className={`flex items-center justify-end gap-1 text-[14px] font-black ${t.heading}`}
                        >
                          {money(s.grandTotal)}{" "}
                          <FiChevronRight size={14} className="text-slate-400" />
                        </span>
                        <Payment s={s} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* pagination */}
        {!loading && filtered.length > 0 && (
          <PaginationBar
            isDark={isDark}
            from={first + 1}
            to={last}
            total={filtered.length}
            page={safePage}
            totalPages={totalPages}
            onPrev={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
            pageSize={pageSize}
            pageSizes={PAGE_SIZES}
            onPageSize={(v) => setPageSize(v === "all" ? "all" : Number(v))}
          />
        )}
      </div>

      <ConfirmDialog
        isDark={isDark}
        open={!!deleting}
        title="Delete service?"
        message={
          deleting
            ? `${serviceTitle(deleting)} for ${
                deleting.client?.ownerName || "this customer"
              } (${fmtDate(deleting.inDate)}) will be removed. This can't be undone.`
            : ""
        }
        confirmText="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

/* ───────── pieces ───────── */
function Stat({ isDark, icon: Icon, label, value, sub, tone }) {
  const t = tk(isDark);
  const chip =
    tone === "green"
      ? "bg-green-500/10 text-green-600"
      : tone === "amber"
        ? "bg-amber-500/10 text-amber-600"
        : tone === "blue"
          ? "bg-blue-500/10 text-blue-600"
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
      {sub && (
        <p className="truncate text-[12px] font-bold text-red-500">{sub}</p>
      )}
    </div>
  );
}