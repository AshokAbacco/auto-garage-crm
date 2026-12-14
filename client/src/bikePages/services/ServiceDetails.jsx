// client/src/bikePages/services/ServiceDetails.jsx
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  FiCalendar,
  FiEdit,
  FiPrinter,
  FiUser,
  FiPhone,
  FiMail,
  FiTool,
  FiCheckCircle,
  FiClock,
  FiAlertCircle,
  FiFileText,
  FiLoader,
  FiImage,
  FiPackage,
  FiFlag,
  FiChevronRight,
  FiUserCheck,
  FiLayers,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import { Bike } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { Toaster, toast } from "react-hot-toast";
import { useTheme } from "../../contexts/ThemeContext";
import api from "../../utils/axiosInstance";
import {
  PAGE,
  BackLink,
  Plate,
  InfoItem,
  PageLoader,
  EmptyState,
  ConfirmDialog,
  tk,
  btnBase,
} from "../bikeUi";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

const money = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const approvalMeta = {
  PENDING: { label: "Waiting for customer", tone: "amber" },
  APPROVED: { label: "Approved by customer", tone: "emerald" },
  REJECTED: { label: "Rejected by customer", tone: "rose" },
  CONDITION_REQUESTED: { label: "Approved with conditions", tone: "orange" },
  READY_SENT: { label: "Vehicle ready (sent)", tone: "emerald" },
};

const TONE = {
  amber: "bg-amber-500/10 text-amber-600 border-amber-500/30",
  emerald: "bg-green-500/10 text-green-600 border-green-500/30",
  rose: "bg-red-500/10 text-red-500 border-red-500/30",
  orange: "bg-orange-500/10 text-orange-600 border-orange-500/30",
  blue: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  gray: "bg-slate-500/10 text-slate-500 border-slate-500/30",
};
const toneCls = (tone) => TONE[tone] || TONE.gray;

const statusTone = (status) =>
  ({ Completed: "emerald", "In Progress": "blue", Cancelled: "rose" })[
    status
  ] || "amber";

export default function ServiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const t = tk(isDark);

  const [service, setService] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sendingWhatsApp, setSendingWhatsApp] = useState(false);
  const [sendingReady, setSendingReady] = useState(false);
  const [confirmReady, setConfirmReady] = useState(false);
  const [waError, setWaError] = useState("");

  const fetchService = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/api/bike-services/${id}`);
      setService(res.data);
    } catch (err) {
      console.error("Fetch service error:", err);
      toast.error(
        err.response?.data?.message || "Failed to load service details",
      );
      if (err.response?.status === 403 || err.response?.status === 404) {
        setTimeout(() => navigate("/bike-services"), 2000);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchService();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  /* ---------------- actions (same endpoints as before) ---------------- */
  const handleSendWhatsAppApproval = async () => {
    try {
      setSendingWhatsApp(true);
      setWaError("");
      await api.post(`/api/bike-service/${id}/whatsapp-approval`);
      await fetchService();
      toast.success("Approval request sent on WhatsApp");
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to send WhatsApp";
      setWaError(msg);
      toast.error(msg);
    } finally {
      setSendingWhatsApp(false);
    }
  };

  const handleSendReadyAlert = async () => {
    try {
      setSendingReady(true);
      const res = await api.post(`/api/bike-service/${id}/whatsapp-ready`);
      if (res.status === 200) {
        toast.success("Ready alert sent & marked as paid");
        fetchService();
      } else {
        toast.error(res.data?.message || "Failed to update status");
      }
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to send ready alert");
    } finally {
      setSendingReady(false);
      setConfirmReady(false);
    }
  };

  const goToInvoice = () =>
    navigate("/bill/new", {
      state: {
        id: service.id,
        bikeId: service.client?.id,
        clientName: service.client?.ownerName,
        vehicle:
          `${service.client?.bikeBrand || ""} ${service.client?.bikeModel || ""}`.trim(),
        serviceCategory: service.category?.name || service.categoryText,
        serviceSubCategory: service.subService?.name || service.subServiceText,
        serviceItems: service.serviceItems || [],
        discountType: service.discountType,
        discount: service.discount,
        advancePaid: service.advancePaid,
      },
    });

  /* ---------------- states ---------------- */
  if (loading) {
    return (
      <div className={PAGE}>
        <PageLoader isDark={isDark} text="Loading service…" />
      </div>
    );
  }

  if (!service) {
    return (
      <div className={PAGE}>
        <Toaster />
        <div className="mx-auto max-w-xl pt-10">
          <EmptyState
            isDark={isDark}
            icon={FiAlertCircle}
            title="Service not found"
            text="This job card may have been removed."
            action={
              <button
                type="button"
                onClick={() => navigate("/bike-services")}
                className={`${btnBase} h-10 px-4 ${t.btnPrimary}`}
              >
                Back to services
              </button>
            }
          />
        </div>
      </div>
    );
  }

  const title =
    service.subService?.name ||
    service.subServiceText ||
    service.category?.name ||
    service.categoryText ||
    "Service";
  const items = service.serviceItems || [];
  const media = service.serviceMedia || [];
  const client = service.client || {};
  const approval = approvalMeta[service.approvalStatus];
  const hasInvoice = Boolean(service.bikeInvoice);
  const isPaid = service.paymentStatus === "Paid";
  const pill = "rounded-full border px-2.5 py-0.5 text-[12px] font-bold";

  return (
    <div
      className={`${PAGE} print:bg-white print:p-0 print:text-black`}
    >
      <Toaster
        position="top-right"
        toastOptions={{ style: { fontSize: 14 } }}
      />

      <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
        {/* ── header ── */}
        <div className="space-y-3">
          <div className="print:hidden">
            <BackLink to="/bike-services" label="Services" isDark={isDark} />
          </div>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <span
                className={`mb-2 inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-[12px] font-black uppercase tracking-[0.2em] ${
                  isDark
                    ? "border-white/10 bg-white/5 text-white"
                    : "border-slate-200 bg-white text-[#001F3F]"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                Job card #{service.id}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  className={`text-[16px] font-black uppercase tracking-tight ${t.heading}`}
                >
                  {title}
                </h1>
                <span className={`${pill} ${toneCls(statusTone(service.status))}`}>
                  {service.status || "Pending"}
                </span>
                {service.priority && service.priority !== "Normal" && (
                  <span
                    className={`${pill} inline-flex items-center gap-1 ${toneCls(["High", "Urgent"].includes(service.priority) ? "rose" : "gray")}`}
                  >
                    <FiFlag size={12} /> {service.priority}
                  </span>
                )}
              </div>
              <p
                className={`mt-0.5 text-[12px] font-medium sm:text-[14px] ${t.muted}`}
              >
                {client.ownerName || "Unknown customer"}
                {[client.bikeBrand, client.bikeModel].filter(Boolean).length
                  ? ` · ${[client.bikeBrand, client.bikeModel].filter(Boolean).join(" ")}`
                  : ""}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:flex print:hidden">
              {service.approvalStatus === "READY_SENT" ? (
                <span
                  className={`${btnBase} h-10 border-2 px-4 ${toneCls("emerald")}`}
                >
                  <FiCheckCircle size={14} />{" "}
                  <span className="hidden sm:inline">Ready alert</span> sent
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReady(true)}
                  className={`${btnBase} h-10 bg-green-600 px-4 text-white shadow-lg hover:bg-green-700`}
                >
                  <FiCheckCircle size={14} />{" "}
                  <span className="hidden sm:inline">Mark</span> ready
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className={`${btnBase} h-10 border-2 px-4 ${t.btnGhost}`}
              >
                <FiPrinter size={14} /> Print
              </button>
              <button
                type="button"
                onClick={() => navigate(`/bike-services/${id}/edit`)}
                className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
              >
                <FiEdit size={14} /> Edit
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* ---------- LEFT ---------- */}
          <div className="min-w-0 space-y-4 sm:space-y-5">
            {/* job info */}
            <Card isDark={isDark} icon={FiTool} title="Job details" subtitle="Work, mechanic and dates">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                <InfoItem
                  isDark={isDark}
                  icon={FiLayers}
                  label="Category"
                  value={service.category?.name || service.categoryText}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiTool}
                  label="Sub-service"
                  value={service.subService?.name || service.subServiceText}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiUserCheck}
                  label="Mechanic"
                  value={service.assignedMechanic || "Unassigned"}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiCalendar}
                  label="In date"
                  value={fmtDate(service.inDate)}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiClock}
                  label="Expected delivery"
                  value={fmtDate(service.expectedDelivery)}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiCalendar}
                  label="Out date"
                  value={fmtDate(service.outDate)}
                />
              </div>

              {service.notes && (
                <div className="mt-3 rounded-xl border-2 border-amber-500/30 bg-amber-500/10 px-3 py-2.5">
                  <p className="flex items-center gap-1.5 text-[12px] font-black uppercase tracking-[0.2em] text-amber-600">
                    <FiFileText size={12} /> Notes
                  </p>
                  <p className={`mt-1 whitespace-pre-wrap text-[14px] ${t.body}`}>
                    {service.notes}
                  </p>
                </div>
              )}
            </Card>

            {/* items */}
            <Card
              isDark={isDark}
              icon={FiPackage}
              title="Parts & labour"
              subtitle={`${items.length} item${items.length === 1 ? "" : "s"}`}
              flush
            >
              {items.length === 0 ? (
                <p className={`px-4 py-10 text-center text-[14px] font-semibold ${t.muted}`}>
                  No parts or labour added yet.
                </p>
              ) : (
                <>
                  {/* desktop */}
                  <div className="hidden overflow-x-auto sm:block">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr
                          className={`border-b-2 ${t.line} ${isDark ? "bg-white/5" : "bg-[#F8FAFC]"}`}
                        >
                          {["Item", "Qty", "Rate", "GST", "Total"].map(
                            (h, i) => (
                              <th
                                key={h}
                                className={`whitespace-nowrap px-4 py-3 text-[12px] font-black uppercase tracking-[0.15em] text-slate-400 ${i ? "text-right" : ""}`}
                              >
                                {h}
                              </th>
                            ),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((item, idx) => (
                          <tr
                            key={item.id || idx}
                            className={`border-b last:border-0 ${isDark ? "border-white/5" : "border-[#E2E8F0]"}`}
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-md border px-1.5 py-px text-[12px] font-bold ${toneCls(item.type === "Part" ? "blue" : "emerald")}`}
                                >
                                  {item.type}
                                </span>
                                <span className={`text-[14px] font-semibold ${t.heading}`}>
                                  {item.name}
                                </span>
                              </div>
                            </td>
                            <td className={`px-4 py-3 text-right text-[14px] tabular-nums ${t.body}`}>
                              {item.quantity}
                            </td>
                            <td className={`px-4 py-3 text-right text-[14px] tabular-nums ${t.body}`}>
                              {money(item.unitPrice)}
                            </td>
                            <td className={`px-4 py-3 text-right text-[12px] tabular-nums ${t.muted}`}>
                              {Number(item.cgst || 0) + Number(item.sgst || 0)}%
                            </td>
                            <td className={`px-4 py-3 text-right text-[14px] font-black tabular-nums ${t.heading}`}>
                              {money(item.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* mobile */}
                  <div className="space-y-2 p-3 sm:hidden">
                    {items.map((item, idx) => (
                      <div
                        key={item.id || idx}
                        className={`flex items-start justify-between gap-3 rounded-xl border-2 p-3 ${t.inner}`}
                      >
                        <div className="min-w-0">
                          <p className={`truncate text-[14px] font-bold ${t.heading}`}>
                            {item.name || item.type}
                          </p>
                          <p className={`text-[12px] ${t.muted}`}>
                            {item.type} · {item.quantity} ×{" "}
                            {money(item.unitPrice)}
                            {Number(item.cgst || 0) + Number(item.sgst || 0)
                              ? ` · GST ${Number(item.cgst || 0) + Number(item.sgst || 0)}%`
                              : ""}
                          </p>
                        </div>
                        <p className={`shrink-0 text-[14px] font-black ${t.heading}`}>
                          {money(item.total)}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Card>

            {/* customer */}
            <Card
              isDark={isDark}
              icon={FiUser}
              title="Customer & bike"
              subtitle="Who this job is for"
              right={
                client.id && (
                  <button
                    type="button"
                    onClick={() => navigate(`/bikes/${client.id}`)}
                    className={`${btnBase} h-8 border-2 px-3 print:hidden ${t.btnGhost}`}
                  >
                    View client <FiChevronRight size={12} />
                  </button>
                )
              }
            >
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <InfoItem
                  isDark={isDark}
                  icon={FiUser}
                  label="Owner"
                  value={client.ownerName}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiPhone}
                  label="Phone"
                  value={client.phone}
                  href={client.phone && `tel:${client.phone}`}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiMail}
                  label="Email"
                  value={client.email}
                  href={client.email && `mailto:${client.email}`}
                />
                <div className={`flex items-center gap-3 rounded-xl border-2 p-3 ${t.inner}`}>
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${t.chipNavy}`}
                  >
                    <Bike size={12} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                      Bike
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`truncate text-[14px] font-bold ${t.heading}`}>
                        {[client.bikeBrand, client.bikeModel]
                          .filter(Boolean)
                          .join(" ") || "—"}
                      </p>
                      <Plate value={client.regNumber} size="sm" />
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* photos */}
            {media.length > 0 && (
              <Card
                isDark={isDark}
                icon={FiImage}
                title="Photos"
                subtitle={`${media.length} file${media.length === 1 ? "" : "s"}`}
              >
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                  {media.map((m, idx) => {
                    const src =
                      m.r2Url || `${API_BASE}/api/bike-services/media/${m.id}`;
                    return (
                      <a
                        key={m.id || idx}
                        href={src}
                        target="_blank"
                        rel="noreferrer"
                        className={`group relative aspect-square overflow-hidden rounded-xl border-2 ${t.inner}`}
                        title={m.fileName}
                      >
                        <img
                          src={src}
                          alt={m.fileName || "Service photo"}
                          className="h-full w-full object-cover transition group-hover:scale-105"
                          loading="lazy"
                        />
                      </a>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>

          {/* ---------- RIGHT ---------- */}
          <div className="space-y-4 sm:space-y-5">
            {/* billing */}
            <Card isDark={isDark} icon={FaRupeeSign} title="Billing" subtitle="Totals for this job">
              <dl className="space-y-2 text-[14px]">
                <Row isDark={isDark} label="Parts" value={money(service.partsSubtotal)} />
                <Row isDark={isDark} label="Labour" value={money(service.laborSubtotal)} />
                <Row isDark={isDark} label="CGST" value={money(service.cgstTotal)} />
                <Row isDark={isDark} label="SGST" value={money(service.sgstTotal)} />
                {Number(service.discount) > 0 && (
                  <Row
                    isDark={isDark}
                    label={`Discount${service.discountType === "Percentage" ? " (%)" : ""}`}
                    value={`− ${money(service.discount)}`}
                    accent="text-red-500"
                  />
                )}
                {Number(service.advancePaid) > 0 && (
                  <Row
                    isDark={isDark}
                    label="Advance paid"
                    value={`− ${money(service.advancePaid)}`}
                    accent="text-green-600"
                  />
                )}
              </dl>
              <div
                className={`mt-3 grid grid-cols-2 gap-3 rounded-xl border-2 p-3 ${t.inner}`}
              >
                <div>
                  <p className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
                    Grand total
                  </p>
                  <p className={`text-[16px] font-black ${t.heading}`}>
                    {money(service.grandTotal)}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
                    Balance due
                  </p>
                  <p
                    className={`text-[16px] font-black ${Number(service.balanceDue) > 0 && !isPaid ? "text-red-500" : "text-green-600"}`}
                  >
                    {isPaid ? "Paid" : money(service.balanceDue)}
                  </p>
                </div>
              </div>

              {/* invoice status */}
              <div className={`mt-3 rounded-xl border-2 px-3 py-2.5 ${t.inner}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                    Invoice
                  </span>
                  <span
                    className={`${pill} uppercase ${toneCls(
                      ["sent", "paid"].includes(service.invoiceStatus)
                        ? "emerald"
                        : service.invoiceStatus === "generated"
                          ? "blue"
                          : "gray",
                    )}`}
                  >
                    {service.invoiceStatus || "draft"}
                  </span>
                </div>
                {hasInvoice && (
                  <p className={`mt-1 text-[12px] font-semibold ${t.muted}`}>
                    #{service.bikeInvoice.invoiceNumber}
                    {service.paymentStatus && (
                      <span className={isPaid ? "text-green-600" : "text-red-500"}>
                        {" "}
                        · {service.paymentStatus}
                      </span>
                    )}
                    {service.bikeInvoice.paymentMode
                      ? ` · ${service.bikeInvoice.paymentMode}`
                      : ""}
                  </p>
                )}
              </div>

              {hasInvoice ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/bill/${service.bikeInvoiceId || service.bikeInvoice.id}`,
                    )
                  }
                  className={`${btnBase} mt-3 h-10 w-full border-2 print:hidden ${t.btnGhost}`}
                >
                  <FiFileText size={14} /> View invoice
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goToInvoice}
                  className={`${btnBase} mt-3 h-10 w-full bg-green-600 text-white hover:bg-green-700 print:hidden`}
                >
                  <FiFileText size={14} /> Create invoice
                </button>
              )}
            </Card>

            {/* whatsapp approval */}
            <Card
              isDark={isDark}
              icon={FaWhatsapp}
              iconTone="bg-green-500/10 text-green-500"
              title="Customer approval"
              subtitle="Sent on WhatsApp"
              className="print:hidden"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                  Status
                </span>
                <span className={`${pill} ${toneCls(approval?.tone || "gray")}`}>
                  {approval?.label || "Not sent"}
                </span>
              </div>
              {service.approvalAt && (
                <p className={`mt-1 text-[12px] ${t.muted}`}>
                  Updated {new Date(service.approvalAt).toLocaleString("en-IN")}
                </p>
              )}
              {service.approvalNote && (
                <p className={`mt-2 rounded-xl border-2 px-3 py-2 text-[12px] ${t.inner} ${t.body}`}>
                  “{service.approvalNote}”
                </p>
              )}
              {waError && (
                <p className="mt-2 text-[12px] font-semibold text-red-500">{waError}</p>
              )}

              <button
                type="button"
                disabled={
                  sendingWhatsApp ||
                  ["PENDING", "APPROVED"].includes(service.approvalStatus)
                }
                onClick={handleSendWhatsAppApproval}
                className={`${btnBase} mt-3 h-10 w-full bg-green-600 text-white hover:bg-green-700`}
              >
                {sendingWhatsApp ? (
                  <FiLoader size={14} className="animate-spin" />
                ) : (
                  <FaWhatsapp size={14} />
                )}
                {service.approvalStatus === "APPROVED"
                  ? "Approved"
                  : service.approvalStatus === "PENDING"
                    ? "Waiting for reply"
                    : sendingWhatsApp
                      ? "Sending…"
                      : service.approvalStatus
                        ? "Send again"
                        : "Ask for approval"}
              </button>
              <p className={`mt-1.5 text-[12px] ${t.muted}`}>
                Sends an approval request to {client.phone || "the customer"} on
                WhatsApp.
              </p>
            </Card>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isDark={isDark}
        open={confirmReady}
        tone="success"
        title="Mark bike as ready?"
        message={`${client.ownerName || "The customer"} will get a WhatsApp message that the bike is ready, and this service will be marked as Paid.`}
        confirmText="Notify & mark paid"
        busy={sendingReady}
        onCancel={() => !sendingReady && setConfirmReady(false)}
        onConfirm={handleSendReadyAlert}
      />
    </div>
  );
}

/* ---------- building blocks ---------- */
function Card({
  isDark,
  icon: Icon,
  iconTone,
  title,
  subtitle,
  right,
  children,
  flush,
  className = "",
}) {
  const t = tk(isDark);
  return (
    <section
      className={`overflow-hidden rounded-2xl border-2 print:break-inside-avoid print:border-gray-300 ${t.card} ${className}`}
    >
      <div
        className={`flex items-center gap-3 border-b-2 px-4 py-3 sm:px-5 ${t.cardHead}`}
      >
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconTone || t.chipNavy}`}
        >
          <Icon size={14} />
        </div>
        <div className="min-w-0 flex-1">
          <h2
            className={`truncate text-[14px] font-black uppercase tracking-tight ${t.heading}`}
          >
            {title}
          </h2>
          {subtitle && (
            <p className={`truncate text-[12px] font-medium ${t.muted}`}>
              {subtitle}
            </p>
          )}
        </div>
        {right}
      </div>
      <div className={flush ? "" : "p-4 sm:p-5"}>{children}</div>
    </section>
  );
}

function Row({ isDark, label, value, accent }) {
  const t = tk(isDark);
  return (
    <div className="flex items-center justify-between">
      <dt className={`font-medium ${t.muted}`}>{label}</dt>
      <dd className={`font-bold tabular-nums ${accent || t.heading}`}>{value}</dd>
    </div>
  );
}