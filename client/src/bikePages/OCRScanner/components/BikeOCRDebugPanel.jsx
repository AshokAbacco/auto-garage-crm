// client/src/bikePages/OCRScanner/components/BikeOCRDebugPanel.jsx
import React, { useState } from "react";
import { FiZap } from "react-icons/fi";
import { tk } from "../../bikeUi";

const OCRDebugPanel = ({ isDark, debugInfo }) => {
  const [show, setShow] = useState(false);
  const t = tk(isDark);

  if (!debugInfo || Object.keys(debugInfo).length === 0)
    return (
      <p className={`py-6 text-center text-[12px] font-semibold ${t.muted}`}>
        Scan an RC to see its quality report.
      </p>
    );

  const getConfidenceColor = (confidence) => {
    if (confidence >= 80) return "text-green-600";
    if (confidence >= 60) return "text-amber-600";
    return "text-red-500";
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className={`rounded-xl border-2 p-3 ${t.inner}`}>
          <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
            Confidence
          </p>
          <p
            className={`text-[16px] font-black ${getConfidenceColor(debugInfo.confidence)}`}
          >
            {debugInfo.confidence}%
          </p>
          <p className={`text-[12px] font-semibold ${t.muted}`}>
            {debugInfo.quality}
          </p>
        </div>
        <div className={`rounded-xl border-2 p-3 ${t.inner}`}>
          <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
            Fields found
          </p>
          <p className={`text-[16px] font-black ${t.heading}`}>
            {debugInfo.extractedFields}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShow(!show)}
        className={`inline-flex items-center gap-1.5 text-[12px] font-black uppercase tracking-wider ${t.heading} hover:underline`}
      >
        <FiZap size={12} /> {show ? "Hide details" : "Show details"}
      </button>

      {show && (
        <div
          className={`space-y-2 rounded-xl border-2 p-3 text-[12px] ${t.inner} ${t.body}`}
        >
          <p>
            <strong>Confidence:</strong>{" "}
            <span
              className={`font-bold ${getConfidenceColor(debugInfo.confidence)}`}
            >
              {debugInfo.confidence}%
            </span>{" "}
            ({debugInfo.quality})
          </p>
          <p>
            <strong>Extracted fields:</strong> {debugInfo.extractedFields}
          </p>
          {debugInfo.textLength && (
            <p>
              <strong>Text length:</strong> {debugInfo.textLength}
            </p>
          )}
          {debugInfo.suggestions && debugInfo.suggestions.length > 0 && (
            <div>
              <p className="font-bold">Suggestions:</p>
              <ul className="ml-4 list-disc">
                {debugInfo.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default OCRDebugPanel;