import React, { useEffect, useState } from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { useTheme } from "../../contexts/ThemeContext";
import {
  FiFileText,
  FiCalendar,
  FiUser,
  FiTool,
  FiSave,
  FiX,
  FiHash,
  FiPercent,
  FiTag,
  FiCreditCard,
  FiCheckCircle,
  FiLoader,
  FiPlus,
  FiTrash2,
  FiDollarSign,
  FiPackage,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import { Toaster, toast } from "react-hot-toast";
import api from "../../utils/axiosInstance";
import {
  PAGE,
  PageHeading,
  SectionCard,
  FieldLabel,
  BackLink,
  PageLoader,
  tk,
  btnBase,
  inputClass,
  smallInputClass,
  textAreaClass,
  fmtMoney,
  stickyBarClass,
  stickyBarStyle,
} from "../bikeUi";

// Invoice Number Generator
const generateInvoiceNumber = () => `BIKE-INV-${Date.now()}`;

export default function AddBilling() {
  const { isDark } = useTheme();
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const location = useLocation();
  const previewData = location.state;
  const navigate = useNavigate();
  const serviceData = location.state || null;

  const [allInvoices, setAllInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [allServices, setAllServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedBike, setSelectedBike] = useState(null);
  const [searchParams] = useSearchParams();
  const serviceId = searchParams.get("serviceId");
  // service picked automatically when a bike is selected on this page
  const [autoServiceId, setAutoServiceId] = useState(null);

  const [form, setForm] = useState({
    invoiceNumber: generateInvoiceNumber(),
    date: new Date().toISOString().split("T")[0],
    bikeId: "",
    vehicle: "",
    serviceCategory: "",
    serviceSubCategory: "",
    notes: "",
    discountType: "Fixed Amount",
    discountValue: 0,
    advancePaid: 0,
    paymentMode: "",
    status: "Pending",
  });

  const [invoiceItems, setInvoiceItems] = useState([
    { type: "Part", name: "", quantity: 1, unitPrice: 0, cgst: 9, sgst: 9 },
  ]);

  useEffect(() => {
    if (!previewData) return;

    setForm(previewData.form);
    setInvoiceItems(previewData.invoiceItems);
    setSelectedBike(previewData.bike);
  }, [previewData]);

  /* LOAD BIKE OWNERS */
  useEffect(() => {
    const fetchClients = async () => {
      // CASE 1: Coming from Service → Single Bike Only
      if (serviceData?.bikeId) {
        setClients([
          {
            id: serviceData.bikeId,
            ownerName: serviceData.clientName,
            regNumber: serviceData.vehicle,
          },
        ]);

        setForm((prev) => ({
          ...prev,
          bikeId: serviceData.bikeId,
          vehicle: serviceData.vehicle,
          serviceCategory: serviceData.serviceCategory,
          serviceSubCategory: serviceData.serviceSubCategory || "",
          discountType: serviceData.discountType || "Fixed Amount", // ✅
          discountValue: serviceData.discount || 0, // ✅
          advancePaid: serviceData.advancePaid || 0, // ✅
        }));

        // Load service items
        if (Array.isArray(serviceData.serviceItems)) {
          setInvoiceItems(
            serviceData.serviceItems.map((item) => ({
              type: item.type,
              name: item.name,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              cgst: item.cgst,
              sgst: item.sgst,
            })),
          );
        }

        return;
      }

      // CASE 2: Opened directly → Load ALL SERVICE BIKES
      try {
        const res = await api.get("/api/bike-services");
        const data = Array.isArray(res.data) ? res.data : [];
        setAllServices(data);

        const uniqueClients = [];
        const map = new Map();

        data.forEach((service) => {
          if (service.client && !map.has(service.client.id)) {
            map.set(service.client.id, true);
            uniqueClients.push({
              id: service.client.id,
              ownerName: service.client.ownerName,
              phone: service.client.phone, // ✅ ADD
              regNumber: service.client.regNumber,
              bikeBrand: service.client.bikeBrand, // ✅ ADD
              bikeModel: service.client.bikeModel, // ✅ FIX KEY
            });
          }
        });

        setClients(uniqueClients);
      } catch (err) {
        console.error("Fetch clients error:", err);
        setClients([]);
      }
    };

    fetchClients();
  }, [serviceData]);

  /* AUTO-FILL SERVICE DATA ON BIKE SELECT */
  useEffect(() => {
    if (!form.bikeId || !allServices.length) return;

    const clientServices = allServices.filter(
      (s) => s.client?.id === Number(form.bikeId),
    );

    if (!clientServices.length) return;

    // prefer the latest service that has not been billed yet
    const latestService =
      clientServices.find((s) => !s.bikeInvoiceId) || clientServices[0];
    setAutoServiceId(latestService.id);

    setForm((prev) => ({
      ...prev,
      vehicle: latestService.client?.bikeModel || "",
      serviceCategory: latestService.category?.name || "",
      serviceSubCategory: latestService.subService?.name || "",

      // ✅ ADD THESE TWO LINES
      discountType: latestService.discountType || "Fixed Amount",
      discountValue: latestService.discount || 0,
      advancePaid: latestService.advancePaid || 0,
    }));

    // Load service items
    if (
      latestService.serviceItems &&
      Array.isArray(latestService.serviceItems)
    ) {
      setInvoiceItems(
        latestService.serviceItems.map((item) => ({
          type: item.type,
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          cgst: item.cgst,
          sgst: item.sgst,
        })),
      );
    }
  }, [form.bikeId, allServices]);

  /* LOAD INVOICE IN EDIT MODE */
  useEffect(() => {
    if (!isEditMode) return;

    const fetchInvoice = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/api/bike-invoices/${id}`);
        const data = res.data;

        setForm({
          invoiceNumber: data.invoiceNumber,
          date: data.createdAt?.split("T")[0],
          bikeId: data.bikeId,
          vehicle: data.vehicle,
          serviceCategory: data.serviceCategory || "",
          serviceSubCategory: data.serviceSubCategory || "",
          notes: data.notes || "",
          discountType: data.discountType || "Fixed Amount",
          discountValue: data.discount || 0,
          advancePaid: data.advancePaid || 0,
          paymentMode: data.paymentMode,
          status: data.status,
        });

        // Load invoice items
        if (data.invoiceItems && Array.isArray(data.invoiceItems)) {
          setInvoiceItems(
            data.invoiceItems.map((item) => ({
              type: item.type,
              name: item.name,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              cgst: item.cgst,
              sgst: item.sgst,
            })),
          );
        }
      } catch (err) {
        console.error("Fetch invoice error:", err);
        setError("Failed to load invoice");
        toast.error(err.response?.data?.message || "Failed to load invoice");

        if (err.response?.status === 403 || err.response?.status === 404) {
          setTimeout(() => navigate("/bike-billing"), 2000);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchInvoice();
  }, [id, isEditMode, navigate]);

  /* LOAD EXISTING BIKE INVOICES (FOR DUPLICATE CHECK) */
  useEffect(() => {
    const fetchAllInvoices = async () => {
      try {
        const res = await api.get("/api/bike-invoices");
        setAllInvoices(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Fetch all invoices error:", err);
        setAllInvoices([]);
      }
    };

    fetchAllInvoices();
  }, []);

  useEffect(() => {
    if (!serviceId) return;

    const fetchService = async () => {
      try {
        const res = await api.get(`/api/bike-services/${serviceId}`);
        const service = res.data;

        setForm((prev) => ({
          ...prev,
          bikeId: service.client?.id,
          vehicle:
            `${service.client?.bikeBrand || ""} ${service.client?.bikeModel || ""}`.trim(),
          serviceCategory: service.category?.name,
          serviceSubCategory: service.subService?.name,
          discountType: service.discountType,
          discountValue: service.discount,
          advancePaid: service.advancePaid,
        }));

        if (Array.isArray(service.serviceItems)) {
          setInvoiceItems(service.serviceItems);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchService();
  }, [serviceId]);

  // Calculate totals
  const calculations = React.useMemo(() => {
    const partsSubtotal = invoiceItems
      .filter((item) => item.type === "Part")
      .reduce(
        (sum, item) => sum + Number(item.quantity) * Number(item.unitPrice),
        0,
      );

    const laborSubtotal = invoiceItems
      .filter((item) => item.type === "Labor")
      .reduce(
        (sum, item) => sum + Number(item.quantity) * Number(item.unitPrice),
        0,
      );

    const cgstTotal = invoiceItems.reduce(
      (sum, item) =>
        sum +
        (Number(item.quantity) * Number(item.unitPrice) * Number(item.cgst)) /
          100,
      0,
    );

    const sgstTotal = invoiceItems.reduce(
      (sum, item) =>
        sum +
        (Number(item.quantity) * Number(item.unitPrice) * Number(item.sgst)) /
          100,
      0,
    );

    const subtotal = partsSubtotal + laborSubtotal + cgstTotal + sgstTotal;

    const discount =
      form.discountType === "Fixed Amount"
        ? Number(form.discountValue || 0)
        : (subtotal * Number(form.discountValue || 0)) / 100;

    const grandTotal = subtotal - discount;
    const balanceDue = grandTotal - Number(form.advancePaid || 0);

    return {
      partsSubtotal,
      laborSubtotal,
      cgstTotal,
      sgstTotal,
      subtotal,
      discount,
      grandTotal,
      balanceDue,
    };
  }, [invoiceItems, form.discountType, form.discountValue, form.advancePaid]);

  // Invoice item handlers
  const addInvoiceItem = () => {
    setInvoiceItems([
      ...invoiceItems,
      { type: "Part", name: "", quantity: 1, unitPrice: 0, cgst: 9, sgst: 9 },
    ]);
  };

  const removeInvoiceItem = (index) => {
    setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
  };

  const updateInvoiceItem = (index, field, value) => {
    const updated = [...invoiceItems];
    updated[index][field] = value;
    setInvoiceItems(updated);
  };

  /* SUBMIT */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.bikeId) {
      toast.error("Please select Bike Owner");
      return;
    }

    if (invoiceItems.length === 0) {
      toast.error("Please add at least one invoice item");
      return;
    }

    // PAYMENT VALIDATION
    if (form.status === "Paid" && !form.paymentMode) {
      toast.error("Please select a Payment Mode for Paid invoices");
      return;
    }

    if (!form.paymentMode) {
      const allow = window.confirm(
        "You have NOT selected a Payment Mode.\n\nDo you still want to create invoice?",
      );
      if (!allow) return;
    }

    // Validate invoice items
    const invalidItems = invoiceItems.filter(
      (item) => !item.name || item.quantity <= 0 || item.unitPrice < 0,
    );

    if (invalidItems.length > 0) {
      toast.error("Please fill in all invoice item fields correctly");
      return;
    }

    try {
      setLoading(true);

      const payload = {
        ...form,
        bikeId: Number(form.bikeId),
        // which service this bill belongs to (backend links them so the
        // Services page shows Paid / Due correctly)
        serviceId: isEditMode
          ? null
          : serviceData?.id || serviceId || autoServiceId || null,
        parsedInvoiceItems: JSON.stringify(invoiceItems),
      };

      let createdInvoice = null;

      /* ============================
       EDIT MODE
    ============================ */
      if (isEditMode) {
        const res = await api.put(`/api/bike-invoices/${id}`, payload);

        // Adjust depending on your backend response structure
        createdInvoice = res.data.invoice || res.data;

        toast.success("Invoice updated successfully");
      } else {
        /* ============================
       CREATE MODE
    ============================ */
        const res = await api.post("/api/bike-invoices", payload);

        // IMPORTANT: Make sure backend returns invoice object or id
        createdInvoice = res.data.invoice || res.data;

        toast.success("Invoice created successfully");

        /* =========================================
         🔥 AUTO SEND FINAL INVOICE WHATSAPP
      ========================================= */
        if (createdInvoice?.id) {
          try {
            await api.post(
              `/api/bike-invoices/${createdInvoice.id}/send-whatsapp`,
            );

            toast.success("Invoice sent to client on WhatsApp");
          } catch (whatsAppError) {
            console.error("WhatsApp send failed:", whatsAppError);
            toast.error(
              `Invoice created but WhatsApp failed: ${
                whatsAppError.response?.data?.message || whatsAppError.message
              }`,
            );
          }
        }
      }

      setTimeout(() => navigate("/bike-billing"), 1200);
    } catch (err) {
      console.error("Submit error:", err);
      toast.error(err.response?.data?.message || "Failed to save invoice");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- UI ---------------- */
  const t = tk(isDark);
  const smallInput = smallInputClass(isDark);
  const money = (v) => fmtMoney(v);
  const seg = (on) =>
    `h-8 flex-1 rounded-lg text-[12px] font-black uppercase tracking-wider transition ${
      on
        ? t.chipNavy
        : isDark
          ? "text-slate-400 hover:text-white"
          : "text-slate-500 hover:text-[#001F3F]"
    }`;
  const ownerName =
    selectedBike?.ownerName ||
    clients.find((c) => String(c.id) === String(form.bikeId))?.ownerName;

  if (loading && isEditMode) {
    return (
      <div className={PAGE}>
        <PageLoader isDark={isDark} text="Loading invoice…" />
      </div>
    );
  }

  const previewBtn = (extra = "") => (
    <button
      type="button"
      onClick={() =>
        navigate("/bike-billing/preview", {
          state: {
            form,
            invoiceItems,
            calculations,
            bike: selectedBike, // ✅ REQUIRED
          },
        })
      }
      className={`${btnBase} h-11 border-2 px-4 ${t.btnGhost} ${extra}`}
    >
      <FiFileText size={14} /> Preview
    </button>
  );

  const submitBtn = (extra = "") => (
    <button
      type="submit"
      disabled={loading}
      className={`${btnBase} h-11 px-4 ${t.btnPrimary} shadow-xl ${extra}`}
    >
      {loading ? (
        <FiLoader size={14} className="animate-spin" />
      ) : (
        <FiSave size={14} />
      )}
      {loading ? "Saving…" : isEditMode ? "Update invoice" : "Create invoice"}
    </button>
  );

  return (
    <div className={PAGE}>
      <Toaster
        position="top-right"
        toastOptions={{ style: { fontSize: 14 } }}
      />

      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-7xl space-y-4 pb-28 sm:space-y-5 lg:pb-8"
      >
        {/* header */}
        <div className="space-y-3">
          <BackLink to="/bike-billing" label="Billing" isDark={isDark} />
          <PageHeading
            isDark={isDark}
            badge={isEditMode ? `Editing invoice` : "New invoice"}
            title={isEditMode ? "Edit" : "New"}
            accent="invoice."
            subtitle={
              isEditMode
                ? "Update invoice details."
                : "Fill in the details to generate a new invoice."
            }
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* ── left: sections ── */}
          <div className="min-w-0 space-y-4 sm:space-y-5">
            {/* 01 invoice info */}
            <SectionCard
              isDark={isDark}
              icon={FiFileText}
              step="01"
              title="Invoice information"
              subtitle="Customer, number and date"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Select
                  label="Bike owner"
                  icon={<FiUser size={12} />}
                  value={form.bikeId}
                  isDark={isDark}
                  onChange={(e) => {
                    const bike = clients.find(
                      (c) => c.id === Number(e.target.value),
                    );
                    setForm({ ...form, bikeId: e.target.value });
                    setSelectedBike(bike); // ✅ ADD THIS
                  }}
                >
                  <option value="">Select bike owner</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.ownerName} - {client.regNumber}
                    </option>
                  ))}
                </Select>

                <Input
                  label="Invoice number"
                  icon={<FiHash size={12} />}
                  value={form.invoiceNumber}
                  readOnly
                  isDark={isDark}
                  mono
                />

                <Input
                  label="Invoice date"
                  type="date"
                  icon={<FiCalendar size={12} />}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  isDark={isDark}
                />
              </div>
            </SectionCard>

            {/* 02 service details */}
            <SectionCard
              isDark={isDark}
              icon={FiTool}
              step="02"
              title="Service details"
              subtitle="What was done on the bike"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Input
                  label="Vehicle model"
                  icon={<FiTag size={12} />}
                  value={form.vehicle}
                  onChange={(e) =>
                    setForm({ ...form, vehicle: e.target.value })
                  }
                  isDark={isDark}
                  placeholder="e.g. Honda Activa"
                />
                <Input
                  label="Service category"
                  icon={<FiTool size={12} />}
                  value={form.serviceCategory}
                  onChange={(e) =>
                    setForm({ ...form, serviceCategory: e.target.value })
                  }
                  isDark={isDark}
                  placeholder="e.g. General service"
                />
                <Input
                  label="Service sub-category"
                  icon={<FiTool size={12} />}
                  value={form.serviceSubCategory}
                  onChange={(e) =>
                    setForm({ ...form, serviceSubCategory: e.target.value })
                  }
                  isDark={isDark}
                  placeholder="e.g. Oil change"
                />
              </div>

              <div className="mt-4">
                <FieldLabel isDark={isDark} label="Service notes" />
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Additional service notes…"
                  rows={3}
                  className={textAreaClass(isDark)}
                />
              </div>
            </SectionCard>

            {/* 03 items */}
            <SectionCard
              isDark={isDark}
              icon={FiPackage}
              step="03"
              title="Invoice items"
              subtitle="Parts and labour on this bill"
              right={
                <span className={`text-[12px] font-bold ${t.muted}`}>
                  {money(calculations.subtotal)}
                </span>
              }
            >
              {/* column labels – desktop */}
              <div className="mb-2 hidden grid-cols-12 gap-2 px-1 text-[12px] font-black uppercase tracking-wider text-slate-400 xl:grid">
                <span className="col-span-2">Type</span>
                <span className="col-span-3">Item</span>
                <span className="col-span-1">Qty</span>
                <span className="col-span-2">Price</span>
                <span className="col-span-1">CGST%</span>
                <span className="col-span-1">SGST%</span>
                <span className="col-span-2 text-right">Total</span>
              </div>

              <div className="space-y-2">
                {invoiceItems.map((item, index) => {
                  const base =
                    Number(item.quantity) * Number(item.unitPrice) || 0;
                  const lineTotal =
                    base +
                    (base * Number(item.cgst || 0)) / 100 +
                    (base * Number(item.sgst || 0)) / 100;
                  const mobileLabel =
                    "mb-1 block text-[12px] font-bold uppercase tracking-wider text-slate-400 xl:hidden";
                  return (
                    <div
                      key={index}
                      className={`rounded-xl border-2 p-3 xl:p-2 ${t.inner}`}
                    >
                      <div className="grid grid-cols-6 gap-2 xl:grid-cols-12 xl:items-start">
                        {/* type */}
                        <div className="col-span-4 xl:col-span-2">
                          <span className={mobileLabel}>
                            Type · item #{index + 1}
                          </span>
                          <div
                            className={`flex h-10 rounded-xl border-2 p-1 ${isDark ? "border-white/10" : "border-[#CBD5E1] bg-white"}`}
                          >
                            <button
                              type="button"
                              className={seg(item.type === "Part")}
                              onClick={() =>
                                updateInvoiceItem(index, "type", "Part")
                              }
                            >
                              Part
                            </button>
                            <button
                              type="button"
                              className={seg(item.type === "Labor")}
                              onClick={() =>
                                updateInvoiceItem(index, "type", "Labor")
                              }
                            >
                              Labour
                            </button>
                          </div>
                        </div>
                        <div className="col-span-2 flex justify-end xl:hidden">
                          <button
                            type="button"
                            onClick={() => removeInvoiceItem(index)}
                            aria-label="Remove item"
                            className="mt-5 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-red-500/30 text-red-500 hover:bg-red-500/10"
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>

                        {/* name */}
                        <div className="col-span-6 min-w-0 xl:col-span-3">
                          <span className={mobileLabel}>Item name</span>
                          <input
                            value={item.name}
                            onChange={(e) =>
                              updateInvoiceItem(index, "name", e.target.value)
                            }
                            placeholder={
                              item.type === "Labor" ? "Labour" : "Part name"
                            }
                            className={smallInput}
                          />
                        </div>

                        {/* qty */}
                        <div className="col-span-2 xl:col-span-1">
                          <span className={mobileLabel}>Qty</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            value={item.quantity}
                            onChange={(e) =>
                              updateInvoiceItem(
                                index,
                                "quantity",
                                e.target.value,
                              )
                            }
                            placeholder="1"
                            className={smallInput}
                          />
                        </div>

                        {/* price */}
                        <div className="col-span-4 xl:col-span-2">
                          <span className={mobileLabel}>Unit price (₹)</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            value={item.unitPrice}
                            onChange={(e) =>
                              updateInvoiceItem(
                                index,
                                "unitPrice",
                                e.target.value,
                              )
                            }
                            placeholder="0.00"
                            className={smallInput}
                          />
                        </div>

                        {/* cgst */}
                        <div className="col-span-2 xl:col-span-1">
                          <span className={mobileLabel}>CGST %</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            value={item.cgst}
                            onChange={(e) =>
                              updateInvoiceItem(index, "cgst", e.target.value)
                            }
                            placeholder="9"
                            className={smallInput}
                          />
                        </div>

                        {/* sgst */}
                        <div className="col-span-2 xl:col-span-1">
                          <span className={mobileLabel}>SGST %</span>
                          <input
                            type="number"
                            inputMode="decimal"
                            value={item.sgst}
                            onChange={(e) =>
                              updateInvoiceItem(index, "sgst", e.target.value)
                            }
                            placeholder="9"
                            className={smallInput}
                          />
                        </div>

                        {/* total + remove (desktop) */}
                        <div className="col-span-2 flex items-end justify-end gap-2 xl:col-span-2 xl:items-center">
                          <div className="text-right">
                            <span className={mobileLabel}>Total</span>
                            <p
                              className={`flex h-10 items-center justify-end text-[14px] font-black ${t.heading}`}
                            >
                              {money(lineTotal)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeInvoiceItem(index)}
                            aria-label="Remove item"
                            className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-red-500/30 text-red-500 hover:bg-red-500/10 xl:flex"
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={addInvoiceItem}
                className={`${btnBase} mt-3 h-9 border-2 px-3 ${t.btnGhost}`}
              >
                <FiPlus size={14} /> Add item
              </button>
            </SectionCard>

            {/* 04 discount & payment */}
            <SectionCard
              isDark={isDark}
              icon={FiCreditCard}
              step="04"
              title="Discount & payment"
              subtitle="Discount, advance and how it was paid"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel
                    isDark={isDark}
                    icon={<FiPercent size={12} />}
                    label="Discount"
                  />
                  <div className="flex gap-2">
                    <div
                      className={`flex w-24 shrink-0 rounded-xl border-2 p-1 ${isDark ? "border-white/10" : "border-[#CBD5E1]"}`}
                    >
                      <button
                        type="button"
                        className={seg(form.discountType === "Fixed Amount")}
                        onClick={() =>
                          setForm({ ...form, discountType: "Fixed Amount" })
                        }
                      >
                        ₹
                      </button>
                      <button
                        type="button"
                        className={seg(form.discountType === "Percentage")}
                        onClick={() =>
                          setForm({ ...form, discountType: "Percentage" })
                        }
                      >
                        %
                      </button>
                    </div>
                    <input
                      type="number"
                      inputMode="decimal"
                      value={form.discountValue}
                      onChange={(e) =>
                        setForm({ ...form, discountValue: e.target.value })
                      }
                      placeholder="0"
                      className={smallInput}
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel
                    isDark={isDark}
                    icon={<FiDollarSign size={12} />}
                    label="Advance paid (₹)"
                  />
                  <input
                    type="number"
                    inputMode="decimal"
                    value={form.advancePaid}
                    onChange={(e) =>
                      setForm({ ...form, advancePaid: e.target.value })
                    }
                    placeholder="0.00"
                    className={smallInput}
                  />
                </div>

                <Select
                  label="Payment mode"
                  icon={<FiCreditCard size={12} />}
                  value={form.paymentMode}
                  onChange={(e) =>
                    setForm({ ...form, paymentMode: e.target.value })
                  }
                  isDark={isDark}
                >
                  <option value="">Select payment</option>
                  <option>Cash</option>
                  <option>UPI</option>
                  <option>Card</option>
                  <option>Bank Transfer</option>
                </Select>

                <div>
                  <FieldLabel
                    isDark={isDark}
                    icon={<FiCheckCircle size={12} />}
                    label="Payment status"
                  />
                  <div
                    className={`flex h-11 rounded-xl border-2 p-1 ${isDark ? "border-white/10" : "border-[#CBD5E1]"}`}
                  >
                    {["Pending", "Paid"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setForm({ ...form, status: st })}
                        className={`${seg(form.status === st)} h-full`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </SectionCard>
          </div>

          {/* ── right: summary ── */}
          <aside>
            <div className="space-y-4 lg:sticky lg:top-20">
              <div className={`overflow-hidden rounded-2xl border-2 ${t.card}`}>
                <div
                  className={`flex items-center gap-3 border-b-2 px-4 py-3 ${t.cardHead}`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
                  >
                    <FaRupeeSign size={14} />
                  </div>
                  <div className="min-w-0">
                    <h2
                      className={`truncate text-[14px] font-black uppercase tracking-tight ${t.heading}`}
                    >
                      Invoice summary
                    </h2>
                    <p className={`truncate text-[12px] font-medium ${t.muted}`}>
                      {ownerName || "No customer selected"}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 p-4 text-[14px]">
                  <SumRow isDark={isDark} label="Parts" value={money(calculations.partsSubtotal)} />
                  <SumRow isDark={isDark} label="Labour" value={money(calculations.laborSubtotal)} />
                  <SumRow isDark={isDark} label="CGST" value={money(calculations.cgstTotal)} />
                  <SumRow isDark={isDark} label="SGST" value={money(calculations.sgstTotal)} />
                  <div className={`border-t-2 pt-2 ${t.line}`}>
                    <SumRow isDark={isDark} label="Subtotal" value={money(calculations.subtotal)} />
                  </div>
                  {calculations.discount > 0 && (
                    <SumRow
                      isDark={isDark}
                      label="Discount"
                      value={`− ${money(calculations.discount)}`}
                      accent="text-red-500"
                    />
                  )}
                  {form.advancePaid > 0 && (
                    <SumRow
                      isDark={isDark}
                      label="Advance paid"
                      value={`− ${money(form.advancePaid)}`}
                      accent="text-blue-500"
                    />
                  )}

                  <div
                    className={`mt-2 grid grid-cols-2 gap-3 rounded-xl border-2 p-3 ${t.inner}`}
                  >
                    <div>
                      <p className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
                        Grand total
                      </p>
                      <p className={`text-[16px] font-black ${t.heading}`}>
                        {money(calculations.grandTotal)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
                        Balance due
                      </p>
                      <p
                        className={`text-[16px] font-black ${calculations.balanceDue > 0 ? "text-red-500" : "text-green-600"}`}
                      >
                        {money(calculations.balanceDue)}
                      </p>
                    </div>
                  </div>

                  <div className="hidden gap-2 pt-2 lg:grid">
                    {submitBtn("w-full")}
                    <div className="grid grid-cols-2 gap-2">
                      {previewBtn()}
                      <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className={`${btnBase} h-11 border-2 px-4 ${t.btnGhost}`}
                      >
                        <FiX size={14} /> Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* sticky bar – phone/tablet */}
        <div className={stickyBarClass(isDark)} style={stickyBarStyle}>
          <div className="mx-auto flex max-w-xl items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="whitespace-nowrap text-[12px] font-bold uppercase tracking-wider text-slate-400">
                Total
              </p>
              <p className={`truncate text-[16px] font-black ${t.heading}`}>
                {money(calculations.grandTotal)}
              </p>
            </div>
            {previewBtn("px-3")}
            {submitBtn("px-4")}
          </div>
        </div>
      </form>
    </div>
  );
}

/* Helper Components */
function SumRow({ isDark, label, value, accent }) {
  const t = tk(isDark);
  return (
    <div className="flex items-center justify-between">
      <span className={`font-medium ${t.muted}`}>{label}</span>
      <span className={`font-bold tabular-nums ${accent || t.heading}`}>
        {value}
      </span>
    </div>
  );
}

function Input({
  label,
  icon,
  type = "text",
  value,
  onChange,
  readOnly,
  isDark,
  placeholder,
  mono,
}) {
  return (
    <div className="min-w-0">
      <FieldLabel isDark={isDark} icon={icon} label={label} />
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={onChange}
        placeholder={placeholder}
        className={inputClass(
          isDark,
          `${readOnly ? "cursor-not-allowed opacity-70" : ""} ${mono ? "font-mono" : ""}`,
        )}
      />
    </div>
  );
}

function Select({ label, icon, children, value, onChange, isDark }) {
  return (
    <div className="min-w-0">
      <FieldLabel isDark={isDark} icon={icon} label={label} />
      <div className="relative">
        <select
          value={value}
          onChange={onChange}
          className={inputClass(isDark, "cursor-pointer")}
        >
          {children}
        </select>
      </div>
    </div>
  );
}