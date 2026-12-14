import React, { useState, useEffect } from "react";
import { FiX, FiClock, FiCalendar, FiTrendingUp } from "react-icons/fi";
import { SearchBox, tk, btnBase } from "../bikeUi";
import api from "../../utils/axiosInstance";

const SalaryHistoryModal = ({ staff, onClose, isDark }) => {
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (staff) fetchHistory();
  }, [staff]);

  const fetchHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await api.get(`/api/bike-staff-salary/${staff.id}/history`);
      setHistory(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching history:", err);
      setHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  if (!staff) return null;

  const getPaidLabel = (record) => {
    if (record.paidDate) {
      return new Date(record.paidDate).toLocaleDateString();
    }

    const [m, y] = record.month.split(" ");
    const recordDate = new Date(`${m} 1, ${y}`);
    const now = new Date();
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    return recordDate < currentMonthStart ? "Hold" : "Pending";
  };

  const sortedHistory = [...history].sort((a, b) => {
    const getDate = (rec) => {
      const [m, y] = rec.month.split(" ");
      return new Date(`${m} 1, ${y}`);
    };
    return getDate(b) - getDate(a);
  });

  const filteredHistory = showAll
    ? sortedHistory.filter((rec) => rec.month.toLowerCase().includes(search.toLowerCase()))
    : sortedHistory.slice(0, 3);

  const t = tk(isDark);

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#000814]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        className={`flex w-full flex-col overflow-hidden rounded-t-2xl border-2 sm:rounded-2xl ${
          showAll ? "max-h-[95vh] max-w-6xl" : "max-h-[92vh] max-w-3xl"
        } ${t.card}`}
      >
        {/* Header */}
        <div
          className={`flex items-center gap-3 border-b-2 px-4 py-3 ${t.cardHead}`}
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
          >
            <FiClock size={14} />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              className={`truncate text-[14px] font-black uppercase tracking-tight ${t.heading}`}
            >
              Salary history
            </h3>
            <p className={`truncate text-[12px] ${t.muted}`}>{staff.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`flex h-8 w-8 items-center justify-center rounded-xl border-2 ${t.btnGhost}`}
          >
            <FiX size={14} />
          </button>
        </div>

        {/* Search */}
        {showAll && (
          <div className="px-4 pt-4">
            <SearchBox
              isDark={isDark}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              placeholder="Search by month or year (e.g. Jan 2026)"
            />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {loadingHistory ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className={`h-28 animate-pulse rounded-xl ${isDark ? "bg-white/5" : "bg-slate-100"}`}
                />
              ))}
            </div>
          ) : filteredHistory.length > 0 ? (
            <div
              className={`grid gap-3 ${showAll ? "grid-cols-1 lg:grid-cols-2 xl:grid-cols-3" : "grid-cols-1"}`}
            >
              {filteredHistory.map((record, index) => {
                const paid = getPaidLabel(record);
                return (
                  <div
                    key={index}
                    className={`rounded-xl border-2 p-3 ${t.inner}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
                        >
                          <FiCalendar size={14} />
                        </div>
                        <div>
                          <p className={`text-[14px] font-black ${t.heading}`}>
                            {record.month}
                          </p>
                          <span
                            className={`mt-0.5 inline-block rounded-full border px-2 py-px text-[12px] font-bold ${
                              paid === "Hold"
                                ? "border-red-500/30 bg-red-500/10 text-red-500"
                                : paid === "Pending"
                                  ? "border-amber-500/30 bg-amber-500/10 text-amber-600"
                                  : "border-green-500/30 bg-green-500/10 text-green-600"
                            }`}
                          >
                            {paid === "Hold" || paid === "Pending"
                              ? paid
                              : `Paid ${paid}`}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                          Net salary
                        </p>
                        <p className={`text-[16px] font-black ${t.heading}`}>
                          ₹{Math.round(record.netSalary || 0).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`mt-3 grid grid-cols-3 gap-2 border-t-2 pt-3 ${t.line}`}
                    >
                      {[
                        ["Base", `₹${record.baseSalary.toLocaleString()}`, t.heading],
                        ["Bonus", `+₹${record.bonus.toLocaleString()}`, "text-green-600"],
                        ["Deduct", `-₹${record.deductions.toLocaleString()}`, "text-red-500"],
                      ].map(([l, v, c]) => (
                        <div key={l}>
                          <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                            {l}
                          </p>
                          <p className={`text-[14px] font-bold ${c}`}>{v}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center">
              <div
                className={`mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl ${isDark ? "bg-white/5 text-slate-500" : "bg-[#F8FAFC] text-slate-400"}`}
              >
                <FiClock size={16} />
              </div>
              <p className={`text-[14px] font-semibold ${t.muted}`}>
                No salary history found
              </p>
            </div>
          )}
        </div>

        {/* Show All Button */}
        {history.length > 3 && (
          <div className={`flex justify-end border-t-2 p-3 sm:p-4 ${t.line}`}>
            <button
              type="button"
              onClick={() => {
                setShowAll(!showAll);
                setSearch("");
              }}
              className={`${btnBase} h-10 px-4 ${t.btnPrimary}`}
            >
              <FiTrendingUp size={14} />
              {showAll ? "Show last 3 months" : "Show all history"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SalaryHistoryModal;