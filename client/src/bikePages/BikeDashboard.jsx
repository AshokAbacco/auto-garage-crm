// client/src/pages/BikeDashboard.jsx
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  Suspense,
  lazy,
} from "react";
import { useNavigate } from "react-router-dom";
import {
  FiTool,
  FiClock,
  FiCheckCircle,
  FiDollarSign,
  FiTrendingUp,
  FiPieChart,
  FiBell,
  FiLayers,
  FiCalendar,
  FiRefreshCw,
  FiChevronRight,
  FiGrid,
  FiSettings,
} from "react-icons/fi";
import { useTheme } from "../contexts/ThemeContext";
import api from "../utils/axiosInstance";
import {
  PAGE,
  SectionTitle,
  StatCard,
  Panel,
  EmptyList,
  Plate,
  tk,
} from "./bikeUi";

const RevenueChart = lazy(() => import("../components/Dashboard/RevenueChart"));
const ServiceStatusPieChart = lazy(
  () => import("../components/Dashboard/ServiceTypesPieChart"),
);

const ChartFallback = ({ isDark, h = "h-60" }) => (
  <div
    className={`${h} w-full animate-pulse rounded-xl ${isDark ? "bg-white/5" : "bg-slate-100"}`}
  />
);

const fmtNum = (v) => (Number(v) || 0).toLocaleString("en-IN");

export default function BikeDashboard() {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const t = tk(isDark);

  const [services, setServices] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState("today");

  // ===============================
  // FETCH BACKEND DATA (FIXED)
  // ===============================
  const loadDashboard = useCallback(async () => {
      setLoading(true);
      try {
        const [servicesRes, invoiceRes, reminderRes] = await Promise.all([
          api.get("/api/bike-services"),
          api.get("/api/bike-invoices"),
          api.get("/api/bike-reminders"),
        ]);

        setServices(Array.isArray(servicesRes.data) ? servicesRes.data : []);
        setInvoices(Array.isArray(invoiceRes.data) ? invoiceRes.data : []);
        setReminders(
          Array.isArray(reminderRes.data?.data)
            ? reminderRes.data.data
            : Array.isArray(reminderRes.data)
            ? reminderRes.data
            : []
        );
      } catch (err) {
        console.error("Dashboard Load Error:", err);
      } finally {
        setLoading(false);
      }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // ===============================
  // DASHBOARD STATS
  // ===============================
  const totalRepairs = services.length;

  const inService = services.filter(
    (s) => s.status === "Pending"
  ).length;

  const completed = invoices.filter(
    (inv) => inv.status === "Paid"
  ).length;

  const revenue = useMemo(() => {
    return invoices
      .filter((inv) => inv.status === "Paid")
      .reduce((sum, inv) => sum + Number(inv.grandTotal || 0), 0)
      .toFixed(2);
  }, [invoices]);

  // ===============================
  // ACTIVE REPAIRS
  // ===============================
  const activeRepairs = services.filter(
    (s) => s.status === "Pending"
  );

  // ===============================
  // SERVICE CATEGORY SUMMARY
  // ===============================
  const serviceCategories = useMemo(() => {
    const map = {};
    services.forEach((s) => {
      const name = s.category?.name || "Other";
      if (!map[name]) map[name] = { name, count: 0, revenue: 0 };
      map[name].count += 1;
      map[name].revenue += Number(s.cost || 0);
    });
    return Object.values(map);
  }, [services]);

  // ===============================
  // TODAY REMINDERS
  // ===============================
  const todayDate = new Date().toISOString().split("T")[0];
  const todayReminders = reminders.filter(
    (r) => r.remindDate?.split("T")[0] === todayDate
  );

  // ===============================
  // PRIORITY COLOR
  // ===============================
  const getPriorityColor = (priority) => {
    if (priority === "high")
      return "bg-red-500/10 text-red-500 border-red-500/30";
    if (priority === "medium")
      return "bg-amber-500/10 text-amber-600 border-amber-500/30";
    return "bg-green-500/10 text-green-600 border-green-500/30";
  };

  /* ---------- chart data (derived from the data above, UI only) ---------- */
  const statusDistribution = useMemo(() => {
    const map = {};
    services.forEach((s) => {
      const key = String(s.status || "Pending")
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, "_");
      map[key] = (map[key] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [services]);

  const monthlyRevenue = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }).map((_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      return {
        key: `${d.getFullYear()}-${d.getMonth()}`,
        month: d.toLocaleString("default", { month: "short" }),
        revenue: 0,
        invoices: 0,
      };
    });
    invoices
      .filter((inv) => inv.status === "Paid")
      .forEach((inv) => {
        const d = new Date(inv.createdAt);
        if (isNaN(d)) return;
        const m = months.find(
          (x) => x.key === `${d.getFullYear()}-${d.getMonth()}`,
        );
        if (m) {
          m.revenue += Number(inv.grandTotal || 0);
          m.invoices += 1;
        }
      });
    return months.some((m) => m.invoices > 0)
      ? months.map(({ month, revenue, invoices }) => ({
          month,
          revenue,
          invoices,
        }))
      : [];
  }, [invoices]);

  const pageBg = isDark
    ? "bg-[#000814] text-white"
    : "bg-[#F8FAFC] text-[#001F3F]";

  /* loading skeleton */
  if (loading && !services.length && !invoices.length) {
    return (
      <div className={`${PAGE} ${pageBg}`}>
        <div className="mx-auto max-w-[1600px] space-y-5">
          <div
            className={`h-10 w-48 animate-pulse rounded-xl ${isDark ? "bg-white/5" : "bg-slate-200"}`}
          />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className={`h-[86px] animate-pulse rounded-2xl ${isDark ? "bg-white/5" : "bg-slate-200"}`}
              />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <div
              className={`h-72 animate-pulse rounded-2xl lg:col-span-2 ${isDark ? "bg-white/5" : "bg-slate-200"}`}
            />
            <div
              className={`h-72 animate-pulse rounded-2xl ${isDark ? "bg-white/5" : "bg-slate-200"}`}
            />
          </div>
        </div>
      </div>
    );
  }

  const maxCount = Math.max(1, ...serviceCategories.map((c) => c.count));

  return (
    <div className={`${PAGE} transition-colors duration-500 ${pageBg}`}>
      <div className="mx-auto max-w-[1600px] space-y-5 sm:space-y-6">
        {/* ── HEADER ── */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span
              className={`mb-2 inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-[12px] font-black uppercase tracking-[0.2em] ${
                isDark
                  ? "border-white/10 bg-white/5 text-white"
                  : "border-slate-200 bg-white text-[#001F3F]"
              }`}
            >
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-500" />
              Live overview
            </span>
            <h1
              className={`text-[16px] font-black uppercase tracking-tight ${t.heading}`}
            >
              Bike garage{" "}
              <span className="font-light lowercase italic">dashboard.</span>
            </h1>
            <p
              className={`text-[12px] font-medium sm:text-[14px] ${t.muted}`}
            >
              Repairs, service and maintenance at a glance.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`flex h-9 items-center rounded-xl border-2 p-0.5 ${
                isDark ? "border-white/10 bg-white/5" : "border-[#CBD5E1] bg-white"
              }`}
            >
              {["today", "week", "month"].map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setSelectedPeriod(period)}
                  className={`h-full rounded-lg px-3 text-[12px] font-black uppercase tracking-wider transition ${
                    selectedPeriod === period
                      ? t.chipNavy
                      : isDark
                        ? "text-slate-400 hover:text-white"
                        : "text-slate-500 hover:text-[#001F3F]"
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
            <div
              className={`hidden h-9 items-center gap-2 rounded-xl border-2 px-3 text-[12px] font-bold sm:flex ${
                isDark
                  ? "border-white/10 bg-white/5 text-slate-300"
                  : "border-[#CBD5E1] bg-white text-[#001F3F]"
              }`}
            >
              <FiCalendar size={14} />
              {new Date().toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </div>
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              title="Refresh"
              aria-label="Refresh dashboard"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all active:scale-95 disabled:opacity-50 ${t.btnPrimary}`}
            >
              <FiRefreshCw size={14} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        {/* ── OVERVIEW ── */}
        <section className="space-y-3">
          <SectionTitle icon={FiGrid} title="Overview" isDark={isDark} />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              title="Total repairs"
              value={fmtNum(totalRepairs)}
              icon={FiTool}
              isDark={isDark}
            />
            <StatCard
              title="In service"
              value={fmtNum(inService)}
              icon={FiClock}
              tone="amber"
              isDark={isDark}
            />
            <StatCard
              title="Completed"
              value={fmtNum(completed)}
              icon={FiCheckCircle}
              tone="green"
              isDark={isDark}
            />
            <StatCard
              title="Revenue"
              value={Number(revenue).toLocaleString("en-IN", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              icon={FiDollarSign}
              currency
              tone="green"
              isDark={isDark}
            />
          </div>
        </section>

        {/* ── CHARTS ── */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel
            title="Revenue trend"
            subtitle="Paid invoices, last 6 months"
            icon={FiTrendingUp}
            isDark={isDark}
            className="lg:col-span-2"
          >
            <Suspense
              fallback={
                <ChartFallback isDark={isDark} h="h-[230px] sm:h-[290px]" />
              }
            >
              <RevenueChart data={monthlyRevenue} isDark={isDark} />
            </Suspense>
          </Panel>

          <Panel
            title="Service status"
            subtitle="All repairs by stage"
            icon={FiPieChart}
            isDark={isDark}
          >
            <Suspense fallback={<ChartFallback isDark={isDark} />}>
              <ServiceStatusPieChart
                data={statusDistribution}
                isDark={isDark}
              />
            </Suspense>
          </Panel>
        </div>

        {/* ── ACTIVE REPAIRS + REMINDERS ── */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Panel
            title="Active repairs"
            subtitle={`${activeRepairs.length} in progress`}
            icon={FiTool}
            isDark={isDark}
            className="lg:col-span-2"
            bodyClass="p-2.5 sm:p-4"
            footer={
              <button
                type="button"
                onClick={() => navigate("/bike-services")}
                className={`flex items-center justify-center gap-2 border-t py-3 text-[12px] font-black uppercase tracking-[0.2em] transition-colors ${
                  isDark
                    ? "border-white/5 text-white hover:bg-white/5"
                    : "border-[#CBD5E1] text-[#001F3F] hover:bg-[#F8FAFC]"
                }`}
              >
                View all services <FiChevronRight size={14} />
              </button>
            }
          >
            {activeRepairs.length === 0 ? (
              <EmptyList
                text="No active repairs right now."
                isDark={isDark}
                icon={FiTool}
              />
            ) : (
              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {activeRepairs.map((repair) => (
                  <div
                    key={repair.id}
                    className={`flex items-center gap-3 rounded-xl border p-2.5 transition-colors sm:p-3 ${
                      isDark
                        ? "border-white/5 bg-white/5 hover:bg-white/10"
                        : "border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#CBD5E1]"
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] font-black ${t.chipNavy}`}
                    >
                      {(repair.client?.ownerName || "?")
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-[14px] font-bold ${t.heading}`}>
                        {repair.client?.ownerName || "Customer"}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-medium text-slate-400">
                        {repair.client?.regNumber && (
                          <Plate value={repair.client.regNumber} size="sm" />
                        )}
                        {repair.subService?.name && (
                          <span className="inline-flex min-w-0 items-center gap-1 truncate">
                            <FiSettings size={12} className="shrink-0" />
                            {repair.subService.name}
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-px text-[12px] font-bold ${getPriorityColor("medium")}`}
                    >
                      Pending
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel
            title="Today's reminders"
            subtitle={`${todayReminders.length} due today`}
            icon={FiBell}
            isDark={isDark}
            bodyClass="p-2.5 sm:p-4"
            footer={
              <button
                type="button"
                onClick={() => navigate("/bike-reminders")}
                className={`flex items-center justify-center gap-2 border-t py-3 text-[12px] font-black uppercase tracking-[0.2em] transition-colors ${
                  isDark
                    ? "border-white/5 text-white hover:bg-white/5"
                    : "border-[#CBD5E1] text-[#001F3F] hover:bg-[#F8FAFC]"
                }`}
              >
                View all reminders <FiChevronRight size={14} />
              </button>
            }
          >
            {todayReminders.length === 0 ? (
              <EmptyList text="No reminders for today." isDark={isDark} />
            ) : (
              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {todayReminders.map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-xl border p-2.5 sm:p-3 ${
                      isDark
                        ? "border-white/5 bg-white/5"
                        : "border-[#E2E8F0] bg-[#F8FAFC]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className={`truncate text-[14px] font-bold ${t.heading}`}>
                        {r.bike?.ownerName || "Customer"}
                      </p>
                      {r.remindTime && (
                        <span
                          className={`shrink-0 rounded-lg border px-2 py-0.5 text-[12px] font-black ${
                            isDark
                              ? "border-white/10 bg-[#000814] text-white"
                              : "border-[#CBD5E1] bg-white text-[#001F3F]"
                          }`}
                        >
                          {r.remindTime}
                        </span>
                      )}
                    </div>
                    {r.message && (
                      <p className={`mt-0.5 text-[12px] ${t.muted}`}>
                        {r.message}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>

        {/* ── SERVICE CATEGORIES ── */}
        <Panel
          title="Service categories"
          subtitle="Repairs and revenue by category"
          icon={FiLayers}
          isDark={isDark}
        >
          {serviceCategories.length === 0 ? (
            <EmptyList
              text="No services recorded yet."
              isDark={isDark}
              icon={FiLayers}
            />
          ) : (
            <div className="grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2">
              {serviceCategories.map((service) => {
                const percent = Math.round((service.count / maxCount) * 100);
                return (
                  <div key={service.name}>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <p className={`truncate text-[14px] font-bold ${t.heading}`}>
                        {service.name}
                      </p>
                      <span className="shrink-0 text-[14px] font-black text-green-600">
                        ₹{fmtNum(service.revenue)}
                      </span>
                    </div>
                    <div
                      className={`h-2 w-full overflow-hidden rounded-full ${isDark ? "bg-white/10" : "bg-[#E2E8F0]"}`}
                    >
                      <div
                        className={`h-full rounded-full ${isDark ? "bg-white" : "bg-[#001F3F]"}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <p className={`mt-1 text-[12px] font-semibold ${t.muted}`}>
                      {service.count} repair{service.count === 1 ? "" : "s"}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}