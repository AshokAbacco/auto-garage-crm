import React, { useState } from "react";
import { FiFileText, FiTrash2, FiClock, FiDownload } from "react-icons/fi";
import { ConfirmDialog, Plate, tk, btnBase } from "../../bikeUi";

const OCRHistory = ({ isDark, historyData, onDelete, onClear }) => {
  const [showHistory, setShowHistory] = useState(false);
  // { type: "clear" } | { type: "delete", id }
  const [confirm, setConfirm] = useState(null);
  const t = tk(isDark);
  const count = Array.isArray(historyData) ? historyData.length : 0;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={`text-[12px] font-semibold ${t.muted}`}>
          {count} saved record{count === 1 ? "" : "s"}
        </p>
        <div className="flex gap-2">
          {showHistory && count > 0 && (
            <button
              type="button"
              onClick={() => setConfirm({ type: "clear" })}
              className={`${btnBase} h-9 border-2 border-red-500/30 px-3 text-red-500 hover:bg-red-500/10`}
            >
              <FiTrash2 size={14} /> Clear all
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowHistory(!showHistory)}
            className={`${btnBase} h-9 px-4 ${
              showHistory ? `border-2 ${t.btnGhost}` : t.btnPrimary
            }`}
          >
            <FiClock size={14} />
            {showHistory ? "Hide history" : `Show history (${count})`}
          </button>
        </div>
      </div>

      {showHistory && (
        <div className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
          {count === 0 ? (
            <div className="py-10 text-center">
              <div
                className={`mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl ${isDark ? "bg-white/5 text-slate-500" : "bg-[#F8FAFC] text-slate-400"}`}
              >
                <FiFileText size={16} />
              </div>
              <p className={`text-[14px] font-semibold ${t.muted}`}>
                No records found
              </p>
            </div>
          ) : (
            historyData.map((item) => {
              const parsed = item.parsedData || {};
              const owner =
                parsed.ownerName || parsed.name || "Unknown Owner";
              const regNo = parsed.regNo || parsed.registrationNo || "N/A";
              const confidence =
                typeof item.confidence === "number"
                  ? `${item.confidence.toFixed(1)}%`
                  : "—";
              const date =
                item.createdAt || item.savedDate || new Date().toISOString();

              return (
                <div
                  key={item.id}
                  className={`flex items-start gap-3 rounded-xl border-2 p-3 transition ${t.inner} ${t.hoverRow}`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
                  >
                    <FiFileText size={14} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[14px] font-bold ${t.heading}`}>
                      {owner}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2">
                      <Plate value={regNo} size="sm" />
                      <span className={`text-[12px] font-semibold ${t.muted}`}>
                        Confidence {confidence}
                      </span>
                    </div>
                    <p className={`mt-0.5 text-[12px] ${t.muted}`}>
                      Saved {new Date(date).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-1.5">
                    {/* Download JSON */}
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob(
                          [JSON.stringify(item, null, 2)],
                          { type: "application/json" },
                        );
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `rc_${regNo || item.id}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border-2 transition ${t.btnGhost}`}
                      title="Download JSON"
                    >
                      <FiDownload size={14} />
                    </button>

                    {/* Delete */}
                    <button
                      type="button"
                      onClick={() => setConfirm({ type: "delete", id: item.id })}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-red-500/30 text-red-500 hover:bg-red-500/10"
                      title="Delete"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <ConfirmDialog
        isDark={isDark}
        open={!!confirm}
        title={confirm?.type === "clear" ? "Clear all history?" : "Delete record?"}
        message={
          confirm?.type === "clear"
            ? "All OCR history for this bike will be removed."
            : "This OCR record will be deleted. This action cannot be undone."
        }
        confirmText={confirm?.type === "clear" ? "Clear all" : "Delete"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          const c = confirm;
          setConfirm(null);
          if (c?.type === "clear") onClear();
          else if (c?.type === "delete") onDelete(c.id);
        }}
      />
    </div>
  );
};

export default OCRHistory;