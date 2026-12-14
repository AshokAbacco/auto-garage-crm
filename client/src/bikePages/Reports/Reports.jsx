import React, { useState, useEffect } from "react";
import { FiPrinter, FiDownload, FiBarChart2, FiFileText, FiRefreshCw,FiUsers } from "react-icons/fi";
import { useTheme } from "../../contexts/ThemeContext";
import BikeAnalyticsView from "./BikeAnalyticsView";
import BikeReportsList from "./BikeReportsList";
import BikeClientsReport from "./BikeClientsReport";

import { Toaster, toast } from "react-hot-toast";
import {
  PAGE,
  PageHeading,
  PageLoader,
  ErrorBanner,
  tk,
  btnBase,
} from "../bikeUi";

export default function BikeReports() {
  const { isDark } = useTheme();
  const [mode, setMode] = useState(localStorage.getItem("bikeReportMode") || "analytics");
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);
  const [error, setError] = useState(null);

  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const fetchData = async () => {
  try {
    setLoading(true);
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };

    const [invoicesRes, clientsRes, servicesRes] = await Promise.all([
      fetch(`${base}/api/bike-invoices`, { headers }),
      fetch(`${base}/api/bikes`, { headers }),
      fetch(`${base}/api/bike-services`, { headers }),
    ]);

    const [invoicesData, clientsData, servicesData] = await Promise.all([
      invoicesRes.json(),
      clientsRes.json(),
      servicesRes.json(),
    ]);

    // ✅ SAFE DATA NORMALIZATION
    const safeInvoices = Array.isArray(invoicesData) ? invoicesData : [];

    const safeClients = Array.isArray(clientsData)
      ? clientsData
      : clientsData?.data || [];

    const safeServices = Array.isArray(servicesData?.services)
      ? servicesData.services
      : Array.isArray(servicesData)
      ? servicesData
      : [];

    // ✅ SET STATE ONLY ONCE
    setInvoices(safeInvoices);
    setClients(safeClients);
    setServices(safeServices);

    const paidInvoices = safeInvoices.filter(i => i.status === "Paid");
    const pendingInvoices = safeInvoices.filter(i => i.status === "Pending");

    setSummary({
      revenueSummary: {
        totalRevenue: safeInvoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0),
        paidRevenue: paidInvoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0),
        pendingRevenue: pendingInvoices.reduce((s, i) => s + Number(i.grandTotal || 0), 0),
      },
      serviceSummary: {
        totalServices: safeServices.length,
        completedServices: safeServices.filter(s => s.status === "Paid").length,
        pendingServices: safeServices.filter(s => s.status === "Pending").length,
      },
    });

    toast.success("Reports loaded successfully");
  } catch (err) {
    console.error(err);
    setError("Failed to load bike reports");
    toast.error("Failed to load reports");
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    fetchData();
  }, []);

  const toggleMode = (m) => {
    setMode(m);
    localStorage.setItem("bikeReportMode", m);
  };

  const handlePrint = () => {
    window.print();
    toast.success("Print dialog opened");
  };

  const handleExport = () => {
    toast.success("Export feature coming soon!");
  };

  const t = tk(isDark);

  if (loading) {
    return (
      <div className={PAGE}>
        <PageLoader isDark={isDark} text="Loading bike reports…" />
      </div>
    );
  }

  const MODES = [
    { key: "analytics", label: "Analytics", icon: FiBarChart2 },
    { key: "reports", label: "Reports", icon: FiFileText },
    { key: "clients", label: "Clients", icon: FiUsers },
  ];

  return (
    <div className={`${PAGE} print:p-0`}>
      <Toaster
        position="top-right"
        toastOptions={{ style: { fontSize: 14 } }}
      />

      <div className="mx-auto max-w-[1600px] space-y-4 sm:space-y-5">
        <PageHeading
          isDark={isDark}
          badge="Business insights"
          title="Reports"
          accent="& analytics."
          subtitle="Track performance, revenue and service insights."
          right={
            <div className="flex gap-2 print:hidden">
              <button
                type="button"
                onClick={handlePrint}
                title="Print report"
                className={`${btnBase} h-10 border-2 px-4 ${t.btnGhost}`}
              >
                <FiPrinter size={14} />
                <span className="hidden sm:inline">Print</span>
              </button>
              <button
                type="button"
                onClick={handleExport}
                title="Export data"
                className={`${btnBase} h-10 border-2 px-4 ${t.btnGhost}`}
              >
                <FiDownload size={14} />
                <span className="hidden sm:inline">Export</span>
              </button>
              <button
                type="button"
                onClick={fetchData}
                title="Refresh data"
                className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
              >
                <FiRefreshCw size={14} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          }
        />

        {error && <ErrorBanner message={error} onRetry={fetchData} />}

        {/* Mode tabs */}
        <div
          className={`flex w-full gap-1 overflow-x-auto rounded-xl border-2 p-1 sm:w-fit print:hidden ${isDark ? "border-white/10 bg-[#000814]/40" : "border-[#CBD5E1] bg-white"}`}
        >
          {MODES.map((m) => {
            const on = mode === m.key;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => toggleMode(m.key)}
                className={`flex h-9 flex-1 shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-[12px] font-black uppercase tracking-wider transition sm:flex-none ${
                  on
                    ? t.chipNavy
                    : `${t.muted} ${isDark ? "hover:text-white" : "hover:text-[#001F3F]"}`
                }`}
              >
                <m.icon size={12} />
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        {mode === "analytics" && (
          <BikeAnalyticsView
            invoices={invoices}
            services={services}
            clients={clients}
            isDark={isDark}
          />
        )}

        {mode === "reports" && (
          <BikeReportsList
            invoices={invoices}
            clients={clients}
            services={services}
            isDark={isDark}
          />
        )}

        {mode === "clients" && (
          <BikeClientsReport clients={clients} isDark={isDark} />
        )}
      </div>
    </div>
  );
}