import React, { useState, useEffect, useRef } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import OCRUploader from "./components/BikeOCRUploader.jsx";
import OCRResults from "./components/BikeOCRResults.jsx";
import OCRHistory from "./components/BikeOCRHistory.jsx";
import OCRDebugPanel from "./components/BikeOCRDebugPanel.jsx";
import { processImage } from "./utils/BikeOCRProcessor.js";
import {
  saveRecord,
  loadHistory,
  deleteRecord,
  clearHistory,
} from "./utils/BikestorageUtils.js";
import {
  FiFileText,
  FiCheckCircle,
  FiRotateCcw,
  FiUsers,
  FiAlertTriangle,
  FiLoader,
  FiCamera,
  FiUpload,
  FiDatabase,
  FiSettings,
  FiRefreshCw,
  FiTrash2,
  FiSave,
} from "react-icons/fi";

import { Toaster } from "react-hot-toast";
import {
  PAGE,
  PageHeading,
  SectionCard,
  FieldLabel,
  ErrorBanner,
  Modal,
  tk,
  btnBase,
  inputClass,
} from "../bikeUi";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

const OCRScanner = () => {
  const { isDark } = useTheme();
  const [searchParams] = useSearchParams();
  const urlBikeClientId = searchParams.get("bikeClientId");
  const [bikeClientId, setBikeClientId] = useState(urlBikeClientId || "");

  const urlClientName = searchParams.get("clientName");

 
  const [clientName, setClientName] = useState(urlClientName || "");
  const [clientList, setClientList] = useState([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [clientError, setClientError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [parsedData, setParsedData] = useState(null);
  const [rawOcrText, setRawOcrText] = useState("");
  const [ocrProgress, setOcrProgress] = useState(0);
  const [ocrStatus, setOcrStatus] = useState("idle");
  const [debugInfo, setDebugInfo] = useState({});
  const [error, setError] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedData, setEditedData] = useState({});
  const [isSaved, setIsSaved] = useState(false);
  const [historyData, setHistoryData] = useState([]);

  const [dailyUsage, setDailyUsage] = useState(0);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const processingRef = useRef(false);

  /* -----------------------------------------------------
   🧭 Load clients (if not auto-linked)
  ----------------------------------------------------- */
  useEffect(() => {
    const fetchClients = async () => {
      if (urlBikeClientId) return;

      setLoadingClients(true);
      setClientError(null);

      try {
        const token = localStorage.getItem("token");
        if (!token) {
          throw new Error("Authentication token not found. Please log in again.");
        }

        console.log("Fetching clients from:", `${API_BASE}/api/bikes`);
        const res = await fetch(`${API_BASE}/api/bikes`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json"
          },
        });

        if (!res.ok) {
          const errorText = await res.text();
          console.error("Server response:", res.status, errorText);
          throw new Error(`Failed to load clients: ${res.status} ${errorText}`);
        }

        const data = await res.json();
        console.log("Received data:", data);

        let clientsArray = [];
        if (Array.isArray(data)) {
          clientsArray = data;
        } else if (data && Array.isArray(data.clients)) {
          clientsArray = data.clients;
        } else if (data && Array.isArray(data.data)) {
          clientsArray = data.data;
        } else {
          console.warn("Unexpected data format:", data);
          throw new Error("Unexpected data format from server");
        }

        setClientList(clientsArray);
        console.log(`Loaded ${clientsArray.length} clients`);
      } catch (err) {
        console.error("Error fetching clients:", err);
        setClientError(err.message);
        setClientList([]);
      } finally {
        setLoadingClients(false);
      }
    };

    fetchClients();
  }, [urlBikeClientId]);

  /* -----------------------------------------------------
   🧠 Load OCR history for this client
  ----------------------------------------------------- */
  useEffect(() => {
    const fetchHistory = async () => {
      if (!bikeClientId) return;

      try {
        const data = await loadHistory(bikeClientId);

        // ✅ FIX: always set array
        setHistoryData(Array.isArray(data) ? data : data?.records || []);
      } catch (err) {
        console.error("Error loading OCR history:", err);
        setHistoryData([]);
      }
    };

    fetchHistory();
  }, [bikeClientId]);



  // ----------------------------------------------------------
  // 🚀 Start OCR Process (with plan limit check)
  // ----------------------------------------------------------
  const handleStartOCR = async (image) => {
    if (!image || processingRef.current) return;

    // PLAN LIMIT CHECK
    const user = JSON.parse(localStorage.getItem("user") || "{}");

    if (user?.plan === "BASIC" && dailyUsage >= 10) {
      setShowUpgrade(true);
      return;
    }

    processingRef.current = true;
    setError(null);
    setOcrProgress(0);
    setOcrStatus("Starting OCR...");

    try {
      const result = await processImage(image, (progress) => {
        setOcrProgress(Math.round(progress * 100));
        setOcrStatus(`Processing... ${Math.round(progress * 100)}%`);
      });

      setParsedData(result.parsed);
      setRawOcrText(result.text);
      setDebugInfo({
        confidence: result.confidence,
        quality:
          result.confidence >= 80
            ? "High"
            : result.confidence >= 60
              ? "Medium"
              : "Low",
        extractedFields: Object.values(result.parsed).filter(Boolean).length,
      });
      setOcrStatus("done");
    } catch (err) {
      setError(`OCR failed: ${err.message}`);
      setOcrStatus("error");
    } finally {
      processingRef.current = false;
    }
  };


  // ----------------------------------------------------------
  // 💾 Save OCR Result (update daily usage)
  // ----------------------------------------------------------
  const handleSave = async (data) => {
    try {
     if (!bikeClientId) {
        toast.error("Please select a bike before saving OCR data.");
        return;
      }


      const token = localStorage.getItem("token");
      if (!token) throw new Error("Authentication token missing");

      const res = await fetch(`${API_BASE}/api/bike-ocr/upload`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
       body: JSON.stringify({
          bikeClientId,
          rawText: rawOcrText,
          parsedData: JSON.stringify(data),
          confidence: debugInfo.confidence || 0,
        }),

      });

      // Duplicate RC
      if (res.status === 400) {
        const errorData = await res.json();
        if (errorData.duplicate) {
          toast.error(`Duplicate! RC registered to ${errorData.clientName}`);
          return;
        }
      }

      if (!res.ok) {
        const errMsg = await res.text();
        throw new Error(errMsg || "Failed to save record");
      }

      const { record } = await res.json();

      // --------------------------
      // UPDATE OCR DAILY LIMIT
      // --------------------------
      const user = JSON.parse(localStorage.getItem("user") || "{}");

      if (user?.plan === "BASIC") {
        const today = new Date().toLocaleDateString();
        const usageData = JSON.parse(localStorage.getItem("ocr_usage") || "{}");

        const newCount =
          usageData.date === today ? (usageData.count || 0) + 1 : 1;

        localStorage.setItem(
          "ocr_usage",
          JSON.stringify({ date: today, count: newCount })
        );

        setDailyUsage(newCount);
      }

      setHistoryData((prev) => Array.isArray(prev) ? [...prev, record] : [record]);
      setIsSaved(true);
      toast.success("OCR data saved successfully!");

      setTimeout(() => setIsSaved(false), 2500);
    } catch (err) {
      toast.error(err.message);
    }
  };


  /* -----------------------------------------------------
   🔄 Reset OCR process
  ----------------------------------------------------- */
  const handleReset = () => {
    setSelectedImage(null);
    setParsedData(null);
    setRawOcrText("");
    setEditedData({});
    setError(null);
    setOcrProgress(0);
    setOcrStatus("idle");
    setDebugInfo({});
  };


  // Load daily OCR usage from localStorage
  useEffect(() => {
    const today = new Date().toLocaleDateString();
    const usageData = JSON.parse(localStorage.getItem("ocr_usage") || "{}");

    if (usageData.date !== today) {
      // Reset for new day
      localStorage.setItem(
        "ocr_usage",
        JSON.stringify({ date: today, count: 0 })
      );
      setDailyUsage(0);
    } else {
      setDailyUsage(usageData.count || 0);
    }
  }, []);


  const t = tk(isDark);
  const failed = ocrStatus === "error";
  const running = ocrStatus !== "idle" && ocrStatus !== "done" && !failed;

  return (
    <div className={PAGE}>
      <Toaster
        position="top-right"
        toastOptions={{ duration: 4000, style: { fontSize: 14 } }}
      />

      <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
        <PageHeading
          isDark={isDark}
          badge="RC scanner"
          title="OCR"
          accent="scanner."
          subtitle="Scan a registration certificate and save the details to a bike."
          right={
            <>
              {isSaved && (
                <span className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-green-500/30 bg-green-500/10 px-3 text-[12px] font-black uppercase tracking-wider text-green-600">
                  <FiCheckCircle size={14} /> Saved
                </span>
              )}
              <button
                type="button"
                onClick={handleReset}
                className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
              >
                <FiRefreshCw size={14} /> New scan
              </button>
            </>
          }
        />

        {error && <ErrorBanner message={error} />}

        {/* 01 client */}
        <SectionCard
          isDark={isDark}
          icon={FiUsers}
          step="01"
          title="Client"
          subtitle="The bike this RC belongs to"
          right={
            bikeClientId ? (
              <span className="hidden items-center gap-1.5 rounded-full border border-green-500/30 bg-green-500/10 px-2.5 py-0.5 text-[12px] font-bold text-green-600 sm:inline-flex">
                <FiCheckCircle size={12} /> Linked
              </span>
            ) : (
              <span className="hidden items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[12px] font-bold text-amber-600 sm:inline-flex">
                <FiAlertTriangle size={12} /> Not linked
              </span>
            )
          }
        >
          {!urlBikeClientId ? (
            <div className="max-w-xl">
              <FieldLabel
                isDark={isDark}
                icon={<FiUsers size={12} />}
                label="Select client"
              />
              {loadingClients ? (
                <div
                  className={`flex h-11 items-center gap-2 rounded-xl border-2 px-3.5 text-[14px] font-semibold ${t.inner} ${t.muted}`}
                >
                  <FiLoader className="animate-spin" size={14} /> Loading
                  clients…
                </div>
              ) : clientError ? (
                <ErrorBanner message={clientError} />
              ) : (
                <select
                  value={bikeClientId}
                  onChange={(e) => {
                    const selected = clientList.find(
                      (c) => c.id === Number(e.target.value),
                    );
                    setBikeClientId(selected?.id || "");
                    setClientName(selected?.ownerName || "");
                  }}
                  className={inputClass(isDark, "cursor-pointer")}
                >
                  <option value="">Select client</option>
                  {clientList.length > 0 ? (
                    clientList.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.ownerName} ({c.bikeBrand} {c.bikeModel})
                      </option>
                    ))
                  ) : (
                    <option value="" disabled>
                      No clients available
                    </option>
                  )}
                </select>
              )}
              {!bikeClientId && !loadingClients && !clientError && (
                <p className="mt-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-amber-600">
                  <FiAlertTriangle size={12} /> Please select a client before
                  saving.
                </p>
              )}
            </div>
          ) : (
            <div
              className={`flex items-center gap-3 rounded-xl border-2 p-3 ${t.inner}`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[14px] font-black ${t.chipNavy}`}
              >
                {(clientName || "C").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                  Linked to
                </p>
                <p className={`truncate text-[14px] font-black ${t.heading}`}>
                  {clientName || "Selected client"}
                </p>
              </div>
            </div>
          )}
        </SectionCard>

        {/* 02 capture */}
        <SectionCard
          isDark={isDark}
          icon={FiCamera}
          step="02"
          title="Capture RC document"
          subtitle="Upload a photo or use the camera"
        >
          <OCRUploader
            isDark={isDark}
            onImageSelect={setSelectedImage}
            onImageCaptured={handleStartOCR}
            selectedImage={selectedImage}
            onReset={handleReset}
          />
        </SectionCard>

        {/* progress */}
        {ocrStatus !== "idle" && (
          <div className={`rounded-2xl border-2 p-4 ${t.card}`}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span
                className={`flex items-center gap-2 text-[14px] font-bold ${failed ? "text-red-500" : t.heading}`}
              >
                {ocrStatus === "done" ? (
                  <FiCheckCircle className="text-green-500" size={14} />
                ) : (
                  <FiLoader
                    size={14}
                    className={running ? "animate-spin" : ""}
                  />
                )}
                {ocrStatus === "done" ? "Scan complete" : ocrStatus}
              </span>
              <span className={`text-[14px] font-black ${t.heading}`}>
                {ocrProgress}%
              </span>
            </div>
            <div
              className={`h-2 w-full overflow-hidden rounded-full ${isDark ? "bg-white/10" : "bg-[#E2E8F0]"}`}
            >
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  failed
                    ? "bg-red-500"
                    : ocrStatus === "done"
                      ? "bg-green-500"
                      : isDark
                        ? "bg-white"
                        : "bg-[#001F3F]"
                }`}
                style={{ width: `${ocrProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* 03 results */}
        {parsedData && (
          <SectionCard
            isDark={isDark}
            icon={FiDatabase}
            step="03"
            title="OCR results"
            subtitle="Check, edit and save the extracted details"
          >
            <OCRResults
              isDark={isDark}
              parsedData={parsedData}
              rawOcrText={rawOcrText}
              isEditing={isEditing}
              setIsEditing={setIsEditing}
              editedData={editedData}
              setEditedData={setEditedData}
              onSave={handleSave}
            />
          </SectionCard>
        )}

        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          {/* debug */}
          <SectionCard
            isDark={isDark}
            icon={FiSettings}
            title="Scan quality"
            subtitle="Confidence and extracted fields"
          >
            <OCRDebugPanel isDark={isDark} debugInfo={debugInfo} />
          </SectionCard>

          {/* history */}
          <SectionCard
            isDark={isDark}
            icon={FiFileText}
            title="OCR history"
            subtitle="Saved scans for this client"
          >
            <OCRHistory
              isDark={isDark}
              historyData={historyData}
              onDelete={async (id) => {
                await deleteRecord(id);
                const data = await loadHistory(bikeClientId);
                setHistoryData(data);
                toast.success("Record deleted successfully");
              }}
              onClear={async () => {
                await clearHistory(bikeClientId);
                setHistoryData([]);
                toast.success("History cleared successfully");
              }}
            />
          </SectionCard>
        </div>

        <p
          className={`flex items-center justify-center gap-2 py-2 text-center text-[12px] font-medium ${t.muted}`}
        >
          <FiUpload size={12} /> Powered by Tesseract.js — OCR processed
          locally, results stored in backend
        </p>
      </div>

      {/* daily limit */}
      <Modal
        isDark={isDark}
        open={showUpgrade}
        onClose={() => setShowUpgrade(false)}
        icon={FiAlertTriangle}
        title="Daily OCR limit reached"
        subtitle="Basic plan · 10 scans per day"
        maxW="max-w-md"
        footer={
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShowUpgrade(false)}
              className={`${btnBase} h-11 border-2 ${t.btnGhost}`}
            >
              Maybe later
            </button>
            <button
              type="button"
              onClick={() => (window.location.href = "/upgrade")}
              className={`${btnBase} h-11 ${t.btnPrimary} shadow-xl`}
            >
              Upgrade now
            </button>
          </div>
        }
      >
        <div className="space-y-4 p-4">
          <div className={`rounded-xl border-2 p-3 ${t.inner}`}>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                Current plan
              </span>
              <span className={`text-[14px] font-black ${t.heading}`}>
                Basic
              </span>
            </div>
            <div
              className={`h-2 w-full overflow-hidden rounded-full ${isDark ? "bg-white/10" : "bg-[#E2E8F0]"}`}
            >
              <div className="h-full w-full rounded-full bg-red-500" />
            </div>
            <p className={`mt-1.5 text-[12px] font-semibold ${t.muted}`}>
              10/10 scans used today
            </p>
          </div>

          <p className={`text-[14px] ${t.body}`}>
            Upgrade to <b className={t.heading}>Standard or Premium</b> for
            unlimited scanning and additional features.
          </p>

          <div className="grid grid-cols-2 gap-2">
            {[
              ["Standard", ["Unlimited OCR", "Priority support"]],
              ["Premium", ["All Standard", "Advanced features"]],
            ].map(([plan, feats]) => (
              <div key={plan} className={`rounded-xl border-2 p-3 ${t.inner}`}>
                <p
                  className={`text-[12px] font-black uppercase tracking-[0.2em] ${t.heading}`}
                >
                  {plan}
                </p>
                <ul className={`mt-2 space-y-1 text-[12px] font-semibold ${t.body}`}>
                  {feats.map((f) => (
                    <li key={f} className="flex items-center gap-1.5">
                      <FiCheckCircle className="text-green-500" size={12} />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};


export default OCRScanner;