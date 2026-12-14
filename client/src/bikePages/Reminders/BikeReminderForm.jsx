// bikePages/Reminders/BikeReminderForm.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { FiX, FiSearch, FiCheck, FiBell, FiInfo } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { useTheme } from "../../contexts/ThemeContext";
import api from "../../utils/axiosInstance";
import {
  FieldLabel,
  Plate,
  tk,
  btnBase,
  inputClass,
  textAreaClass,
  menuClass,
  optionClass,
} from "../bikeUi";
import {
  addMonths,
  alertDatesFor,
  formatDate,
  toDateInput,
  toISO,
  toTimeInput,
} from "./reminderUtils";

/**
 * Add / edit a bike service reminder (shown as a modal).
 * Props:
 *  - reminder : existing reminder to edit, or null to create
 *  - clients  : list of bikes from /api/bikes
 *  - loadingClients
 *  - onClose()
 *  - onSaved()
 */
export default function BikeReminderForm({
  reminder,
  clients = [],
  loadingClients,
  onClose,
  onSaved,
}) {
  const { isDark } = useTheme();
  const isEdit = Boolean(reminder);

  const [bikeId, setBikeId] = useState(
    reminder?.bikeId ? String(reminder.bikeId) : "",
  );
  const [serviceDate, setServiceDate] = useState(
    reminder ? toDateInput(reminder.serviceDate) : "",
  );
  const [serviceTime, setServiceTime] = useState(
    reminder ? toTimeInput(reminder.serviceDate) : "",
  );
  const [note, setNote] = useState(reminder?.note || "");
  const [saving, setSaving] = useState(false);

  // Searchable bike picker
  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(!isEdit);
  const pickerRef = useRef(null);

  useEffect(() => {
    const onClick = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target))
        setPickerOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const selectedBike =
    clients.find((c) => String(c.id) === bikeId) || reminder?.bike;

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? clients.filter((c) =>
          [
            c.ownerName,
            c.fullName,
            c.regNumber,
            c.bikeBrand,
            c.bikeModel,
            c.phone,
          ]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(q)),
        )
      : clients;
    return list.slice(0, 8);
  }, [clients, query]);

  const todayStr = toDateInput(new Date());
  const alerts = serviceDate
    ? alertDatesFor(new Date(`${serviceDate}T00:00`))
    : null;
  const now = new Date();

  const submit = async (e) => {
    e.preventDefault();
    if (!bikeId) return toast.error("Please select a bike");
    if (!serviceDate) return toast.error("Please choose the service date");

    const payload = {
      bikeId: Number(bikeId),
      serviceDate: toISO(serviceDate, serviceTime),
      note: note.trim() || null,
    };

    try {
      setSaving(true);
      if (isEdit) {
        await api.put(`/api/bike-reminders/${reminder.id}`, payload);
        toast.success("Reminder updated");
      } else {
        await api.post("/api/bike-reminders", payload);
        toast.success("Reminder added");
      }
      onSaved();
      onClose();
    } catch (err) {
      console.error("Save reminder error:", err);
      toast.error(err.response?.data?.message || "Failed to save reminder");
    } finally {
      setSaving(false);
    }
  };

  /* ---------- styles ---------- */
  const t = tk(isDark);
  const muted = t.muted;
  const input = inputClass(isDark);
  const chip = (active) =>
    `h-8 rounded-lg border-2 px-3 text-[12px] font-black uppercase tracking-wider transition ${
      active ? `border-transparent ${t.chipNavy}` : t.btnGhost
    }`;

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#000814]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <form
        onSubmit={submit}
        className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border-2 sm:max-w-lg sm:rounded-2xl ${t.card}`}
      >
        {/* Header */}
        <div
          className={`flex items-center gap-3 border-b-2 px-4 py-3 ${t.cardHead}`}
        >
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
          >
            <FiBell size={14} />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              className={`truncate text-[14px] font-black uppercase tracking-tight ${t.heading}`}
            >
              {isEdit ? "Edit reminder" : "New service reminder"}
            </h2>
            <p className={`truncate text-[12px] ${muted}`}>
              Alerted 15 and 7 days before the service date.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`flex h-8 w-8 items-center justify-center rounded-xl border-2 ${t.btnGhost}`}
            aria-label="Close"
          >
            <FiX size={14} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Bike picker */}
          <div ref={pickerRef} className="relative">
            <FieldLabel isDark={isDark} label="Bike / customer" required />

            {selectedBike && !pickerOpen ? (
              <div
                className={`flex items-center gap-3 rounded-xl border-2 p-3 ${t.inner}`}
              >
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[14px] font-black ${t.chipNavy}`}
                >
                  {(selectedBike.ownerName || selectedBike.fullName || "?")
                    .charAt(0)
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-[14px] font-black ${t.heading}`}>
                    {selectedBike.ownerName || selectedBike.fullName}
                  </p>
                  <p className={`truncate text-[12px] ${muted}`}>
                    {[selectedBike.bikeBrand, selectedBike.bikeModel]
                      .filter(Boolean)
                      .join(" ")}
                  </p>
                </div>
                <Plate value={selectedBike.regNumber} size="sm" />
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen(true);
                    setQuery("");
                  }}
                  className={`${btnBase} h-8 shrink-0 border-2 px-3 ${t.btnGhost}`}
                >
                  Change
                </button>
              </div>
            ) : (
              <>
                <div className="relative">
                  <FiSearch
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    autoFocus={!isEdit}
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPickerOpen(true);
                    }}
                    onFocus={() => setPickerOpen(true)}
                    placeholder={
                      loadingClients
                        ? "Loading bikes…"
                        : "Search name, reg. number, phone…"
                    }
                    className={`${input} pl-10`}
                    disabled={loadingClients}
                  />
                </div>

                {pickerOpen && !loadingClients && (
                  <div className={menuClass(isDark)}>
                    {matches.length === 0 ? (
                      <p className={`px-3 py-3 text-[14px] ${muted}`}>
                        {clients.length
                          ? "No bikes match your search"
                          : "No bikes yet — add a client first"}
                      </p>
                    ) : (
                      matches.map((c) => (
                        <button
                          type="button"
                          key={c.id}
                          onClick={() => {
                            setBikeId(String(c.id));
                            setPickerOpen(false);
                          }}
                          className={optionClass(isDark)}
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-bold">
                              {c.ownerName || c.fullName}
                            </span>
                            <span className={`block truncate text-[12px] ${muted}`}>
                              {[c.bikeBrand, c.bikeModel]
                                .filter(Boolean)
                                .join(" ")}
                              {c.phone ? ` · ${c.phone}` : ""}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            <Plate value={c.regNumber} size="sm" />
                            {String(c.id) === bikeId && (
                              <FiCheck className="text-green-500" size={14} />
                            )}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Date & time */}
          <div>
            <FieldLabel isDark={isDark} label="Next service date" required />
            <div className="mb-2 flex flex-wrap gap-1.5">
              {[1, 3, 6, 12].map((m) => {
                const value = addMonths(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setServiceDate(value)}
                    className={chip(serviceDate === value)}
                  >
                    {m === 12 ? "1 year" : `${m} month${m > 1 ? "s" : ""}`}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                value={serviceDate}
                min={isEdit ? undefined : todayStr}
                onChange={(e) => setServiceDate(e.target.value)}
                className={input}
                required
              />
              <input
                type="time"
                value={serviceTime}
                onChange={(e) => setServiceTime(e.target.value)}
                className={input}
                aria-label="Time (optional)"
              />
            </div>
            <p className={`mt-1 text-[12px] ${muted}`}>Time is optional.</p>
          </div>

          {/* Alert preview */}
          {alerts && (
            <div
              className={`flex gap-3 rounded-xl border-2 p-3 text-[12px] ${t.inner} ${t.body}`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${t.chipNavy}`}
              >
                <FiBell size={14} />
              </span>
              <div className="space-y-0.5">
                <p>
                  15-day alert:{" "}
                  <b className={t.heading}>{formatDate(alerts.d15)}</b>
                  {alerts.d15 < now && (
                    <span className="text-amber-600"> (date already passed)</span>
                  )}
                </p>
                <p>
                  7-day alert:{" "}
                  <b className={t.heading}>{formatDate(alerts.d7)}</b>
                  {alerts.d7 < now && (
                    <span className="text-amber-600"> (date already passed)</span>
                  )}
                </p>
              </div>
            </div>
          )}

          {/* Note */}
          <div>
            <FieldLabel isDark={isDark} label="Note (optional)" />
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              placeholder="e.g. Oil change + chain lubrication due"
              className={textAreaClass(isDark)}
            />
          </div>

          {isEdit && (
            <p className={`flex items-center gap-1.5 text-[12px] ${muted}`}>
              <FiInfo size={12} /> Changing the date resets both alerts so
              they're sent again.
            </p>
          )}
        </div>

        {/* Footer */}
        <div
          className={`grid grid-cols-2 gap-2 border-t-2 p-3 sm:p-4 ${t.line}`}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className={`${btnBase} h-11 border-2 ${t.btnGhost}`}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className={`${btnBase} h-11 ${t.btnPrimary} shadow-xl`}
          >
            {saving ? "Saving…" : isEdit ? "Save changes" : "Add reminder"}
          </button>
        </div>
      </form>
    </div>
  );
}