// client/src/bikePages/StaffSalary/SalaryPage.jsx
import React, { useState, useEffect } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import {
  FiEdit,
  FiTrash2,
  FiCalendar,
  FiUsers,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiPlus,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import { Toaster, toast } from "react-hot-toast";
import api from "../../utils/axiosInstance";
import AddSalaryModal from "./AddStaff";
import SalaryHistoryModal from "./SalaryHistory";
import PayslipModal from "./Components/PayslipModal";
import {
  PageHeading,
  SearchBox,
  StatCard,
  EmptyState,
  ConfirmDialog,
  tk,
  btnBase,
  statusClass,
} from "../bikeUi";

const DAYS_IN_YEAR = 365;

const calculatePerDaySalary = (annualSalary) => {
  if (!annualSalary) return 0;
  return annualSalary / DAYS_IN_YEAR;
};

const calculateDeductions = (annualSalary, leaves) => {
  if (!annualSalary || !leaves) return 0;
  const perDay = calculatePerDaySalary(annualSalary);
  return Math.round(perDay * leaves);
};

const calculateNetSalary = (salary) => {
  const monthlySalary = salary.annualSalary ? Math.round(salary.annualSalary / 12) : 0;
  const deduction = calculateDeductions(salary.annualSalary, salary.leaves);
  return Math.round(monthlySalary + salary.bonus - deduction);
};

const SalaryManagement = () => {
  const { isDark } = useTheme();
  const [salaries, setSalaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [selectedSalary, setSelectedSalary] = useState(null);
  const [showPayslip, setShowPayslip] = useState(false);
  const [payslipSalary, setPayslipSalary] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  // { type: "pay" | "delete", salary } – asked in the ConfirmDialog
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    fetchSalaries();
    fetchCurrentUser();
  }, []);

  const onViewPayslip = (salary) => {
    setPayslipSalary(salary);
    setShowPayslip(true);
  };


  const fetchCurrentUser = async () => {
  try {
    const res = await api.get("/api/auth/profile");
    setCurrentUser(res.data);
  } catch (err) {
    console.error("Failed to load user profile");
  }
};

  const fetchSalaries = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/bike-staff-salary");
      setSalaries(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load salaries");
    } finally {
      setLoading(false);
    }
  };

  const handlePaySalary = async (salaryId) => {
    try {
      await api.post(`/api/bike-staff-salary/${salaryId}/pay`);
      toast.success("Salary marked as paid successfully");
      fetchSalaries();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to pay salary");
    }
  };

  // eslint-disable-next-line no-unused-vars
  const handleDeleteSalary = async (salaryId, staffName) => {
    try {
      await api.delete(`/api/bike-staff-salary/${salaryId}`);
      toast.success("Salary record deleted successfully");
      fetchSalaries();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete salary");
    }
  };

  const filteredSalaries = salaries.filter((s) =>
    [s.staff?.name, s.staff?.role].join(" ").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const pendingCount = salaries.filter((s) => s.status === "pending").length;
  const paidCount = salaries.filter((s) => s.status === "paid").length;
  const totalExpense = salaries.reduce((sum, s) => sum + calculateNetSalary(s), 0);

  const t = tk(isDark);
  const iconBtn = `flex h-8 w-8 items-center justify-center rounded-lg border-2 transition`;
  const statusPill = (s) => (
    <span
      className={`inline-block rounded-full border px-2.5 py-0.5 text-[12px] font-bold ${statusClass(s.status === "paid" ? "paid" : "pending")}`}
    >
      {s.status === "paid" ? "Paid" : "Pending"}
    </span>
  );

  const actions = (s) => (
    <div className="flex items-center justify-end gap-1.5">
      <button
        type="button"
        onClick={() => {
          setSelectedSalary(s);
          setShowHistoryModal(true);
        }}
        className={`${iconBtn} ${t.btnGhost}`}
        title="View history"
      >
        <FiClock size={14} />
      </button>
      {s.status === "pending" && (
        <button
          type="button"
          onClick={() => setConfirm({ type: "pay", salary: s })}
          className={`${iconBtn} border-green-500/30 text-green-600 hover:bg-green-500/10`}
          title="Mark as paid"
        >
          <FiCheckCircle size={14} />
        </button>
      )}
      {s.status === "paid" && (
        <button
          type="button"
          onClick={() => onViewPayslip(s)}
          className={`${iconBtn} ${t.btnGhost}`}
          title="View payslip"
        >
          <FiFileText size={14} />
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          setSelectedSalary(s);
          setShowAddModal(true);
        }}
        className={`${iconBtn} ${t.btnGhost}`}
        title="Edit"
      >
        <FiEdit size={14} />
      </button>
      <button
        type="button"
        onClick={() => setConfirm({ type: "delete", salary: s })}
        className={`${iconBtn} border-red-500/30 text-red-500 hover:bg-red-500/10`}
        title="Delete"
      >
        <FiTrash2 size={14} />
      </button>
    </div>
  );

  const addBtn = (
    <button
      type="button"
      onClick={() => {
        setSelectedSalary(null);
        setShowAddModal(true);
      }}
      className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
    >
      <FiPlus size={14} /> Add salary entry
    </button>
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <Toaster
        position="top-right"
        toastOptions={{ style: { fontSize: 14 } }}
      />

      <PageHeading
        isDark={isDark}
        badge="Payroll"
        title="Salary"
        accent="management."
        subtitle="Process and track employee compensation."
        right={addBtn}
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Total entries"
          value={salaries.length}
          icon={FiUsers}
          isDark={isDark}
        />
        <StatCard
          title="Pending payments"
          value={pendingCount}
          icon={FiClock}
          tone="amber"
          isDark={isDark}
        />
        <StatCard
          title="Paid"
          value={paidCount}
          icon={FiCheckCircle}
          tone="green"
          isDark={isDark}
        />
        <StatCard
          title="Total expense"
          value={totalExpense.toLocaleString()}
          icon={FaRupeeSign}
          currency
          isDark={isDark}
        />
      </div>

      {/* Search Bar */}
      <div className={`rounded-2xl border-2 p-3 sm:p-4 ${t.card}`}>
        <SearchBox
          isDark={isDark}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={() => setSearchQuery("")}
          placeholder="Search by staff name or role…"
        />
      </div>

      {/* Salary Table */}
      {loading ? (
        <div className={`space-y-2 rounded-2xl border-2 p-3 ${t.card}`}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className={`h-16 animate-pulse rounded-xl ${isDark ? "bg-white/5" : "bg-slate-100"}`}
            />
          ))}
        </div>
      ) : filteredSalaries.length === 0 ? (
        <EmptyState
          isDark={isDark}
          icon={FaRupeeSign}
          title={searchQuery ? "No matches" : "No salary entries yet"}
          text={
            searchQuery
              ? "No salary entries found for this search."
              : "Add a salary entry for a staff member to get started."
          }
          action={!searchQuery && addBtn}
        />
      ) : (
        <div className={`overflow-hidden rounded-2xl border-2 ${t.card}`}>
          {/* Desktop Table View */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr
                  className={`border-b-2 ${t.line} ${isDark ? "bg-white/5" : "bg-[#F8FAFC]"}`}
                >
                  {[
                    "Employee",
                    "Monthly salary",
                    "Bonus",
                    "Leaves",
                    "Deduction",
                    "Net salary",
                    "Status",
                    "",
                  ].map((h, i) => (
                    <th
                      key={i}
                      className={`whitespace-nowrap px-4 py-3 text-[12px] font-black uppercase tracking-[0.15em] text-slate-400 ${
                        i >= 1 && i <= 5 ? "text-right" : ""
                      }`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredSalaries.map((s) => {
                  const netSalary = calculateNetSalary(s);
                  const monthlySalary = s.annualSalary
                    ? Math.round(s.annualSalary / 12)
                    : 0;
                  const deduction = calculateDeductions(s.annualSalary, s.leaves);

                  return (
                    <tr
                      key={s.id}
                      className={`border-b transition-colors last:border-0 ${
                        isDark
                          ? "border-white/5 hover:bg-white/5"
                          : "border-[#E2E8F0] hover:bg-[#F8FAFC]"
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] font-black ${t.chipNavy}`}
                          >
                            {s.staff?.name?.charAt(0).toUpperCase() || "?"}
                          </div>
                          <div className="min-w-0">
                            <p className={`truncate text-[14px] font-bold ${t.heading}`}>
                              {s.staff?.name || "Unknown"}
                            </p>
                            <p className={`text-[12px] ${t.muted}`}>
                              {s.staff?.role || "No role"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <p className={`text-[14px] font-bold ${t.heading}`}>
                          ₹{monthlySalary.toLocaleString()}
                        </p>
                        <p className={`text-[12px] ${t.muted}`}>
                          ₹{Math.round(calculatePerDaySalary(s.annualSalary))}/day
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-[14px] font-bold text-green-600">
                        +₹{s.bonus.toLocaleString()}
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right text-[14px] ${t.body}`}>
                        {s.leaves} days
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right text-[14px] font-bold text-red-500">
                        -₹{deduction.toLocaleString()}
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 text-right text-[14px] font-black ${t.heading}`}>
                        ₹{netSalary.toLocaleString()}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {statusPill(s)}
                        {s.status === "paid" && s.lastPaid && (
                          <p className={`mt-0.5 text-[12px] ${t.muted}`}>
                            {new Date(s.lastPaid).toLocaleDateString()}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">{actions(s)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-2 sm:p-3 lg:hidden">
            {filteredSalaries.map((s) => {
              const netSalary = calculateNetSalary(s);
              const monthlySalary = s.annualSalary
                ? Math.round(s.annualSalary / 12)
                : 0;
              const deduction = calculateDeductions(s.annualSalary, s.leaves);

              return (
                <div key={s.id} className={`rounded-xl border-2 p-3 ${t.inner}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[14px] font-black ${t.chipNavy}`}
                      >
                        {s.staff?.name?.charAt(0).toUpperCase() || "?"}
                      </div>
                      <div className="min-w-0">
                        <p className={`truncate text-[14px] font-black ${t.heading}`}>
                          {s.staff?.name || "Unknown"}
                        </p>
                        <p className={`truncate text-[12px] ${t.muted}`}>
                          {s.staff?.role || "No role"}
                        </p>
                      </div>
                    </div>
                    {statusPill(s)}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {[
                      ["Monthly", `₹${monthlySalary.toLocaleString()}`, t.heading],
                      ["Bonus", `+₹${s.bonus.toLocaleString()}`, "text-green-600"],
                      ["Leaves", `${s.leaves} days`, t.heading],
                      ["Deduction", `-₹${deduction.toLocaleString()}`, "text-red-500"],
                    ].map(([l, v, c]) => (
                      <div
                        key={l}
                        className={`rounded-lg border px-2.5 py-1.5 ${isDark ? "border-white/10" : "border-[#E2E8F0] bg-white"}`}
                      >
                        <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                          {l}
                        </p>
                        <p className={`text-[14px] font-bold ${c}`}>{v}</p>
                      </div>
                    ))}
                  </div>

                  <div
                    className={`mt-3 flex items-center justify-between gap-2 border-t-2 pt-3 ${t.line}`}
                  >
                    <div>
                      <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                        Net salary
                      </p>
                      <p className={`text-[16px] font-black ${t.heading}`}>
                        ₹{netSalary.toLocaleString()}
                      </p>
                      {s.status === "paid" && s.lastPaid && (
                        <p className={`flex items-center gap-1 text-[12px] ${t.muted}`}>
                          <FiCalendar size={12} /> Paid on{" "}
                          {new Date(s.lastPaid).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                    {actions(s)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showAddModal && (
        <AddSalaryModal
          salary={selectedSalary}
          onClose={() => {
            setShowAddModal(false);
            setSelectedSalary(null);
          }}
          onSave={fetchSalaries}
          isDark={isDark}
        />
      )}

      {showHistoryModal && (
        <SalaryHistoryModal
          staff={selectedSalary?.staff}
          onClose={() => {
            setShowHistoryModal(false);
            setSelectedSalary(null);
          }}
          isDark={isDark}
        />
      )}

      {showPayslip && (
        <PayslipModal
          salary={payslipSalary}
          user={currentUser}
          onClose={() => setShowPayslip(false)}
        />
      )}

      <ConfirmDialog
        isDark={isDark}
        open={!!confirm}
        tone={confirm?.type === "pay" ? "success" : "danger"}
        title={confirm?.type === "pay" ? "Mark salary as paid?" : "Delete salary record?"}
        message={
          confirm?.type === "pay"
            ? `Are you sure you want to mark this salary as paid${confirm?.salary?.staff?.name ? ` for ${confirm.salary.staff.name}` : ""}?`
            : `Are you sure you want to delete salary record for ${confirm?.salary?.staff?.name || "this staff member"}?`
        }
        confirmText={confirm?.type === "pay" ? "Mark paid" : "Delete"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const c = confirm;
          setConfirm(null);
          if (c?.type === "pay") handlePaySalary(c.salary.id);
          else if (c?.type === "delete")
            handleDeleteSalary(c.salary.id, c.salary.staff?.name);
        }}
      />
    </div>
  );
};

export default SalaryManagement;