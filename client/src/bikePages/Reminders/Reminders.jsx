// bikePages/Reminders/Reminders.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiBell,
  FiPlus,
  FiAlertCircle,
  FiCalendar,
  FiClock,
  FiRefreshCw,
} from "react-icons/fi";
import { Toaster, toast } from "react-hot-toast";
import { useTheme } from "../../contexts/ThemeContext";
import api from "../../utils/axiosInstance";
import {
  PAGE,
  PageHeading,
  SearchBox,
  EmptyState,
  SkeletonGrid,
  ConfirmDialog,
  tk,
  btnBase,
} from "../bikeUi";

import BikeReminderForm from "./BikeReminderForm";
import BikeReminderCard from "./BikeReminderCard";
import { bucketOf } from "./reminderUtils";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "past", label: "Overdue" },
  { key: "today", label: "Today" },
  { key: "tomorrow", label: "Tomorrow" },
  { key: "week", label: "This week" },
  { key: "later", label: "Upcoming" },
];

export default function BikeReminders() {
  const { isDark } = useTheme();

  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);
  const [loadingClients, setLoadingClients] = useState(true);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  /* ---------------- data ---------------- */
  const fetchReminders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/bike-reminders");
      setReminders(res.data?.data || []);
    } catch (err) {
      console.error("Fetch reminders error:", err);
      toast.error(err.response?.data?.message || "Failed to load reminders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReminders();
    api
      .get("/api/bikes")
      .then((res) =>
        setClients(Array.isArray(res.data) ? res.data : res.data?.data || []),
      )
      .catch((err) => {
        console.error("Fetch bikes error:", err);
        toast.error("Failed to load bikes");
      })
      .finally(() => setLoadingClients(false));
  }, [fetchReminders]);

  /* ---------------- derived ---------------- */
  const counts = useMemo(() => {
    const c = {
      all: reminders.length,
      past: 0,
      today: 0,
      tomorrow: 0,
      week: 0,
      later: 0,
    };
    reminders.forEach((r) => (c[bucketOf(r.serviceDate)] += 1));
    return c;
  }, [reminders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reminders.filter((r) => {
      if (filter !== "all" && bucketOf(r.serviceDate) !== filter) return false;
      if (!q) return true;
      const b = r.bike || {};
      return [
        b.ownerName,
        b.bikeBrand,
        b.bikeModel,
        b.regNumber,
        b.phone,
        r.note,
      ]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [reminders, search, filter]);

  // Overdue first (most recent at top), then upcoming soonest first
  const sorted = useMemo(() => {
    const past = filtered
      .filter((r) => bucketOf(r.serviceDate) === "past")
      .sort((a, b) => new Date(b.serviceDate) - new Date(a.serviceDate));
    const upcoming = filtered
      .filter((r) => bucketOf(r.serviceDate) !== "past")
      .sort((a, b) => new Date(a.serviceDate) - new Date(b.serviceDate));
    return filter === "all" ? [...upcoming, ...past] : [...past, ...upcoming];
  }, [filtered, filter]);

  /* ---------------- actions ---------------- */
  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (reminder) => {
    setEditing(reminder);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(`/api/bike-reminders/${deleting.id}`);
      toast.success("Reminder deleted");
      setReminders((prev) => prev.filter((r) => r.id !== deleting.id));
    } catch (err) {
      console.error("Delete reminder error:", err);
      toast.error(err.response?.data?.message || "Failed to delete reminder");
    } finally {
      setDeleting(null);
    }
  };

  /* ---------------- styles ---------------- */
  const t = tk(isDark);

  const stats = [
    { label: "Total", value: counts.all, icon: FiBell, tone: "navy", key: "all" },
    {
      label: "Overdue",
      value: counts.past,
      icon: FiAlertCircle,
      tone: "red",
      key: "past",
    },
    {
      label: "Next 7 days",
      value: counts.today + counts.tomorrow + counts.week,
      icon: FiClock,
      tone: "amber",
      key: "week",
    },
    {
      label: "Upcoming",
      value: counts.later,
      icon: FiCalendar,
      tone: "green",
      key: "later",
    },
  ];
  const toneCls = {
    navy: t.chipNavy,
    red: "bg-red-500/10 text-red-500",
    amber: "bg-amber-500/10 text-amber-600",
    green: "bg-green-500/10 text-green-600",
  };

  const addBtn = (label = "New reminder") => (
    <button
      type="button"
      onClick={openCreate}
      className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
    >
      <FiPlus size={14} /> {label}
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
          badge="Auto service alerts"
          title="Service"
          accent="reminders."
          subtitle="Customers are alerted 15 and 7 days before their service date."
          right={
            <>
              <button
                type="button"
                onClick={fetchReminders}
                title="Refresh"
                aria-label="Refresh reminders"
                className={`${btnBase} h-10 w-10 border-2 ${t.btnGhost}`}
              >
                <FiRefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
              {addBtn()}
            </>
          }
        />

        {/* stats (click to filter) */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => {
            const on = filter === s.key && s.key !== "all";
            return (
              <button
                key={s.label}
                type="button"
                onClick={() =>
                  setFilter(filter === s.key && s.key !== "all" ? "all" : s.key)
                }
                className={`rounded-2xl border-2 p-3 text-left transition-all duration-300 hover:-translate-y-0.5 sm:p-4 ${t.card} ${
                  on
                    ? isDark
                      ? "!border-white/40"
                      : "!border-[#001F3F]"
                    : isDark
                      ? ""
                      : "hover:border-[#001F3F]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12px] font-bold uppercase leading-tight tracking-wider text-slate-400">
                    {s.label}
                  </p>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${toneCls[s.tone]}`}
                  >
                    <s.icon size={14} />
                  </div>
                </div>
                <p
                  className={`mt-2 truncate text-[16px] font-black tracking-tight ${t.heading}`}
                >
                  {s.value}
                </p>
              </button>
            );
          })}
        </div>

        {/* search + filters */}
        <div className={`space-y-3 rounded-2xl border-2 p-3 sm:p-4 ${t.card}`}>
          <SearchBox
            isDark={isDark}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch("")}
            placeholder="Search customer, bike, reg. number, phone or note…"
          />
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {FILTERS.map((f) => {
              const on = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg border-2 px-3 text-[12px] font-black uppercase tracking-wider transition ${
                    on ? `border-transparent ${t.chipNavy}` : t.btnGhost
                  } ${f.key === "past" && !on && counts.past ? "!border-red-500/40 !text-red-500" : ""}`}
                >
                  {f.label}
                  <span
                    className={`rounded px-1 ${on ? (isDark ? "bg-[#001F3F]/10" : "bg-white/20") : isDark ? "bg-white/10" : "bg-slate-100"}`}
                  >
                    {counts[f.key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* list */}
        {loading ? (
          <SkeletonGrid
            isDark={isDark}
            h="h-40"
            cols="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3"
          />
        ) : sorted.length === 0 ? (
          <EmptyState
            isDark={isDark}
            icon={FiBell}
            title={reminders.length ? "No matches" : "No reminders yet"}
            text={
              reminders.length
                ? "Try another search or filter."
                : "Add a reminder and the customer will be alerted before their next service."
            }
            action={!reminders.length && addBtn("Add first reminder")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {sorted.map((r) => (
              <BikeReminderCard
                key={r.id}
                reminder={r}
                onEdit={openEdit}
                onDelete={setDeleting}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add / edit modal */}
      {formOpen && (
        <BikeReminderForm
          reminder={editing}
          clients={clients}
          loadingClients={loadingClients}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={fetchReminders}
        />
      )}

      <ConfirmDialog
        isDark={isDark}
        open={!!deleting}
        title="Delete reminder?"
        message={`The reminder for ${
          deleting?.bike?.ownerName || "this customer"
        } will be removed and no alerts will be sent.`}
        confirmText="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}