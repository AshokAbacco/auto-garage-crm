import React, { useState } from "react";
import {
  FiX,
  FiUser,
  FiMail,
  FiPhone,
  FiMapPin,
  FiBriefcase,
  FiUserPlus,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import {
  FieldLabel,
  tk,
  btnBase,
  inputClass,
  textAreaClass,
} from "../bikeUi";

const AddEditStaffModal = ({ staff, staffList = [], onClose, onSave, isDark }) => {
  const [formData, setFormData] = useState({
    name: staff?.name || "",
    email: staff?.email || "",
    phone: staff?.phone || "",
    address: staff?.address || "",
    annualSalary: staff?.annualSalary || "",
    role: staff?.role || "",
  });

  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };
const handleSubmit = (e) => {
  e.preventDefault();

  // Only check while ADDING (not editing)
  if (!staff) {
    const exists = staffList.some(s =>
      s.name?.toLowerCase() === formData.name.toLowerCase() &&
      s.email?.toLowerCase() === formData.email.toLowerCase()
    );

    if (exists) {
      alert("Staff with same name and email already exists");
      return;
    }
  }

  onSave({
    ...formData,
    annualSalary: Number(formData.annualSalary),
  });
};


  const t = tk(isDark);
  const input = inputClass(isDark);

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#000814]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        onSubmit={handleSubmit}
        className={`flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border-2 sm:rounded-2xl ${t.card}`}
      >
        {/* Header */}
        <div
          className={`flex items-center gap-3 border-b-2 px-4 py-3 ${t.cardHead}`}
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
          >
            <FiUserPlus size={14} />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              className={`truncate text-[14px] font-black uppercase tracking-tight ${t.heading}`}
            >
              {staff ? "Edit staff member" : "Add new staff member"}
            </h3>
            <p className={`truncate text-[12px] ${t.muted}`}>
              {staff ? "Update employee information" : "Add a new team member"}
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
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <FieldLabel isDark={isDark} icon={<FiUser size={12} />} label="Full name" required />
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => handleChange("name", e.target.value)}
                className={input}
                placeholder="Enter full name"
              />
            </div>

            <div>
              <FieldLabel isDark={isDark} icon={<FiBriefcase size={12} />} label="Role" required />
              <input
                type="text"
                required
                value={formData.role}
                onChange={(e) => handleChange("role", e.target.value)}
                className={input}
                placeholder="e.g. Mechanic, Manager"
              />
            </div>

            <div>
              <FieldLabel isDark={isDark} icon={<FiMail size={12} />} label="Email" />
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleChange("email", e.target.value)}
                className={input}
                placeholder="email@example.com"
              />
            </div>

            <div>
              <FieldLabel isDark={isDark} icon={<FiPhone size={12} />} label="Phone number" />
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => handleChange("phone", e.target.value)}
                className={input}
                placeholder="+91 XXXXX XXXXX"
              />
            </div>

            <div className="md:col-span-2">
              <FieldLabel isDark={isDark} icon={<FaRupeeSign size={12} />} label="Annual salary (₹)" required />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_200px]">
                <input
                  type="number"
                  required
                  value={formData.annualSalary}
                  onChange={(e) => handleChange("annualSalary", e.target.value)}
                  className={input}
                  placeholder="Enter annual salary"
                />
                <div
                  className={`flex h-11 items-center justify-between gap-2 rounded-xl border-2 px-3 ${t.inner}`}
                >
                  <span className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                    Monthly
                  </span>
                  <span className={`text-[14px] font-black ${t.heading}`}>
                    ₹
                    {formData.annualSalary
                      ? (formData.annualSalary / 12).toLocaleString("en-IN", {
                          maximumFractionDigits: 0,
                        })
                      : "0"}
                  </span>
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <FieldLabel isDark={isDark} icon={<FiMapPin size={12} />} label="Address" />
              <textarea
                rows={3}
                value={formData.address}
                onChange={(e) => handleChange("address", e.target.value)}
                className={textAreaClass(isDark)}
                placeholder="Enter complete address"
              />
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className={`grid grid-cols-2 gap-2 border-t-2 p-3 sm:p-4 ${t.line}`}>
          <button
            type="button"
            onClick={onClose}
            className={`${btnBase} h-11 border-2 ${t.btnGhost}`}
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`${btnBase} h-11 ${t.btnPrimary} shadow-xl`}
          >
            {staff ? "Update staff" : "Add staff"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddEditStaffModal;