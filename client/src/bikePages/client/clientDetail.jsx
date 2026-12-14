// client/src/bikePages/client/clientDetail.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  FiEdit,
  FiPhone,
  FiMail,
  FiMapPin,
  FiX,
  FiTrash2,
  FiSave,
  FiLoader,
  FiAlertCircle,
  FiDollarSign,
  FiTool,
  FiCalendar,
  FiPlus,
  FiFileText,
  FiChevronRight,
  FiImage,
  FiCreditCard,
  FiHash,
  FiDroplet,
  FiUser,
  FiUserCheck,
} from "react-icons/fi";
import { BsFuelPumpFill } from "react-icons/bs";
import { Bike } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { Toaster, toast } from "react-hot-toast";
import { useTheme } from "../../contexts/ThemeContext";
import api from "../../utils/axiosInstance";
import {
  PAGE,
  BackLink,
  BikeImage,
  Plate,
  InfoItem,
  SectionCard,
  FieldLabel,
  ConfirmDialog,
  PageLoader,
  EmptyState,
  tk,
  btnBase,
  btnDanger,
  inputClass,
  textAreaClass,
  statusClass,
} from "../bikeUi";

/** Reg. / chassis numbers: CAPITAL letters + digits only */
const toCode = (value = "") =>
  String(value)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";
const money = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const imageSrc = (img) => {
  if (!img) return null;
  if (img.startsWith("data:image") || img.startsWith("http")) return img;
  return `${import.meta.env.VITE_API_BASE_URL || ""}${img}`;
};

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark } = useTheme();
  const t = tk(isDark);

  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("services");
  const [isEditMode, setIsEditMode] = useState(location?.state?.edit || false);
  const [formData, setFormData] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sendingWa, setSendingWa] = useState(false);

  const [activeImage, setActiveImage] = useState("");
  const [clientServices, setClientServices] = useState([]);
  const [clientInvoices, setClientInvoices] = useState([]);

  /* ---------------- data ---------------- */
  useEffect(() => {
    if (!id) return;

    const fetchClient = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get(`/api/bikes/${id}`);
        const data = res.data || {};
        setClient(data);
        setFormData({
          ...data,
          regNumber: toCode(data.regNumber),
          vin: toCode(data.vin),
        });
        setActiveImage(data.adImage || data.bikeImage || data.carImage || "");
      } catch (err) {
        console.error("Fetch client error:", err);
        const msg =
          err.response?.data?.message || err.message || "Failed to load client";
        setError(msg);
        toast.error(msg);
        if (err.response?.status === 403 || err.response?.status === 404) {
          setTimeout(() => navigate("/bike-clients"), 2000);
        }
      } finally {
        setLoading(false);
      }
    };

    const fetchServices = async () => {
      try {
        const res = await api.get("/api/bike-services");
        const list = Array.isArray(res.data) ? res.data : [];
        setClientServices(
          list
            .filter((s) => Number(s.clientId) === Number(id))
            .sort(
              (a, b) =>
                new Date(b.inDate || b.createdAt) -
                new Date(a.inDate || a.createdAt),
            ),
        );
      } catch (err) {
        console.error("Fetch services error:", err);
      }
    };

    const fetchInvoices = async () => {
      try {
        const res = await api.get("/api/bike-invoices");
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        setClientInvoices(
          list
            .filter((inv) => Number(inv.bikeId) === Number(id))
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
        );
      } catch (err) {
        console.error("Fetch invoices error:", err);
      }
    };

    fetchClient();
    fetchServices();
    fetchInvoices();
  }, [id, navigate]);

  /* ---------------- derived ---------------- */
  const lastService = clientServices[0]?.inDate || clientServices[0]?.createdAt;
  const totalBilled = useMemo(
    () =>
      clientInvoices.reduce(
        (sum, inv) => sum + Number(inv.grandTotal || inv.totalAmount || 0),
        0,
      ),
    [clientInvoices],
  );
  const balanceDue = useMemo(
    () =>
      clientInvoices
        .filter((inv) => String(inv.status).toLowerCase() !== "paid")
        .reduce(
          (sum, inv) => sum + Number(inv.balanceDue ?? inv.grandTotal ?? 0),
          0,
        ),
    [clientInvoices],
  );

  /* ---------------- actions ---------------- */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };
  const handleCodeChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: toCode(value) }));
  };

  const handleUpdateClient = async () => {
    if (
      !formData.ownerName?.trim() ||
      !formData.phone?.trim() ||
      !formData.regNumber
    ) {
      toast.error("Name, phone and registration number are required");
      return;
    }
    try {
      setSaving(true);
      const payload = {
        ...formData,
        regNumber: toCode(formData.regNumber),
        vin: toCode(formData.vin),
      };
      await api.put(`/api/bikes/${id}`, payload);
      const res = await api.get(`/api/bikes/${id}`);
      setClient(res.data);
      setFormData({
        ...res.data,
        regNumber: toCode(res.data.regNumber),
        vin: toCode(res.data.vin),
      });
      setIsEditMode(false);
      toast.success("Client updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update client");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClient = async () => {
    try {
      await api.delete(`/api/bikes/${id}`);
      toast.success("Client deleted");
      navigate("/bike-clients");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete client");
    } finally {
      setConfirmDelete(false);
    }
  };

  const handleManualWhatsApp = async () => {
    if (
      !window.confirm(
        `Send 'Vehicle Received' message to ${client?.phone || "this client"}?`,
      )
    )
      return;
    try {
      setSendingWa(true);
      await api.put(`/api/bikes/${id}`, { sendWhatsApp: true });
      toast.success("WhatsApp receipt sent");
    } catch (err) {
      console.error("WhatsApp error:", err);
      toast.error(err.response?.data?.message || "Failed to send WhatsApp");
    } finally {
      setSendingWa(false);
    }
  };

  const cancelEdit = () => {
    setIsEditMode(false);
    setFormData({
      ...client,
      regNumber: toCode(client.regNumber),
      vin: toCode(client.vin),
    });
  };

  /* ---------------- states ---------------- */
  if (loading) {
    return (
      <div className={PAGE}>
        <PageLoader isDark={isDark} text="Loading client…" />
      </div>
    );
  }

  if (error || !client) {
    return (
      <div className={PAGE}>
        <Toaster />
        <div className="mx-auto max-w-xl pt-10">
          <EmptyState
            isDark={isDark}
            icon={FiAlertCircle}
            title="Client not found"
            text={error || "This client may have been removed."}
            action={
              <button
                type="button"
                onClick={() => navigate("/bike-clients")}
                className={`${btnBase} h-10 px-4 ${t.btnPrimary}`}
              >
                Back to clients
              </button>
            }
          />
        </div>
      </div>
    );
  }

  const fullName = client.ownerName || client.fullName || "Unknown";
  const bikeName =
    [
      client.bikeBrand || client.vehicleMake,
      client.bikeModel || client.vehicleModel,
    ]
      .filter(Boolean)
      .join(" ") || "Bike";
  const damageImages = Array.isArray(client.damageImages)
    ? client.damageImages
    : [];
  const mainImage = client.adImage || client.bikeImage || client.carImage || "";
  const gallery = [mainImage, ...damageImages].filter(Boolean);

  const tabs = [
    {
      key: "services",
      label: "Services",
      icon: FiTool,
      count: clientServices.length,
    },
    {
      key: "invoices",
      label: "Invoices",
      icon: FiFileText,
      count: clientInvoices.length,
    },
    { key: "photos", label: "Photos", icon: FiImage, count: gallery.length },
  ];

  const inputCls = inputClass(isDark);

  return (
    <div className={PAGE}>
      <Toaster
        position="top-right"
        toastOptions={{ style: { fontSize: 14 } }}
      />

      <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
        {/* ── top actions ── */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BackLink to="/bike-clients" label="Clients" isDark={isDark} />

          <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto">
            {isEditMode ? (
              <>
                <span className="hidden sm:block" />
                <button
                  type="button"
                  onClick={cancelEdit}
                  className={`${btnBase} h-10 border-2 px-4 ${t.btnGhost}`}
                >
                  <FiX size={14} /> Cancel
                </button>
                <button
                  type="button"
                  onClick={handleUpdateClient}
                  disabled={saving}
                  className={`${btnBase} col-span-2 h-10 px-4 ${t.btnPrimary} shadow-lg sm:col-span-1`}
                >
                  {saving ? (
                    <FiLoader size={14} className="animate-spin" />
                  ) : (
                    <FiSave size={14} />
                  )}
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleManualWhatsApp}
                  disabled={sendingWa}
                  className={`${btnBase} h-10 bg-green-600 px-4 text-white shadow-lg hover:bg-green-700`}
                  title="Send 'Vehicle Received' on WhatsApp"
                >
                  {sendingWa ? (
                    <FiLoader size={14} className="animate-spin" />
                  ) : (
                    <FaWhatsapp size={14} />
                  )}{" "}
                  Receipt
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditMode(true)}
                  className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
                >
                  <FiEdit size={14} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className={`${btnBase} h-10 px-4 ${btnDanger}`}
                >
                  <FiTrash2 size={14} /> Delete
                </button>
              </>
            )}
          </div>
        </div>

        {/* ── hero ── */}
        <div className={`overflow-hidden rounded-2xl border-2 ${t.card}`}>
          <div className="grid grid-cols-1 md:grid-cols-5">
            {/* photo */}
            <div className="relative md:col-span-2">
              <BikeImage
                key={activeImage || mainImage}
                src={imageSrc(activeImage || mainImage)}
                className="h-52 w-full !object-contain sm:h-64 md:h-full md:min-h-[280px]"
                label={bikeName}
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#000814]/60 via-transparent to-transparent md:bg-gradient-to-r" />
              <div className="absolute left-3 top-3">
                <Plate value={toCode(client.regNumber)} />
              </div>
              {gallery.length > 1 && (
                <div className="absolute bottom-3 left-3 right-3 flex gap-1.5 overflow-x-auto">
                  {gallery.slice(0, 6).map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImage(img)}
                      className={`h-10 w-10 shrink-0 overflow-hidden rounded-lg border-2 bg-white ${
                        (activeImage || mainImage) === img
                          ? "border-white shadow-lg"
                          : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imageSrc(img)}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* details */}
            <div className="space-y-5 p-4 sm:p-6 md:col-span-3">
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[16px] font-black shadow-lg ${t.chipNavy}`}
                >
                  {fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h1
                    className={`truncate text-[16px] font-black uppercase tracking-tight ${t.heading}`}
                  >
                    {fullName}
                  </h1>
                  <p
                    className={`truncate text-[14px] font-semibold ${t.muted}`}
                  >
                    {bikeName}
                    {client.bikeYear ? (
                      <span className="font-light italic">
                        {" "}
                        · {client.bikeYear}
                      </span>
                    ) : null}
                  </p>
                  <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-green-500/30 bg-green-500/10 px-2 py-px text-[12px] font-bold text-green-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-green-500" />{" "}
                    Active
                  </span>
                </div>
              </div>

              <div
                className={`grid grid-cols-2 gap-3 rounded-xl border-2 p-3 sm:grid-cols-4 ${t.inner}`}
              >
                <HeroStat isDark={isDark} label="Services">
                  {clientServices.length}
                </HeroStat>
                <HeroStat isDark={isDark} label="Last service">
                  {fmtDate(lastService)}
                </HeroStat>
                <HeroStat isDark={isDark} label="Total billed">
                  {money(totalBilled)}
                </HeroStat>
                <HeroStat isDark={isDark} label="Pending" danger>
                  {money(balanceDue)}
                </HeroStat>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Spec
                  isDark={isDark}
                  icon={BsFuelPumpFill}
                  label="Fuel"
                  value={client.fuel}
                />
                <Spec
                  isDark={isDark}
                  icon={FiDroplet}
                  label="Colour"
                  value={client.color}
                />
                <Spec
                  isDark={isDark}
                  icon={FiCalendar}
                  label="Year"
                  value={client.bikeYear}
                />
                <Spec
                  isDark={isDark}
                  icon={Bike}
                  label="Brand"
                  value={client.bikeBrand || client.vehicleMake}
                />
              </div>
            </div>
          </div>
        </div>

        {isEditMode ? (
          /* ── inline edit ── */
          <div className="space-y-4 sm:space-y-5">
            <SectionCard
              isDark={isDark}
              icon={FiUser}
              step="01"
              title="Customer"
              subtitle="Contact details"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <EditField
                  isDark={isDark}
                  label="Owner name"
                  required
                  name="ownerName"
                  value={formData.ownerName}
                  onChange={handleChange}
                />
                <EditField
                  isDark={isDark}
                  label="Phone"
                  required
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                />
                <EditField
                  isDark={isDark}
                  label="Email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                />
                <EditField
                  isDark={isDark}
                  label="Address"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                />
              </div>
            </SectionCard>

            <SectionCard
              isDark={isDark}
              icon={Bike}
              step="02"
              title="Bike"
              subtitle="Make, model and registration"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <EditField
                  isDark={isDark}
                  label="Brand"
                  name="bikeBrand"
                  value={formData.bikeBrand}
                  onChange={handleChange}
                />
                <EditField
                  isDark={isDark}
                  label="Model"
                  name="bikeModel"
                  value={formData.bikeModel}
                  onChange={handleChange}
                />
                <EditField
                  isDark={isDark}
                  label="Registration number"
                  required
                  name="regNumber"
                  value={formData.regNumber}
                  onChange={handleCodeChange}
                  code
                  maxLength={15}
                  placeholder="KA01AB1234"
                />
                <EditField
                  isDark={isDark}
                  label="Chassis / VIN number"
                  name="vin"
                  value={formData.vin}
                  onChange={handleCodeChange}
                  code
                  maxLength={25}
                />
                <EditField
                  isDark={isDark}
                  label="Year"
                  name="bikeYear"
                  type="number"
                  value={formData.bikeYear}
                  onChange={handleChange}
                />
                <div className="grid grid-cols-2 gap-3">
                  <EditField
                    isDark={isDark}
                    label="Colour"
                    name="color"
                    value={formData.color}
                    onChange={handleChange}
                  />
                  <div className="min-w-0">
                    <FieldLabel isDark={isDark} label="Fuel" />
                    <select
                      name="fuel"
                      value={formData.fuel || ""}
                      onChange={handleChange}
                      className={`${inputCls} cursor-pointer`}
                    >
                      <option value="">Select</option>
                      <option value="Petrol">Petrol</option>
                      <option value="Electric">Electric</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="CNG">CNG</option>
                    </select>
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              isDark={isDark}
              icon={FiFileText}
              step="03"
              title="Notes"
              subtitle="Anything worth remembering"
            >
              <textarea
                name="notes"
                value={formData.notes || ""}
                onChange={handleChange}
                rows={3}
                className={textAreaClass(isDark)}
              />
            </SectionCard>
          </div>
        ) : (
          <>
            {/* ── contact & bike info ── */}
            <div className={`overflow-hidden rounded-2xl border-2 ${t.card}`}>
              <div
                className={`flex items-center gap-3 border-b-2 px-4 py-3 sm:px-5 ${t.cardHead}`}
              >
                <FiUserCheck size={14} className={t.heading} />
                <h2
                  className={`text-[14px] font-black uppercase tracking-tight ${t.heading}`}
                >
                  Contact & bike
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-4">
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
                <InfoItem
                  isDark={isDark}
                  icon={FiMapPin}
                  label="Address"
                  value={client.address}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiCalendar}
                  label="Last service"
                  value={fmtDate(lastService)}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiCreditCard}
                  label="Registration"
                  value={toCode(client.regNumber)}
                  mono
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiHash}
                  label="VIN / Chassis"
                  value={toCode(client.vin)}
                  mono
                />
                <InfoItem
                  isDark={isDark}
                  icon={Bike}
                  label="Bike"
                  value={bikeName}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiUser}
                  label="Received by"
                  value={client.receiverName}
                />
              </div>
            </div>

            {/* notes */}
            {client.notes && (
              <div className="rounded-2xl border-2 border-amber-500/30 bg-amber-500/10 px-4 py-3">
                <p className="flex items-center gap-1.5 text-[12px] font-black uppercase tracking-[0.2em] text-amber-600">
                  <FiFileText size={12} /> Notes
                </p>
                <p
                  className={`mt-1 whitespace-pre-wrap text-[14px] ${t.body}`}
                >
                  {client.notes}
                </p>
              </div>
            )}

            {/* ── tabs ── */}
            <div className={`overflow-hidden rounded-2xl border-2 ${t.card}`}>
              <div
                className={`flex flex-col gap-3 border-b-2 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4 ${t.cardHead}`}
              >
                <div
                  className={`flex gap-1 overflow-x-auto rounded-xl border-2 p-1 ${isDark ? "border-white/10 bg-[#000814]/40" : "border-[#CBD5E1] bg-white"}`}
                >
                  {tabs.map((tab) => {
                    const on = activeTab === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setActiveTab(tab.key)}
                        className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[12px] font-black uppercase tracking-wider transition ${
                          on
                            ? t.chipNavy
                            : `${t.muted} ${isDark ? "hover:text-white" : "hover:text-[#001F3F]"}`
                        }`}
                      >
                        <tab.icon size={12} />
                        {tab.label}
                        {tab.count > 0 && (
                          <span
                            className={`rounded-md px-1.5 text-[12px] ${on ? (isDark ? "bg-[#001F3F]/10" : "bg-white/20") : isDark ? "bg-white/10" : "bg-slate-100"}`}
                          >
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {activeTab === "services" && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate("/bike-services/add", {
                        state: { bikeId: Number(id) },
                      })
                    }
                    className={`${btnBase} h-9 px-4 ${t.btnPrimary}`}
                  >
                    <FiPlus size={14} /> Add service
                  </button>
                )}
                {activeTab === "invoices" && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate("/bill/new", {
                        state: {
                          bikeId: Number(id),
                          clientName: fullName,
                          vehicle: bikeName,
                        },
                      })
                    }
                    className={`${btnBase} h-9 bg-green-600 px-4 text-white hover:bg-green-700`}
                  >
                    <FiPlus size={14} /> Create invoice
                  </button>
                )}
              </div>

              <div className="p-3 sm:p-4">
                {/* services */}
                {activeTab === "services" &&
                  (clientServices.length ? (
                    <div className="space-y-2">
                      {clientServices.map((s) => (
                        <Row
                          key={s.id}
                          isDark={isDark}
                          icon={FiTool}
                          onClick={() => navigate(`/bike-services/${s.id}`)}
                          title={
                            s.subService?.name ||
                            s.subServiceText ||
                            s.category?.name ||
                            s.categoryText ||
                            "Service"
                          }
                          meta={`${fmtDate(s.inDate || s.createdAt)}${
                            s.assignedMechanic ? ` · ${s.assignedMechanic}` : ""
                          }`}
                          amount={money(s.grandTotal)}
                          status={s.status || "Pending"}
                        />
                      ))}
                    </div>
                  ) : (
                    <Empty
                      isDark={isDark}
                      icon={FiTool}
                      text="No services yet for this bike."
                    />
                  ))}

                {/* invoices */}
                {activeTab === "invoices" &&
                  (clientInvoices.length ? (
                    <div className="space-y-2">
                      {clientInvoices.map((inv) => (
                        <Row
                          key={inv.id}
                          isDark={isDark}
                          icon={FiDollarSign}
                          onClick={() => navigate(`/bill/${inv.id}`)}
                          title={`Invoice #${inv.invoiceNumber || inv.id}`}
                          mono
                          meta={`${fmtDate(inv.createdAt)}${
                            inv.paymentMode ? ` · ${inv.paymentMode}` : ""
                          }`}
                          amount={money(inv.grandTotal || inv.totalAmount)}
                          status={inv.status || "Pending"}
                        />
                      ))}
                    </div>
                  ) : (
                    <Empty
                      isDark={isDark}
                      icon={FiDollarSign}
                      text="No invoices yet for this bike."
                    />
                  ))}

                {/* photos */}
                {activeTab === "photos" &&
                  (gallery.length ? (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                      {gallery.map((img, i) => (
                        <a
                          key={i}
                          href={imageSrc(img)}
                          target="_blank"
                          rel="noreferrer"
                          className={`group relative aspect-square overflow-hidden rounded-xl border-2 ${t.inner}`}
                        >
                          <img
                            src={imageSrc(img)}
                            alt=""
                            className="h-full w-full object-cover transition group-hover:scale-105"
                          />
                          <span className="absolute bottom-1 left-1 rounded bg-[#000814]/70 px-1.5 text-[12px] font-bold text-white">
                            {i === 0 && mainImage
                              ? "Bike"
                              : `Damage ${mainImage ? i : i + 1}`}
                          </span>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <Empty
                      isDark={isDark}
                      icon={FiImage}
                      text="No photos added. Use Edit on the client form to add some."
                    />
                  ))}
              </div>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        isDark={isDark}
        open={confirmDelete}
        title="Delete client?"
        message={`${fullName} (${toCode(client.regNumber) || "no reg."}) will be removed. This can't be undone.`}
        confirmText="Delete"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={handleDeleteClient}
      />
    </div>
  );
}

/* ---------- small building blocks (outside the component so inputs keep focus) ---------- */
function HeroStat({ isDark, label, children, danger }) {
  const t = tk(isDark);
  return (
    <div className="min-w-0">
      <p className="truncate text-[12px] font-bold uppercase tracking-[0.15em] text-slate-400">
        {label}
      </p>
      <p
        className={`truncate text-[16px] font-black ${danger ? "text-red-500" : t.heading}`}
      >
        {children}
      </p>
    </div>
  );
}

function Spec({ isDark, icon: Icon, label, value }) {
  const t = tk(isDark);
  return (
    <div className={`rounded-xl border-2 p-2.5 ${t.inner}`}>
      <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-slate-400">
        <Icon size={12} /> {label}
      </p>
      <p className={`mt-0.5 truncate text-[14px] font-bold ${t.heading}`}>
        {value || "—"}
      </p>
    </div>
  );
}

function Row({ isDark, icon: Icon, title, meta, amount, status, onClick, mono }) {
  const t = tk(isDark);
  return (
    <button
      type="button"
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
        <p className={`truncate text-[12px] font-medium ${t.muted}`}>{meta}</p>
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
      <FiChevronRight size={14} className="shrink-0 text-slate-400" />
    </button>
  );
}

function Empty({ isDark, icon: Icon, text }) {
  const t = tk(isDark);
  return (
    <div className="py-10 text-center">
      <div
        className={`mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl ${isDark ? "bg-white/5 text-slate-500" : "bg-[#F8FAFC] text-slate-400"}`}
      >
        <Icon size={16} />
      </div>
      <p className={`text-[14px] font-semibold ${t.muted}`}>{text}</p>
    </div>
  );
}

function EditField({
  isDark,
  label,
  required,
  name,
  value,
  onChange,
  type = "text",
  code,
  maxLength,
  placeholder,
}) {
  return (
    <div className="min-w-0">
      <FieldLabel isDark={isDark} label={label} required={required} />
      <input
        type={type}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        {...(code ? { autoCapitalize: "characters", spellCheck: false } : {})}
        className={inputClass(
          isDark,
          code ? "font-mono uppercase tracking-wide" : "",
        )}
      />
    </div>
  );
}