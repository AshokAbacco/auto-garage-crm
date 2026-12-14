import React, { useState } from "react";
import {
  FiFileText,
  FiTool,
  FiCalendar,
  FiUser,
  FiPhone,
  FiHash,
} from "react-icons/fi";
import {
  Panel,
  EmptyList,
  Plate,
  Modal,
  InfoItem,
  tk,
  statusClass,
  fmtMoney,
} from "../bikeUi";

export default function BikeReportsList({
  invoices = [],
  services = [],
  isDark,
}) {
  const [invoiceDetails, setInvoiceDetails] = useState(null);

  const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:5001";

  const openInvoice = async (inv) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${base}/api/bike-invoices/${inv.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    setInvoiceDetails(data);
  };

  const t = tk(isDark);
  const money = (v) => fmtMoney(v);

  const Row = ({ icon: Icon, title, mono, meta, amount, status, onClick }) => {
    const Tag = onClick ? "button" : "div";
    return (
      <Tag
        type={onClick ? "button" : undefined}
        onClick={onClick}
        className={`flex w-full items-center gap-3 rounded-xl border-2 p-3 text-left transition ${t.inner} ${t.hoverRow}`}
      >
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
        >
          <Icon size={14} />
        </div>
        <div className="min-w-0 flex-1">
          <p
            className={`truncate text-[14px] font-bold ${t.heading} ${mono ? "font-mono" : ""}`}
          >
            {title}
          </p>
          <div
            className={`mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-medium ${t.muted}`}
          >
            {meta}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className={`text-[14px] font-black ${t.heading}`}>{amount}</p>
          {status && (
            <span
              className={`mt-0.5 inline-block rounded-full border px-2 py-px text-[12px] font-bold ${statusClass(status)}`}
            >
              {status}
            </span>
          )}
        </div>
      </Tag>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {/* Recent Bike Invoices */}
      <Panel
        title="Recent invoices"
        subtitle="Click any invoice for details"
        icon={FiFileText}
        isDark={isDark}
        bodyClass="p-2.5 sm:p-4"
      >
        {invoices.length === 0 ? (
          <EmptyList text="No invoices found." isDark={isDark} icon={FiFileText} />
        ) : (
          <div className="space-y-2">
            {invoices.slice(0, 10).map((inv) => (
              <Row
                key={inv.id}
                icon={FiFileText}
                mono
                onClick={() => openInvoice(inv)}
                title={`#${inv.invoiceNumber || inv.id}`}
                meta={
                  <>
                    <span className="inline-flex items-center gap-1">
                      <FiUser size={12} /> {inv.bike?.ownerName || "Unknown"}
                    </span>
                    <Plate value={inv.bike?.regNumber} size="sm" />
                  </>
                }
                amount={money(inv.grandTotal)}
                status={inv.status}
              />
            ))}
          </div>
        )}
      </Panel>

      {/* Recent Bike Services */}
      <Panel
        title="Recent services"
        subtitle="Latest completed and pending services"
        icon={FiTool}
        isDark={isDark}
        bodyClass="p-2.5 sm:p-4"
      >
        {services.length === 0 ? (
          <EmptyList text="No services found." isDark={isDark} icon={FiTool} />
        ) : (
          <div className="space-y-2">
            {services.slice(0, 10).map((srv) => (
              <Row
                key={srv.id}
                icon={FiTool}
                title={srv.subService?.name || srv.category?.name || "Service"}
                meta={
                  <>
                    <span className="inline-flex items-center gap-1">
                      <FiUser size={12} /> {srv.client?.ownerName || "Unassigned"}
                    </span>
                    <Plate value={srv.client?.regNumber} size="sm" />
                    <span className="inline-flex items-center gap-1">
                      <FiCalendar size={12} />
                      {srv.date ? new Date(srv.date).toLocaleDateString() : "No date"}
                    </span>
                  </>
                }
                amount={money(srv.cost)}
                status={srv.status}
              />
            ))}
          </div>
        )}
      </Panel>

      {/* Invoice Details Modal */}
      <Modal
        isDark={isDark}
        open={!!invoiceDetails}
        onClose={() => setInvoiceDetails(null)}
        icon={FiFileText}
        title={`Invoice #${invoiceDetails?.invoiceNumber || invoiceDetails?.id || ""}`}
        subtitle={`Issued: ${
          invoiceDetails?.issuedAt
            ? new Date(invoiceDetails.issuedAt).toLocaleDateString()
            : "N/A"
        } · Due: ${
          invoiceDetails?.dueDate
            ? new Date(invoiceDetails.dueDate).toLocaleDateString()
            : "N/A"
        }`}
        maxW="max-w-3xl"
      >
        {invoiceDetails && (
          <div className="space-y-4 p-4">
            <span
              className={`inline-block rounded-full border px-3 py-1 text-[12px] font-bold ${statusClass(invoiceDetails.status)}`}
            >
              {invoiceDetails.status}
            </span>

            {/* Bike Owner Info */}
            {invoiceDetails.bike && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <InfoItem
                  isDark={isDark}
                  icon={FiUser}
                  label="Name"
                  value={invoiceDetails.bike.ownerName}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiPhone}
                  label="Phone"
                  value={invoiceDetails.bike.phone}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiTool}
                  label="Vehicle"
                  value={`${invoiceDetails.bike.bikeBrand || ""} ${invoiceDetails.bike.vehicleModel || ""}`.trim()}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiHash}
                  label="Reg no."
                  value={invoiceDetails.bike.regNumber}
                  mono
                />
              </div>
            )}

            {/* Linked Services */}
            <div className={`overflow-hidden rounded-xl border-2 ${t.inner}`}>
              <div
                className={`grid grid-cols-3 border-b-2 px-4 py-2.5 text-[12px] font-black uppercase tracking-[0.15em] text-slate-400 ${t.line}`}
              >
                <div>Category</div>
                <div>Sub service</div>
                <div>Status</div>
              </div>
              <div className={`grid grid-cols-3 px-4 py-3 text-[14px] ${t.body}`}>
                <div className={`font-bold ${t.heading}`}>
                  {invoiceDetails.serviceCategory || "N/A"}
                </div>
                <div>{invoiceDetails.serviceSubCategory || "N/A"}</div>
                <div>
                  <span
                    className={`rounded-full border px-2 py-px text-[12px] font-bold ${statusClass(invoiceDetails.status)}`}
                  >
                    {invoiceDetails.status}
                  </span>
                </div>
              </div>
            </div>

            {/* Grand Total */}
            <div
              className={`flex items-center justify-between rounded-xl border-2 p-4 ${t.inner}`}
            >
              <p className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
                Grand total
              </p>
              <p className={`text-[18px] font-black ${t.heading}`}>
                {money(invoiceDetails.grandTotal)}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}