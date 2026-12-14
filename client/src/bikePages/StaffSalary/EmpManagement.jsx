import React, { useState, useEffect } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import {
  FiUsers,
  FiUserPlus,
  FiEdit,
  FiTrash2,
  FiMail,
  FiPhone,
  FiMapPin,
  FiBriefcase,
  FiCheckCircle,
  FiClock,
} from "react-icons/fi";
import { Toaster, toast } from "react-hot-toast";
import api from "../../utils/axiosInstance";
import AddEditStaffModal from "./AddEditStaffModal";
import {
  PageHeading,
  SearchBox,
  MiniStat,
  EmptyState,
  SkeletonGrid,
  ConfirmDialog,
  tk,
  btnBase,
  btnDanger,
} from "../bikeUi";

const StaffManagement = () => {
  const { isDark } = useTheme();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [salaryStats, setSalaryStats] = useState({ pending: 0, paid: 0 });
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    fetchStaff();
    fetchSalaryStats();
  }, []);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/staff");
      setStaff(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load staff");
    } finally {
      setLoading(false);
    }
  };

  const fetchSalaryStats = async () => {
    try {
      const res = await api.get("/api/bike-staff-salary");
      const salaryData = Array.isArray(res.data) ? res.data : [];
      setSalaryStats({
        pending: salaryData.filter((s) => s.status === "pending").length,
        paid: salaryData.filter((s) => s.status === "paid").length,
      });
    } catch (err) {
      console.error("Fetch salary stats error:", err);
    }
  };

  const handleSaveStaff = async (formData) => {
    try {
      if (selectedStaff) {
        await api.put(`/api/staff/${selectedStaff.id}`, formData);
        toast.success("Staff updated successfully");
      } else {
        await api.post("/api/staff", formData);
        toast.success("Staff added successfully");
      }
      fetchStaff();
      setShowAddModal(false);
      setSelectedStaff(null);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save staff");
    }
  };

  // asked through the ConfirmDialog below (same delete call as before)
  // eslint-disable-next-line no-unused-vars
  const handleDeleteStaff = async (id, name) => {
    try {
      await api.delete(`/api/staff/${id}`);
      toast.success("Staff deleted successfully");
      fetchStaff();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete staff");
    }
  };

  const filteredStaff = staff.filter((s) =>
    [s.name, s.email, s.phone, s.role].join(" ").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const t = tk(isDark);

  const addBtn = (
    <button
      type="button"
      onClick={() => {
        setSelectedStaff(null);
        setShowAddModal(true);
      }}
      className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
    >
      <FiUserPlus size={14} /> Add staff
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
        badge="Team"
        title="Staff"
        accent="management."
        subtitle="Manage your team members and their details."
        right={addBtn}
      />

      {/* stats + search */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
        <SearchBox
          isDark={isDark}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onClear={() => setSearchQuery("")}
          placeholder="Search by name, email, phone or role…"
        />
        <div className="grid grid-cols-3 gap-2">
          <MiniStat
            isDark={isDark}
            icon={FiUsers}
            label="Employees"
            value={staff.length}
          />
          <MiniStat
            isDark={isDark}
            icon={FiClock}
            label="Salary pending"
            value={salaryStats.pending}
          />
          <MiniStat
            isDark={isDark}
            icon={FiCheckCircle}
            label="Salary paid"
            value={salaryStats.paid}
          />
        </div>
      </div>

      {/* Staff Grid */}
      {loading ? (
        <SkeletonGrid isDark={isDark} h="h-56" />
      ) : filteredStaff.length === 0 ? (
        <EmptyState
          isDark={isDark}
          icon={FiUsers}
          title={searchQuery ? "No matches" : "No staff yet"}
          text={
            searchQuery
              ? "No staff members found for this search."
              : "Add your first team member to get started."
          }
          action={!searchQuery && addBtn}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filteredStaff.map((s) => (
            <StaffCard
              key={s.id}
              staff={s}
              isDark={isDark}
              onEdit={() => {
                setSelectedStaff(s);
                setShowAddModal(true);
              }}
              onDelete={() => setToDelete(s)}
            />
          ))}
        </div>
      )}

      {showAddModal && (
        <AddEditStaffModal
          staff={selectedStaff}
          staffList={staff} // ✅ FIXED HERE
          onClose={() => {
            setShowAddModal(false);
            setSelectedStaff(null);
          }}
          onSave={handleSaveStaff}
          isDark={isDark}
        />
      )}

      <ConfirmDialog
        isDark={isDark}
        open={!!toDelete}
        title="Delete staff member?"
        message={`Are you sure you want to delete ${toDelete?.name || "this staff member"}?`}
        confirmText="Delete"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          const s = toDelete;
          setToDelete(null);
          if (s) handleDeleteStaff(s.id, s.name);
        }}
      />
    </div>
  );
};

const StaffCard = ({ staff, isDark, onEdit, onDelete }) => {
  const t = tk(isDark);
  return (
    <div
      className={`flex flex-col rounded-2xl border-2 p-3 transition-all duration-300 hover:-translate-y-0.5 sm:p-4 ${t.card} ${isDark ? "" : "hover:border-[#001F3F]"}`}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl text-[16px] font-black shadow-lg ${t.chipNavy}`}
          >
            {staff.name.charAt(0).toUpperCase()}
          </div>
          <span
            className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 bg-green-500 ${isDark ? "border-[#001F3F]" : "border-white"}`}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className={`truncate text-[14px] font-black ${t.heading}`}>
            {staff.name}
          </p>
          <span
            className={`mt-0.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[12px] font-bold uppercase tracking-wider ${t.inner} ${t.muted}`}
          >
            <FiBriefcase size={12} /> {staff.role}
          </span>
        </div>
      </div>

      {/* Contact Info */}
      <div className="mt-3 space-y-1.5 text-[12px] font-medium">
        {[
          { icon: FiMail, text: staff.email || "No email", href: staff.email && `mailto:${staff.email}` },
          { icon: FiPhone, text: staff.phone || "No phone", href: staff.phone && `tel:${staff.phone}` },
          { icon: FiMapPin, text: staff.address || "No address" },
        ].map(({ icon: Icon, text, href }, i) => {
          const inner = (
            <>
              <Icon size={12} className="shrink-0 text-slate-400" />
              <span className="truncate">{text}</span>
            </>
          );
          return href ? (
            <a
              key={i}
              href={href}
              className={`flex items-center gap-2 ${t.body} hover:underline`}
            >
              {inner}
            </a>
          ) : (
            <p key={i} className={`flex items-center gap-2 ${t.body}`}>
              {inner}
            </p>
          );
        })}
      </div>

      {/* Salary */}
      <div
        className={`mt-3 flex items-center justify-between rounded-xl border-2 px-3 py-2 ${t.inner}`}
      >
        <span className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
          Annual salary
        </span>
        <span className={`text-[16px] font-black ${t.heading}`}>
          ₹{staff.annualSalary.toLocaleString()}
        </span>
      </div>

      {/* Actions */}
      <div className={`mt-auto grid grid-cols-2 gap-2 border-t-2 pt-3 ${t.line} mt-3`}>
        <button
          type="button"
          onClick={onEdit}
          className={`${btnBase} h-9 border-2 ${t.btnGhost}`}
        >
          <FiEdit size={14} /> Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          className={`${btnBase} h-9 ${btnDanger}`}
        >
          <FiTrash2 size={14} /> Delete
        </button>
      </div>
    </div>
  );
};

export default StaffManagement;