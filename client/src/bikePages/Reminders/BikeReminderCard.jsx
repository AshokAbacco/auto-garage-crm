// bikePages/Reminders/BikeReminderCard.jsx
import React from "react";
import {
  FiCalendar,
  FiClock,
  FiEdit2,
  FiTrash2,
  FiPhone,
  FiCheckCircle,
  FiCircle,
} from "react-icons/fi";
import { useTheme } from "../../contexts/ThemeContext";
import {
  BUCKET_STYLE,
  alertDatesFor,
  bucketOf,
  formatDate,
  formatTime,
  relativeLabel,
} from "./reminderUtils";
import { Plate, tk } from "../bikeUi";

export default function BikeReminderCard({ reminder, onEdit, onDelete }) {
  const { isDark } = useTheme();
  const t = tk(isDark);
  const bike = reminder.bike || {};
  const bucket = bucketOf(reminder.serviceDate);
  const style = BUCKET_STYLE[bucket];
  const time = formatTime(reminder.serviceDate);
  const { d15, d7 } = alertDatesFor(reminder.serviceDate);

  const initials = (bike.ownerName || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const AlertPill = ({ label, date, sent }) => (
    <span
      title={sent ? "Sent to customer" : "Not sent yet"}
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[12px] font-bold ${
        sent
          ? "border-green-500/30 bg-green-500/10 text-green-600"
          : `${t.inner} ${t.muted}`
      }`}
    >
      {sent ? <FiCheckCircle size={12} /> : <FiCircle size={12} />}
      {label} · {formatDate(date).replace(/ \d{4}$/, "")}
    </span>
  );

  const iconBtn = `flex h-8 w-8 items-center justify-center rounded-lg border-2 transition`;

  return (
    <div
      className={`flex flex-col rounded-2xl border-2 p-3 transition-all duration-300 hover:-translate-y-0.5 sm:p-4 ${t.card} ${
        isDark ? "" : "hover:border-[#001F3F]"
      } ${bucket === "past" ? "!border-red-500/30" : ""}`}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[14px] font-black ${t.chipNavy}`}
        >
          {initials}
        </div>

        {/* Main */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className={`truncate text-[14px] font-black ${t.heading}`}>
              {bike.ownerName || "Unknown customer"}
            </p>
            <span
              className={`shrink-0 rounded-full border px-2 py-px text-[12px] font-bold ${isDark ? style.dark : style.light}`}
            >
              {style.label}
            </span>
          </div>
          <p className={`truncate text-[12px] font-semibold ${t.muted}`}>
            {[bike.bikeBrand, bike.bikeModel].filter(Boolean).join(" ") ||
              "Bike"}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Plate value={bike.regNumber} size="sm" />
            {bike.phone && (
              <a
                href={`tel:${bike.phone}`}
                className={`inline-flex items-center gap-1 text-[12px] font-medium ${t.body} hover:underline`}
              >
                <FiPhone size={12} className="text-slate-400" /> {bike.phone}
              </a>
            )}
          </div>
        </div>
      </div>

      {reminder.note && (
        <p
          className={`mt-3 line-clamp-2 rounded-xl border-2 px-3 py-2 text-[14px] ${t.inner} ${t.body}`}
        >
          {reminder.note}
        </p>
      )}

      <div
        className={`mt-3 flex flex-wrap items-center gap-1.5 rounded-xl border-2 px-3 py-2 ${t.inner}`}
      >
        <span
          className={`inline-flex items-center gap-1 text-[14px] font-black ${t.heading}`}
        >
          <FiCalendar size={12} className="text-slate-400" />{" "}
          {formatDate(reminder.serviceDate)}
        </span>
        {time && (
          <span
            className={`inline-flex items-center gap-1 text-[12px] font-bold ${t.body}`}
          >
            <FiClock size={12} className="text-slate-400" /> {time}
          </span>
        )}
        <span
          className={`ml-auto text-[12px] font-bold ${bucket === "past" ? "text-red-500" : t.muted}`}
        >
          {relativeLabel(reminder.serviceDate)}
        </span>
      </div>

      <div
        className={`mt-3 flex items-center justify-between gap-2 border-t-2 pt-3 ${t.line}`}
      >
        <div className="flex flex-wrap gap-1.5">
          <AlertPill label="15-day" date={d15} sent={reminder.sent15} />
          <AlertPill label="7-day" date={d7} sent={reminder.sent7} />
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={() => onEdit(reminder)}
            title="Edit"
            aria-label="Edit reminder"
            className={`${iconBtn} ${t.btnGhost}`}
          >
            <FiEdit2 size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(reminder)}
            title="Delete"
            aria-label="Delete reminder"
            className={`${iconBtn} border-red-500/30 text-red-500 hover:bg-red-500/10`}
          >
            <FiTrash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}