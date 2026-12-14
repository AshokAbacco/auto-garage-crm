import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import {
  FiTrendingUp,
  FiCheckCircle,
  FiClock,
  FiTool,
  FiPieChart,
  FiBarChart2,
  FiUsers,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import {
  getChartTheme,
  EmptyChart,
  shortRupee,
} from "../../components/Dashboard/chartTheme";
import { SectionTitle, StatCard, Panel } from "../bikeUi";
export default function BikeAnalyticsView({
  invoices = [],
  services = [],
  clients = [],
  isDark,
}) {
  services = Array.isArray(services) ? services : [];
  invoices = Array.isArray(invoices) ? invoices : [];

  const paidInvoices = invoices.filter(i => i.status === "Paid");
  const pendingInvoices = invoices.filter(i => i.status === "Pending");

  const revenueSummary = {
    totalRevenue: invoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0),
    paidRevenue: paidInvoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0),
    pendingRevenue: pendingInvoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0),
  };

  const serviceSummary = {
    totalServices: services.length,
    completedServices: services.filter(s => s.status === "Paid").length,
    pendingServices: services.filter(s => s.status === "Pending").length,
    averageServiceCost:
      services.length === 0
        ? 0
        : (
            services.reduce((s, x) => s + Number(x.cost || 0), 0) /
            services.length
          ).toFixed(2),
  };

  /* Revenue Over Time (Line Chart) */
  const revenueOverTime = useMemo(() => {
    if (!invoices.length) return [];

    const map = {};
    invoices.forEach(inv => {
      const d = new Date(inv.createdAt || Date.now());
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      map[key] = (map[key] || 0) + Number(inv.grandTotal || 0);
    });

    return Object.entries(map).map(([month, revenue]) => ({
      month,
      revenue: Number(revenue.toFixed(2)),
    }));
  }, [invoices]);

  /* Invoice Status Distribution (Pie) */
  const invoiceStatusData = [
    { name: "Paid", value: paidInvoices.length },
    { name: "Pending", value: pendingInvoices.length },
  ];

  /* Service Status Overview (Pie) */
  const serviceStatusData = [
    { name: "Completed", value: services.filter(s => s.status === "Paid").length },
    { name: "Pending", value: services.filter(s => s.status === "Pending").length },
  ];

  /* Top Services by Revenue (Bar) */
  const topServiceTypes = useMemo(() => {
    const map = {};
    services.forEach(s => {
      const name = s.subService?.name || s.category?.name || "Unknown";
      map[name] = (map[name] || 0) + Number(s.cost || 0);
    });

    return Object.entries(map)
      .map(([type, total]) => ({ type, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [services]);

  /* Top Clients (Bar) */
  const topClients = useMemo(() => {
    const map = {};

    invoices.forEach(i => {
      const name = i.bike?.ownerName || "Unknown";
      map[name] = (map[name] || 0) + Number(i.grandTotal || 0);
    });

    return Object.entries(map)
      .map(([fullName, totalSpent]) => ({ fullName, totalSpent }))
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 10);
  }, [invoices]);

  const c = getChartTheme(isDark);
  const STATUS_COLORS = [c.success, c.warning];
  const money = (v) =>
    Number(v || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // Custom Tooltip for Charts
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={c.tooltip}>
          <p style={c.tooltipLabel}>{label}</p>
          <p style={{ fontWeight: 800, color: c.text }}>
            ₹{Number(payload[0].value).toFixed(2)}
          </p>
        </div>
      );
    }
    return null;
  };

  const axisProps = {
    stroke: c.axis,
    tick: { ...c.tick, fill: c.axis },
    tickLine: false,
    axisLine: false,
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Revenue */}
      <section className="space-y-3">
        <SectionTitle icon={FaRupeeSign} title="Revenue" isDark={isDark} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            title="Total revenue"
            value={money(revenueSummary.totalRevenue)}
            icon={FaRupeeSign}
            currency
            isDark={isDark}
          />
          <StatCard
            title="Paid revenue"
            value={money(revenueSummary.paidRevenue)}
            icon={FiCheckCircle}
            currency
            tone="green"
            isDark={isDark}
          />
          <StatCard
            title="Pending revenue"
            value={money(revenueSummary.pendingRevenue)}
            icon={FiClock}
            currency
            tone="amber"
            isDark={isDark}
          />
        </div>
      </section>

      {/* Services */}
      <section className="space-y-3">
        <SectionTitle icon={FiTool} title="Services" isDark={isDark} />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            title="Total services"
            value={serviceSummary.totalServices}
            icon={FiTrendingUp}
            isDark={isDark}
          />
          <StatCard
            title="Completed"
            value={serviceSummary.completedServices}
            icon={FiCheckCircle}
            tone="green"
            isDark={isDark}
          />
          <StatCard
            title="Pending"
            value={serviceSummary.pendingServices}
            icon={FiClock}
            tone="amber"
            isDark={isDark}
          />
          <StatCard
            title="Avg service cost"
            value={money(serviceSummary.averageServiceCost)}
            icon={FaRupeeSign}
            currency
            isDark={isDark}
          />
        </div>
      </section>

      {/* Revenue Over Time Chart */}
      <Panel
        title="Revenue over time"
        subtitle="Monthly revenue from invoices"
        icon={FiTrendingUp}
        isDark={isDark}
      >
        {revenueOverTime.length === 0 ? (
          <EmptyChart text="No revenue data yet" height={300} isDark={isDark} />
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={revenueOverTime} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
              <XAxis dataKey="month" {...axisProps} />
              <YAxis {...axisProps} tickFormatter={shortRupee} />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: c.grid }} />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke={c.primary}
                strokeWidth={3}
                dot={{ fill: c.primary, r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Panel>

      {/* Pie Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[
          {
            title: "Invoice status",
            subtitle: "Paid vs pending invoices",
            data: invoiceStatusData,
          },
          {
            title: "Service status",
            subtitle: "Completed vs pending services",
            data: serviceStatusData,
          },
        ].map((chart) => {
          const total = chart.data.reduce((s, d) => s + d.value, 0);
          return (
            <Panel
              key={chart.title}
              title={chart.title}
              subtitle={chart.subtitle}
              icon={FiPieChart}
              isDark={isDark}
            >
              {total === 0 ? (
                <EmptyChart text="No data yet" height={260} isDark={isDark} />
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="relative h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chart.data}
                          dataKey="value"
                          nameKey="name"
                          innerRadius="62%"
                          outerRadius="88%"
                          paddingAngle={3}
                          stroke="none"
                        >
                          {chart.data.map((e, i) => (
                            <Cell key={i} fill={STATUS_COLORS[i]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={c.tooltip}
                          itemStyle={{ color: c.text }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[16px] font-black" style={{ color: c.text }}>
                        {total}
                      </span>
                      <span className="text-[12px] text-slate-400">Total</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {chart.data.map((d, i) => (
                      <div
                        key={d.name}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold ${
                          isDark
                            ? "border-white/10 bg-white/5 text-slate-200"
                            : "border-[#E2E8F0] bg-[#F8FAFC] text-[#001F3F]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ background: STATUS_COLORS[i] }}
                          />
                          {d.name}
                        </span>
                        <span className="font-black">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Panel>
          );
        })}
      </div>

      {/* Top Services Revenue */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel
          title="Top services by revenue"
          subtitle="Highest earning service types"
          icon={FiBarChart2}
          isDark={isDark}
        >
          {topServiceTypes.length === 0 ? (
            <EmptyChart text="No services yet" height={340} isDark={isDark} />
          ) : (
            <ResponsiveContainer width="100%" height={340}>
              <BarChart layout="vertical" data={topServiceTypes} margin={{ left: 0, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} horizontal={false} />
                <XAxis type="number" {...axisProps} tickFormatter={shortRupee} />
                <YAxis dataKey="type" type="category" width={130} {...axisProps} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="total" fill={c.primary} radius={[0, 8, 8, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>

        {/* Top Clients */}
        <Panel
          title="Top clients"
          subtitle="Highest spending customers"
          icon={FiUsers}
          isDark={isDark}
        >
          {topClients.length === 0 ? (
            <EmptyChart text="No invoices yet" height={340} isDark={isDark} />
          ) : (
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={topClients} margin={{ left: -8, right: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
                <XAxis
                  dataKey="fullName"
                  {...axisProps}
                  angle={-35}
                  textAnchor="end"
                  height={80}
                  interval={0}
                />
                <YAxis {...axisProps} tickFormatter={shortRupee} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="totalSpent" fill={c.success} radius={[8, 8, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>
      </div>
    </div>
  );
}