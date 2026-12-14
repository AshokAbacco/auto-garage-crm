import React, { useState, useEffect } from "react";
import { FiX, FiUser, FiGift, FiCalendar, FiInfo } from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import { FieldLabel, tk, btnBase, inputClass } from "../bikeUi";
import { toast } from "react-hot-toast";
import api from "../../utils/axiosInstance";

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

const AddSalaryModal = ({ salary, onClose, onSave, isDark }) => {
  const [staffList, setStaffList] = useState([]);
  const [formData, setFormData] = useState({
    staffId: "",
    annualSalary: "",
    bonus: "",
    leaves: "",
    deductions: ""
  });

  const [selectedStaffData, setSelectedStaffData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [salaryList, setSalaryList] = useState([]);

  useEffect(() => {
    fetchStaff();
  }, []);

  // Initialize form data when editing
  useEffect(() => {
    if (salary) {
      setFormData({
        staffId: salary.staffId?.toString() || "",
        annualSalary: salary.annualSalary?.toString() || "",
        bonus: salary.bonus?.toString() || "0",
        leaves: salary.leaves?.toString() || "0",
        deductions: salary.deductions?.toString() || "0"
      });
    }
  }, [salary]);

  useEffect(() => {
    if (formData.staffId) {
      const staff = staffList.find((s) => s.id === Number(formData.staffId));
      setSelectedStaffData(staff);
    } else {
      setSelectedStaffData(null);
    }
  }, [formData.staffId, staffList]);

const fetchStaff = async () => {
  try {
    const staffRes = await api.get("/api/staff");
    const salaryRes = await api.get("/api/bike-staff-salary");

    const allStaff = Array.isArray(staffRes.data) ? staffRes.data : [];
    const allSalaries = Array.isArray(salaryRes.data) ? salaryRes.data : [];

    const staffIdsWithSalary = allSalaries.map(s => s.staffId);

    // remove staff who already have salary
    const filteredStaff = allStaff.filter(
      staff => !staffIdsWithSalary.includes(staff.id)
    );

    setStaffList(filteredStaff);
  } catch (err) {
    toast.error("Failed to load staff list");
  }
};


  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.staffId) {
      toast.error("Please select a staff member");
      return;
    }

    try {
      setLoading(true);
      const payload = {
        staffId: Number(formData.staffId),
        annualSalary: selectedStaffData?.annualSalary || 0,
        bonus: Number(formData.bonus) || 0,
        leaves: Number(formData.leaves) || 0,
        deductions: calculateDeductions(
          selectedStaffData?.annualSalary || 0,
          formData.leaves
        ),
        status: salary?.status || "pending",
      };

      if (salary) {
        await api.put(`/api/bike-staff-salary/${salary.id}`, payload);
        toast.success("Salary entry updated successfully");
      } else {
        await api.post("/api/bike-staff-salary", payload);
        toast.success("Salary entry added successfully");
      }

      onSave();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save salary entry");
    } finally {
      setLoading(false);
    }
  };

  const perDaySalary = selectedStaffData ? calculatePerDaySalary(selectedStaffData.annualSalary) : 0;
  const deductions = selectedStaffData ? calculateDeductions(selectedStaffData.annualSalary, formData.leaves) : 0;
  const monthlySalary = selectedStaffData ? selectedStaffData.annualSalary / 12 : 0;
  const netSalary = monthlySalary + Number(formData.bonus || 0) - deductions;

  const t = tk(isDark);
  const input = inputClass(isDark);
  const money0 = (v) =>
    Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#000814]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        onSubmit={handleSubmit}
        className={`flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border-2 sm:rounded-2xl ${t.card}`}
      >
        {/* Header */}
        <div
          className={`flex items-center gap-3 border-b-2 px-4 py-3 ${t.cardHead}`}
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
          >
            <FaRupeeSign size={14} />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              className={`truncate text-[14px] font-black uppercase tracking-tight ${t.heading}`}
            >
              {salary ? "Edit salary entry" : "Add salary entry"}
            </h3>
            <p className={`truncate text-[12px] ${t.muted}`}>
              {salary
                ? "Update employee salary details"
                : "Create new salary record"}
            </p>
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

        {/* Form */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Staff Selection */}
          <div>
            <FieldLabel
              isDark={isDark}
              icon={<FiUser size={12} />}
              label="Select staff member"
              required
            />
            <select
              required
              value={formData.staffId}
              onChange={(e) => handleChange("staffId", e.target.value)}
              disabled={!!salary}
              className={inputClass(
                isDark,
                salary ? "cursor-not-allowed opacity-60" : "cursor-pointer",
              )}
            >
              <option value="">-- Select staff --</option>
              {staffList.map((staff) => (
                <option key={staff.id} value={staff.id}>
                  {staff.name} - {staff.role}
                </option>
              ))}
            </select>
            {salary && (
              <p className={`mt-1 text-[12px] ${t.muted}`}>
                Staff cannot be changed when editing
              </p>
            )}
          </div>

          {/* Staff Details */}
          {selectedStaffData && (
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {[
                { label: "Role", value: selectedStaffData.role },
                {
                  label: "Annual salary",
                  value: `₹${selectedStaffData.annualSalary.toLocaleString()}`,
                },
                { label: "Monthly salary", value: `₹${money0(monthlySalary)}` },
                { label: "Per day", value: `₹${perDaySalary.toFixed(2)}` },
              ].map((item) => (
                <div key={item.label} className={`rounded-xl border-2 p-3 ${t.inner}`}>
                  <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                    {item.label}
                  </p>
                  <p className={`truncate text-[14px] font-black ${t.heading}`}>
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Salary Fields */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <FieldLabel isDark={isDark} icon={<FiGift size={12} />} label="Bonus (₹)" />
              <input
                type="number"
                min="0"
                value={formData.bonus}
                onChange={(e) => handleChange("bonus", e.target.value)}
                className={input}
                placeholder="Enter bonus amount"
              />
            </div>

            <div>
              <FieldLabel
                isDark={isDark}
                icon={<FiCalendar size={12} />}
                label="Leaves taken (days)"
              />
              <input
                type="number"
                min="0"
                value={formData.leaves}
                onChange={(e) => handleChange("leaves", e.target.value)}
                className={input}
                placeholder="Enter number of leaves"
              />
            </div>
          </div>

          {/* Totals */}
          <div
            className={`grid grid-cols-2 gap-3 rounded-xl border-2 p-4 ${t.inner}`}
          >
            <div>
              <p className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
                Leave deduction
              </p>
              <p className="text-[16px] font-black text-red-500">
                − ₹{deductions.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
                Net salary
              </p>
              <p className={`text-[18px] font-black ${t.heading}`}>
                ₹{money0(netSalary)}
              </p>
            </div>
          </div>

          {/* Calculation Note */}
          {selectedStaffData && (
            <div className={`rounded-xl border-2 p-3 text-[12px] ${t.inner} ${t.body}`}>
              <p className={`mb-1 flex items-center gap-1.5 font-black uppercase tracking-wider ${t.heading}`}>
                <FiInfo size={12} /> How it's calculated
              </p>
              <p>
                Net salary = Monthly salary (₹{money0(monthlySalary)}) + Bonus (₹
                {Number(formData.bonus || 0).toLocaleString()}) − Leave deduction
                (₹{deductions.toLocaleString()})
              </p>
              <p>
                Leave deduction = Per day salary (₹{perDaySalary.toFixed(2)}) ×
                Leaves ({formData.leaves || 0})
              </p>
            </div>
          )}
        </div>

        {/* Buttons */}
        <div className={`grid grid-cols-2 gap-2 border-t-2 p-3 sm:p-4 ${t.line}`}>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className={`${btnBase} h-11 border-2 ${t.btnGhost}`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || !formData.staffId}
            className={`${btnBase} h-11 ${t.btnPrimary} shadow-xl`}
          >
            {loading ? "Saving…" : salary ? "Update entry" : "Add entry"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddSalaryModal;