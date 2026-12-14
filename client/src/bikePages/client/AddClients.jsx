// client/src/bikePages/client/AddClients.jsx
import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import {
  FiSave,
  FiCamera,
  FiUser,
  FiUpload,
  FiTrash2,
  FiImage,
  FiFileText,
  FiLoader,
  FiCheck,
  FiX,
} from "react-icons/fi";
import { Bike } from "lucide-react";
import { Toaster, toast } from "react-hot-toast";
import { useTheme } from "../../contexts/ThemeContext";
import { processImage as BikeprocessImage } from "/src/bikePages/OCRScanner/utils/BikeOCRProcessor.js";
import api from "../../utils/axiosInstance";
import {
  PAGE,
  PageHeading,
  SectionCard,
  FieldLabel,
  BackLink,
  BikeImage,
  Plate,
  PageLoader,
  tk,
  btnBase,
  inputClass,
  textAreaClass,
  stickyBarClass,
  stickyBarStyle,
} from "../bikeUi";

const EMPTY_FORM = {
  fullName: "",
  phone: "",
  email: "",
  address: "",
  receiverName: "",
  vehicleMake: "",
  vehicleModel: "",
  vehicleYear: "",
  regNumber: "",
  vin: "",
  color: "",
  fuel: "",
  notes: "",
  carImage: "",
  adImage: "",
  damageImages: [],
};

/** Reg. / chassis numbers: CAPITAL letters + digits only (spaces, dashes removed) */
const toCode = (value = "") =>
  String(value)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

/* ---------- text helpers for brand / model matching ---------- */
const normalizeBrand = (str = "") =>
  str
    .toLowerCase()
    .replace(/ltd|limited|company|co|motor|motors|corp|corporation/g, "")
    .replace(/[^a-z0-9 ]/g, "")
    .trim();

const isBrandMatch = (input, brand) => {
  const inputNorm = normalizeBrand(input);
  const brandNorm = normalizeBrand(brand);
  if (!inputNorm) return false;
  return inputNorm === brandNorm || brandNorm.startsWith(inputNorm);
};

const normalizeModel = (str = "") =>
  str
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const findBestModelMatch = (typed, models) => {
  if (!typed || !models.length) return null;
  const t = normalizeModel(typed);
  const exact = models.find((m) => normalizeModel(m.name) === t);
  if (exact) return exact;
  const partial = models.find((m) => normalizeModel(m.name).includes(t));
  if (partial) return partial;
  const words = t.split(" ");
  return models.find((m) =>
    words.every((w) => normalizeModel(m.name).includes(w)),
  );
};

export default function AddClients() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark } = useTheme();
  const isEdit = Boolean(id && id !== "new");

  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [loading, setLoading] = useState(false);
  const [loadingClient, setLoadingClient] = useState(false);
  const [isProcessingRC, setIsProcessingRC] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [bikeImageLoading, setBikeImageLoading] = useState(false);

  const [bikeMakes, setBikeMakes] = useState([]);
  const [bikeModels, setBikeModels] = useState([]);
  const [selectedBikeMake, setSelectedBikeMake] = useState(null);
  const [showBrandList, setShowBrandList] = useState(false);
  const [brandSelected, setBrandSelected] = useState(false);

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const mainFileRef = useRef(null);
  const damageFileRef = useRef(null);

  const set = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  const setCode = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: toCode(e.target.value) }));

  /* ========== LOAD EXISTING CLIENT (EDIT MODE) ========== */
  useEffect(() => {
    const fill = (c) =>
      setForm({
        ...EMPTY_FORM,
        fullName: c.ownerName || c.fullName || "",
        phone: c.phone || "",
        email: c.email || "",
        address: c.address || "",
        receiverName: c.receiverName || "",
        vehicleMake: c.bikeBrand || c.vehicleMake || "",
        vehicleModel: c.bikeModel || c.vehicleModel || "",
        vehicleYear: c.bikeYear || c.vehicleYear || "",
        regNumber: toCode(c.regNumber || ""),
        vin: toCode(c.vin || ""),
        color: c.color || "",
        fuel: c.fuel || "",
        notes: c.notes || "",
        carImage: c.bikeImage || c.carImage || "",
        adImage: c.adImage || "",
        damageImages: Array.isArray(c.damageImages) ? c.damageImages : [],
      });

    if (location?.state?.clientData) {
      fill(location.state.clientData);
      return;
    }
    if (!isEdit) return;

    const fetchClient = async () => {
      try {
        setLoadingClient(true);
        const res = await api.get(`/api/bikes/${id}`);
        fill(res.data || {});
      } catch (err) {
        console.error("Fetch client error:", err);
        toast.error(
          err.response?.data?.message || err.message || "Failed to load client",
        );
        if (err.response?.status === 403 || err.response?.status === 404) {
          setTimeout(() => navigate("/bike-clients"), 2000);
        }
      } finally {
        setLoadingClient(false);
      }
    };
    fetchClient();
  }, [id, isEdit, location?.state, navigate]);

  /* ========== BIKE MAKES / MODELS ========== */
  useEffect(() => {
    api
      .get("/api/bikes-meta/local-makes")
      .then((res) => setBikeMakes(res.data.makes || []))
      .catch((err) => console.error("Bike makes load error", err));
  }, []);

  useEffect(() => {
    if (!form.vehicleMake) {
      setSelectedBikeMake(null);
      setBikeModels([]);
      setBrandSelected(false);
      return;
    }

    if (!brandSelected) {
      const found = bikeMakes.find(
        (b) => normalizeBrand(b.make) === normalizeBrand(form.vehicleMake),
      );
      setSelectedBikeMake(found || null);
    }

    const timer = setTimeout(async () => {
      try {
        const res = await api.get("/api/bikes-meta/local-models", {
          params: { make: form.vehicleMake },
        });
        setBikeModels(res.data.models || []);
      } catch (err) {
        console.error("Failed to load models", err);
        setBikeModels([]);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [form.vehicleMake, bikeMakes, brandSelected]);

  // Auto-fetch a bike picture when make + model are known
  useEffect(() => {
    if (!form.vehicleMake || !form.vehicleModel || !bikeModels.length) return;
    const timer = setTimeout(() => {
      const best = findBestModelMatch(form.vehicleModel, bikeModels);
      if (best) fetchBikeImage(form.vehicleMake, best.name, form.vehicleYear);
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.vehicleMake, form.vehicleModel, form.vehicleYear, bikeModels]);

  const fetchBikeImage = async (make, model, year) => {
    const nMake = make.trim();
    const nModel = model.trim();
    if (!nMake || !nModel) return;
    try {
      setBikeImageLoading(true);
      const res = await api.get("/api/bikes-meta/local-image", {
        params: {
          make: nMake.toUpperCase(),
          model: nModel,
          year: year || undefined,
        },
      });
      const img = res.data?.heroUrl || res.data?.thumbnailUrl;
      // keep a manually uploaded photo; only fill when empty or auto-filled before
      setForm((prev) =>
        prev.carImage && prev.carImage.startsWith("data:")
          ? prev
          : { ...prev, carImage: img || "" },
      );
    } catch (err) {
      console.warn("Bike image not found", err?.response?.data);
    } finally {
      setBikeImageLoading(false);
    }
  };

  /* ========== RC SCAN (OCR) ========== */
  const mapBikeOcrToForm = (p = {}) => ({
    fullName: p.ownerName || "",
    regNumber: toCode(p.regNo || ""),
    vehicleMake: p.maker || "",
    vehicleModel: p.vehicleModel || "",
    vehicleYear: p.regDate
      ? p.regDate.match(/\b(19|20)\d{2}\b/)?.[0] || ""
      : "",
    vin: toCode(p.chassisNo || ""),
    color: p.color || "",
    fuel: p.fuel || "",
    address: p.address || "",
  });

  const handleRCFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsProcessingRC(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const result = await BikeprocessImage(ev.target.result);
        const mapped = mapBikeOcrToForm(result?.parsed || {});
        // only overwrite fields the scan actually found
        const found = Object.fromEntries(
          Object.entries(mapped).filter(([, v]) => v),
        );
        setForm((prev) => ({ ...prev, ...found }));
        toast.success(
          Object.keys(found).length
            ? "RC scanned — details filled in"
            : "Couldn't read the RC clearly",
        );
      } catch (err) {
        console.error(err);
        toast.error("Failed to scan RC");
      } finally {
        setIsProcessingRC(false);
      }
    };
    reader.onerror = () => {
      toast.error("Could not read the file");
      setIsProcessingRC(false);
    };
    reader.readAsDataURL(file);
  };

  /* ========== IMAGES ========== */
  const toDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleFiles = async (files, type = "damage") => {
    try {
      if (!files || !files.length) return;
      if (type === "main") {
        const dataUrl = await toDataUrl(files[0]);
        setForm((prev) => ({ ...prev, carImage: dataUrl }));
        toast.success("Bike photo added");
      } else {
        const urls = await Promise.all(Array.from(files).map(toDataUrl));
        setForm((prev) => ({
          ...prev,
          damageImages: [...(prev.damageImages || []), ...urls],
        }));
        toast.success(
          `${urls.length} photo${urls.length > 1 ? "s" : ""} added`,
        );
      }
    } catch {
      toast.error("Upload failed");
    }
  };

  const removeDamageImage = (index) =>
    setForm((prev) => ({
      ...prev,
      damageImages: prev.damageImages.filter((_, i) => i !== index),
    }));

  /* ========== SUBMIT ========== */
  const handleSubmit = async (e) => {
    e.preventDefault();

    const missing = [
      !form.fullName.trim() && "name",
      !form.phone.trim() && "phone",
      !form.vehicleMake.trim() && "make",
      !form.vehicleModel.trim() && "model",
      !form.regNumber && "registration number",
    ].filter(Boolean);
    if (missing.length) {
      toast.error(`Please fill: ${missing.join(", ")}`);
      return;
    }

    const payload = {
      ...form,
      regNumber: toCode(form.regNumber),
      vin: toCode(form.vin),
    };

    setLoading(true);
    try {
      if (isEdit) {
        await api.put(`/api/bikes/${id}`, payload);
        toast.success("Client updated");
      } else {
        await api.post("/api/bikes", payload);
        toast.success("Client added");
      }
      navigate("/bike-clients");
    } catch (err) {
      console.error("Submit error:", err);
      toast.error(err.response?.data?.message || "Failed to save client");
    } finally {
      setLoading(false);
    }
  };

  /* ========== STYLES ========== */
  const t = tk(isDark);
  const inputCls = inputClass(isDark);
  const codeCls = inputClass(isDark, "font-mono uppercase tracking-wide");
  const tileCls = `rounded-xl border-2 p-2 text-center transition ${t.inner} ${
    isDark ? "hover:border-white/40" : "hover:border-[#001F3F]"
  }`;
  const dropCls = `border-2 border-dashed ${
    isDark ? "border-white/10 bg-white/5" : "border-[#CBD5E1] bg-[#F8FAFC]"
  }`;

  if (loadingClient) {
    return (
      <div className={PAGE}>
        <PageLoader isDark={isDark} text="Loading client…" />
      </div>
    );
  }

  const matchingBrands = bikeMakes
    .filter((b) => isBrandMatch(form.vehicleMake, b.make))
    .slice(0, 12);
  const modelMatches = bikeModels
    .filter((m) =>
      m.name.toLowerCase().includes(form.vehicleModel.toLowerCase()),
    )
    .slice(0, 10);
  const modelChosen = bikeModels.some(
    (m) => m.name.toLowerCase() === form.vehicleModel.toLowerCase(),
  );

  const bikeTitle = [form.vehicleMake, form.vehicleModel]
    .filter(Boolean)
    .join(" ");

  /* save/cancel – reused in the sidebar (desktop) and sticky bar (phone) */
  const actions = (
    <>
      <button
        type="button"
        onClick={() => navigate("/bike-clients")}
        className={`${btnBase} h-11 flex-1 border-2 px-4 ${t.btnGhost}`}
      >
        <FiX size={14} /> Cancel
      </button>
      <button
        type="submit"
        disabled={loading}
        className={`${btnBase} h-11 flex-[2] px-4 ${t.btnPrimary} shadow-xl`}
      >
        {loading ? (
          <FiLoader size={14} className="animate-spin" />
        ) : (
          <FiSave size={14} />
        )}
        {loading ? "Saving…" : isEdit ? "Update client" : "Save client"}
      </button>
    </>
  );

  return (
    <div className={PAGE}>
      <Toaster
        position="top-right"
        toastOptions={{ style: { fontSize: 14 } }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleRCFile}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleRCFile}
        className="hidden"
      />

      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-7xl space-y-4 pb-24 sm:space-y-5 lg:pb-8"
      >
        {/* ── header ── */}
        <div className="space-y-3">
          <BackLink to="/bike-clients" label="Clients" isDark={isDark} />
          <PageHeading
            isDark={isDark}
            badge={isEdit ? "Editing record" : "New record"}
            title={isEdit ? "Edit" : "New"}
            accent="client."
            subtitle="Customer, bike and check-in photos in one place. Fields marked * are required."
            right={
              <>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current.click()}
                  disabled={isProcessingRC}
                  className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
                >
                  {isProcessingRC ? (
                    <FiLoader size={14} className="animate-spin" />
                  ) : (
                    <FiCamera size={14} />
                  )}
                  {isProcessingRC ? "Scanning…" : "Scan RC"}
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current.click()}
                  disabled={isProcessingRC}
                  className={`${btnBase} h-10 border-2 px-4 ${t.btnGhost}`}
                  title="Upload RC photo"
                >
                  <FiUpload size={14} /> Upload RC
                </button>
              </>
            }
          />
        </div>

        {isProcessingRC && (
          <div
            className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 ${t.inner}`}
          >
            <FiLoader className={`animate-spin ${t.heading}`} size={16} />
            <p className={`text-[14px] font-semibold ${t.heading}`}>
              Reading RC… details will fill in automatically.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* ── left: sections ── */}
          <div className="min-w-0 space-y-4 sm:space-y-5">
            {/* 01 customer */}
            <SectionCard
              isDark={isDark}
              icon={FiUser}
              step="01"
              title="Customer details"
              subtitle="Who owns the bike"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field isDark={isDark} label="Full name" required>
                  <input
                    value={form.fullName}
                    onChange={set("fullName")}
                    className={inputCls}
                    placeholder="Customer name"
                    autoComplete="off"
                  />
                </Field>
                <Field isDark={isDark} label="Phone number" required>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={form.phone}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        phone: e.target.value
                          .replace(/[^\d+]/g, "")
                          .slice(0, 13),
                      }))
                    }
                    className={inputCls}
                    placeholder="9876543210"
                  />
                </Field>
                <Field isDark={isDark} label="Email">
                  <input
                    type="email"
                    value={form.email}
                    onChange={set("email")}
                    className={inputCls}
                    placeholder="name@example.com"
                  />
                </Field>
                <Field isDark={isDark} label="Received by">
                  <input
                    value={form.receiverName}
                    onChange={set("receiverName")}
                    className={inputCls}
                    placeholder="Staff name"
                  />
                </Field>
                <Field isDark={isDark} label="Address" className="sm:col-span-2">
                  <input
                    value={form.address}
                    onChange={set("address")}
                    className={inputCls}
                    placeholder="House, street, area, city"
                  />
                </Field>
              </div>
            </SectionCard>

            {/* 02 bike */}
            <SectionCard
              isDark={isDark}
              icon={Bike}
              step="02"
              title="Bike details"
              subtitle="Make, model and registration"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Make */}
                <Field
                  isDark={isDark}
                  label="Make / brand"
                  required
                  className="sm:col-span-2"
                >
                  <div className="flex items-center gap-2">
                    {selectedBikeMake?.logoUrl && (
                      <img
                        src={selectedBikeMake.logoUrl}
                        alt=""
                        className={`h-11 w-11 shrink-0 rounded-xl border-2 bg-white object-contain p-1 ${t.line}`}
                      />
                    )}
                    <input
                      value={form.vehicleMake}
                      onChange={(e) => {
                        setForm((prev) => ({
                          ...prev,
                          vehicleMake: e.target.value,
                        }));
                        setShowBrandList(true);
                        setBrandSelected(false);
                        setBikeModels([]);
                        setSelectedBikeMake(null);
                      }}
                      onFocus={() => !brandSelected && setShowBrandList(true)}
                      className={inputCls}
                      placeholder="Start typing, e.g. Honda"
                      autoComplete="off"
                    />
                    {brandSelected && (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-green-500/10 text-green-500">
                        <FiCheck size={16} />
                      </span>
                    )}
                  </div>
                </Field>

                {showBrandList &&
                  !brandSelected &&
                  form.vehicleMake &&
                  matchingBrands.length > 0 && (
                    <div className="sm:col-span-2">
                      <p className={`mb-1.5 text-[12px] font-semibold ${t.muted}`}>
                        Pick the brand
                      </p>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                        {matchingBrands.map((brand) => (
                          <button
                            key={brand.slug}
                            type="button"
                            onClick={() => {
                              setForm((prev) => ({
                                ...prev,
                                vehicleMake: brand.make,
                              }));
                              setSelectedBikeMake(brand);
                              setBrandSelected(true);
                              setShowBrandList(false);
                            }}
                            className={tileCls}
                          >
                            <img
                              src={brand.logoUrl}
                              alt=""
                              className="mx-auto mb-1 h-8 object-contain"
                            />
                            <p
                              className={`truncate text-[12px] font-bold ${t.heading}`}
                            >
                              {brand.make}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Model */}
                <Field
                  isDark={isDark}
                  label="Model"
                  required
                  className="sm:col-span-2"
                >
                  <input
                    value={form.vehicleModel}
                    onChange={set("vehicleModel")}
                    className={inputCls}
                    placeholder={
                      bikeModels.length
                        ? "Pick below or type the model"
                        : "e.g. Activa 6G"
                    }
                    autoComplete="off"
                  />
                </Field>

                {brandSelected &&
                  bikeModels.length > 0 &&
                  !modelChosen &&
                  modelMatches.length > 0 && (
                    <div className="sm:col-span-2">
                      <p className={`mb-1.5 text-[12px] font-semibold ${t.muted}`}>
                        Pick the model
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {modelMatches.map((model) => (
                          <button
                            key={model.slug}
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                vehicleModel: model.name,
                              }))
                            }
                            className={tileCls}
                          >
                            {model.thumbnailUrl && (
                              <img
                                src={model.thumbnailUrl}
                                alt=""
                                className="mx-auto mb-1 h-10 object-contain"
                              />
                            )}
                            <p
                              className={`truncate text-[12px] font-bold ${t.heading}`}
                            >
                              {model.name}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                <Field
                  isDark={isDark}
                  label="Registration number"
                  required
                  hint="Capital letters and numbers only, e.g. KA01AB1234"
                >
                  <input
                    value={form.regNumber}
                    onChange={setCode("regNumber")}
                    className={codeCls}
                    placeholder="KA01AB1234"
                    maxLength={15}
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </Field>
                <Field
                  isDark={isDark}
                  label="Chassis / VIN number"
                  hint="Converted to capitals automatically"
                >
                  <input
                    value={form.vin}
                    onChange={setCode("vin")}
                    className={codeCls}
                    placeholder="ME4JF502XKT123456"
                    maxLength={25}
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </Field>

                <Field isDark={isDark} label="Year">
                  <input
                    type="number"
                    min="1950"
                    max={new Date().getFullYear() + 1}
                    value={form.vehicleYear}
                    onChange={set("vehicleYear")}
                    className={inputCls}
                    placeholder="2022"
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field isDark={isDark} label="Colour">
                    <input
                      value={form.color}
                      onChange={set("color")}
                      className={inputCls}
                      placeholder="Black"
                    />
                  </Field>
                  <Field isDark={isDark} label="Fuel">
                    <select
                      value={form.fuel}
                      onChange={set("fuel")}
                      className={`${inputCls} cursor-pointer`}
                    >
                      <option value="">Select</option>
                      <option value="Petrol">Petrol</option>
                      <option value="Electric">Electric</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="CNG">CNG</option>
                    </select>
                  </Field>
                </div>
              </div>
            </SectionCard>

            {/* 03 photos */}
            <SectionCard
              isDark={isDark}
              icon={FiImage}
              step="03"
              title="Photos"
              subtitle="Bike photo and any damage / inspection pictures"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-[260px_1fr]">
                {/* Main photo */}
                <div>
                  <FieldLabel isDark={isDark} label="Bike photo" />
                  <div
                    className={`relative flex h-44 items-center justify-center overflow-hidden rounded-xl ${dropCls}`}
                  >
                    {bikeImageLoading ? (
                      <div
                        className={`flex flex-col items-center gap-1 text-[12px] font-semibold ${t.muted}`}
                      >
                        <FiLoader size={16} className="animate-spin" />
                        Finding photo…
                      </div>
                    ) : form.carImage ? (
                      <>
                        <img
                          src={form.carImage}
                          alt="Bike"
                          className="h-full w-full object-contain"
                        />
                        <div className="absolute bottom-2 right-2 flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => mainFileRef.current.click()}
                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#000814]/70 px-2 text-[12px] font-bold text-white backdrop-blur hover:bg-[#000814]"
                          >
                            <FiUpload size={12} /> Replace
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({ ...prev, carImage: "" }))
                            }
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-red-600 text-white shadow-lg hover:bg-red-700"
                            title="Remove"
                          >
                            <FiTrash2 size={12} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => mainFileRef.current.click()}
                        className={`flex flex-col items-center gap-1 px-3 text-center text-[12px] font-semibold ${t.muted} ${isDark ? "hover:text-white" : "hover:text-[#001F3F]"}`}
                      >
                        <span
                          className={`mb-1 flex h-10 w-10 items-center justify-center rounded-xl ${t.chipNavy}`}
                        >
                          <FiUpload size={16} />
                        </span>
                        Upload bike photo
                        <span className="font-medium opacity-75">
                          Added automatically when the model is found
                        </span>
                      </button>
                    )}
                  </div>
                  <input
                    ref={mainFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFiles(e.target.files, "main")}
                  />
                </div>

                {/* Damage photos */}
                <div>
                  <FieldLabel
                    isDark={isDark}
                    label="Damage / inspection photos"
                  />
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      handleFiles(e.dataTransfer.files, "damage");
                    }}
                    onClick={() => damageFileRef.current.click()}
                    className={`flex h-20 cursor-pointer items-center justify-center gap-2 rounded-xl text-[12px] font-semibold transition ${
                      dragOver
                        ? `border-2 border-dashed ${isDark ? "border-white bg-white/10 text-white" : "border-[#001F3F] bg-[#001F3F]/5 text-[#001F3F]"}`
                        : `${dropCls} ${t.muted} ${isDark ? "hover:text-white" : "hover:text-[#001F3F]"}`
                    }`}
                  >
                    <FiImage size={16} /> Drop photos here or click to choose
                  </div>
                  <input
                    ref={damageFileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      handleFiles(e.target.files, "damage");
                      e.target.value = "";
                    }}
                    className="hidden"
                  />

                  {form.damageImages?.length > 0 && (
                    <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
                      {form.damageImages.map((img, idx) => (
                        <div
                          key={idx}
                          className={`group relative aspect-square overflow-hidden rounded-xl border-2 ${t.inner}`}
                        >
                          <img
                            src={img}
                            alt={`damage-${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute bottom-1 left-1 rounded bg-[#000814]/70 px-1 text-[12px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeDamageImage(idx)}
                            className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-lg bg-red-600 text-white shadow-lg sm:opacity-0 sm:group-hover:opacity-100"
                            title="Remove"
                          >
                            <FiX size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </SectionCard>

            {/* 04 notes */}
            <SectionCard
              isDark={isDark}
              icon={FiFileText}
              step="04"
              title="Notes"
              subtitle="Anything worth remembering"
            >
              <textarea
                value={form.notes}
                onChange={set("notes")}
                rows={3}
                placeholder="Anything worth remembering about this customer or bike"
                className={textAreaClass(isDark)}
              />
            </SectionCard>
          </div>

          {/* ── right: summary (desktop) ── */}
          <aside className="hidden lg:block">
            <div className="sticky top-20 space-y-4">
              <div className={`overflow-hidden rounded-2xl border-2 ${t.card}`}>
                <BikeImage
                  src={form.carImage}
                  className="h-44 w-full !object-contain"
                  label={bikeTitle || "Bike preview"}
                />
                <div className="space-y-3 p-4">
                  <div>
                    <p className="text-[12px] font-bold uppercase tracking-[0.2em] text-slate-400">
                      Summary
                    </p>
                    <p
                      className={`truncate text-[16px] font-black uppercase tracking-tight ${t.heading}`}
                    >
                      {form.fullName || "New customer"}
                    </p>
                    <p className={`truncate text-[14px] ${t.muted}`}>
                      {bikeTitle || "Bike not selected"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Plate value={form.regNumber} />
                    {[form.vehicleYear, form.fuel, form.color]
                      .filter(Boolean)
                      .map((v) => (
                        <span
                          key={v}
                          className={`rounded-md border px-2 py-0.5 text-[12px] font-bold ${t.inner} ${t.heading}`}
                        >
                          {v}
                        </span>
                      ))}
                  </div>
                  <div className="flex gap-2">{actions}</div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* sticky save bar – phone/tablet (sits above the bottom nav) */}
        <div className={stickyBarClass(isDark)} style={stickyBarStyle}>
          <div className="mx-auto flex max-w-xl gap-2">{actions}</div>
        </div>
      </form>
    </div>
  );
}

/* ---------- layout helper (outside the component so inputs keep focus) ---------- */
function Field({ isDark, label, required, hint, className = "", children }) {
  const t = tk(isDark);
  return (
    <div className={`min-w-0 ${className}`}>
      <FieldLabel isDark={isDark} label={label} required={required} />
      {children}
      {hint && <p className={`mt-1 text-[12px] ${t.muted}`}>{hint}</p>}
    </div>
  );
}