import React, { useEffect, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTheme } from "../../contexts/ThemeContext";
import {
  FiCalendar,
  FiFileText,
  FiLoader,
  FiSave,
  FiTool,
  FiUser,
  FiAlertCircle,
  FiX,
  FiPlus,
  FiTrash2,
  FiUpload,
  FiFile,
  FiSend,
  FiPackage,
  FiUserCheck,
  FiLayers,
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import { Toaster, toast } from "react-hot-toast";
import api from "../../utils/axiosInstance";
// Same type-ahead used in the car service form
import PartAutocomplete from "../../pages/services/PartAutocomplete";
import {
  PAGE,
  PageHeading,
  SectionCard,
  OpenSectionCard,
  FieldLabel,
  BackLink,
  Plate,
  tk,
  btnBase,
  inputClass,
  smallInputClass,
  textAreaClass,
  menuClass,
  optionClass,
  fmtMoney,
  stickyBarClass,
  stickyBarStyle,
} from "../bikeUi";

/* ---------- name matching for duplicate checks ---------- */
const typeKey = (v) =>
  String(v || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

const findExactType = (list, name) =>
  typeKey(name)
    ? list.find((i) => typeKey(i.name) === typeKey(name))
    : undefined;

const findSimilarTypes = (list, name) => {
  const k = typeKey(name);
  if (k.length < 2) return [];
  return list
    .filter((i) => {
      const n = typeKey(i.name);
      return n !== k && (n.includes(k) || k.includes(n));
    })
    .slice(0, 4);
};

export default function AddService() {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);

  const [clients, setClients] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subServices, setSubServices] = useState([]);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [existingImages, setExistingImages] = useState([]);

  const [loading, setLoading] = useState(false);
  const [categoryLoading, setCategoryLoading] = useState(false);

  const [form, setForm] = useState({
    client: "",
    inDate: "",
    outDate: "",
    expectedDelivery: "",
    status: "Pending",
    priority: "Normal",
    assignedMechanic: "",
    category: "",
    categoryText: "",
    subService: "",
    subServiceText: "",
    notes: "",
    discountType: "Fixed Amount",
    discountValue: "",
    advancePaid: "",
    invoiceStatus: "draft",
  });

  const [items, setItems] = useState([
    {
      id: Date.now(),
      type: "Part",
      name: "",
      quantity: 1,
      unitPrice: 0,
      cgst: 0,
      sgst: 0,
      itemCode: null, // linked inventory item (frontend only)
      inventoryId: null,
    },
  ]);

  /* 📦 Inventory list for the part search */
  const [inventory, setInventory] = useState([]);

  const [categoryQuery, setCategoryQuery] = useState("");
  const [subServiceQuery, setSubServiceQuery] = useState("");
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showSubServiceDropdown, setShowSubServiceDropdown] = useState(false);

  // "+ Add New" category / sub-service panel
  const [addPanel, setAddPanel] = useState(null); // "category" | "subService" | null
  const [newTypeName, setNewTypeName] = useState("");
  const [savingType, setSavingType] = useState(false);
  // old services may have free-text category/sub-service; keep them editable
  const legacyTypesRef = useRef({ category: "", subService: "" });

  const categoryInputRef = useRef(null);
  const subServiceInputRef = useRef(null);
  const categoryDropdownRef = useRef(null);
  const subServiceDropdownRef = useRef(null);
  const fileInputRef = useRef(null);

  /* 👷 Staff list for the Assigned Mechanic dropdown */
  const [staffList, setStaffList] = useState([]);
  const [showMechanicDropdown, setShowMechanicDropdown] = useState(false);
  const mechanicBoxRef = useRef(null);

  useEffect(() => {
    const fetchStaff = async () => {
      try {
        const res = await api.get("/api/bike-staff/mechanics");
        setStaffList(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Fetch staff error:", err);
        setStaffList([]);
      }
    };
    fetchStaff();
  }, []);

  const mechanicQuery = typeKey(form.assignedMechanic);
  const filteredStaff = staffList
    .filter(
      (s) =>
        !mechanicQuery ||
        typeKey(s.name).includes(mechanicQuery) ||
        typeKey(s.role).includes(mechanicQuery) ||
        String(s.phone || "").includes(mechanicQuery),
    )
    .slice(0, 8);

  /* =====================================================
     CALCULATIONS
  ===================================================== */
  const calculateItemTotal = (item) => {
    const subtotal = Number(item.quantity) * Number(item.unitPrice);
    const cgstAmount = (subtotal * Number(item.cgst)) / 100;
    const sgstAmount = (subtotal * Number(item.sgst)) / 100;
    return subtotal + cgstAmount + sgstAmount;
  };

  const partsSubtotal = items
    .filter((item) => item.type === "Part")
    .reduce(
      (sum, item) => sum + Number(item.quantity) * Number(item.unitPrice),
      0,
    );

  const laborSubtotal = items
    .filter((item) => item.type === "Labor")
    .reduce(
      (sum, item) => sum + Number(item.quantity) * Number(item.unitPrice),
      0,
    );

  const cgstTotal = items.reduce(
    (sum, item) =>
      sum +
      (Number(item.quantity) * Number(item.unitPrice) * Number(item.cgst)) /
        100,
    0,
  );

  const sgstTotal = items.reduce(
    (sum, item) =>
      sum +
      (Number(item.quantity) * Number(item.unitPrice) * Number(item.sgst)) /
        100,
    0,
  );

  const subtotalBeforeDiscount =
    partsSubtotal + laborSubtotal + cgstTotal + sgstTotal;

  const discountAmount =
    form.discountType === "Fixed Amount"
      ? Number(form.discountValue || 0)
      : (subtotalBeforeDiscount * Number(form.discountValue || 0)) / 100;

  const grandTotal = subtotalBeforeDiscount - discountAmount;
  const balanceDue = grandTotal - Number(form.advancePaid || 0);

  /* =====================================================
     ITEM MANAGEMENT - ✅ FIXED
  ===================================================== */
  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: Date.now(),
        type: "Part",
        name: "",
        quantity: 1,
        unitPrice: 0,
        cgst: 0,
        sgst: 0,
        itemCode: null,
        inventoryId: null,
      },
    ]);
  };

  const removeItem = (id) => {
    setItems((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== id) : prev,
    );
  };

  // Merge several fields into one row (used by the part search)
  const patchItem = (id, patch) =>
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );

  // ✅ Automatically handle name field based on type
  const updateItem = (id, field, value) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;

        // If changing type, automatically handle name field
        if (field === "type") {
          return {
            ...item,
            type: value,
            name: value === "Labor" ? "Labor" : "", // Auto-set "Labor" or clear for Part
            itemCode: null,
            inventoryId: null,
          };
        }

        // For other fields
        return {
          ...item,
          [field]: field === "name" ? value : Number(value) || 0,
        };
      }),
    );
  };

  /* =====================================================
     FETCH INVENTORY (for part search)
  ===================================================== */
  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const res = await api.get("/api/car-inventory");
        setInventory(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Fetch inventory error:", err);
        setInventory([]);
      }
    };
    fetchInventory();
  }, []);

  /* =====================================================
     FILE HANDLING
  ===================================================== */
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setMediaFiles([...mediaFiles, ...files]);
  };

  const removeFile = (index) => {
    setMediaFiles(mediaFiles.filter((_, i) => i !== index));
  };

  /* =====================================================
     FETCH CLIENTS
  ===================================================== */
  useEffect(() => {
    const fetchClients = async () => {
      try {
        const res = await api.get("/api/bikes");
        setClients(Array.isArray(res.data) ? res.data : res.data.data || []);
      } catch (err) {
        console.error("Fetch clients error:", err);
        toast.error("Failed to load clients");
      }
    };

    fetchClients();
  }, []);

  /* =====================================================
     EDIT MODE LOAD
  ===================================================== */
  useEffect(() => {
    if (!isEditMode) return;

    const fetchService = async () => {
      try {
        const res = await api.get(`/api/bike-services/${id}`);
        const data = res.data;

        setForm({
          client: data.clientId,
          inDate: data.inDate?.split("T")[0] || "",
          outDate: data.outDate?.split("T")[0] || "",
          expectedDelivery: data.expectedDelivery?.split("T")[0] || "",
          status: data.status || "Pending",
          priority: data.priority || "Normal",
          assignedMechanic: data.assignedMechanic || "",
          category: data.categoryId || "",
          categoryText: data.category?.name || data.categoryText || "",

          subService: data.subServiceId || "",
          subServiceText: data.subService?.name || data.subServiceText || "",
          notes: data.notes || "",
          discountType: data.discountType || "Fixed Amount",
          discountValue: data.discount || "",
          advancePaid: data.advancePaid || "",
          invoiceStatus: data.invoiceStatus || "draft",
        });

        setCategoryQuery(data.category?.name || data.categoryText || "");
        setSubServiceQuery(data.subService?.name || data.subServiceText || "");
        legacyTypesRef.current = {
          category: data.category?.name || data.categoryText || "",
          subService: data.subService?.name || data.subServiceText || "",
        };

        if (data.serviceItems && data.serviceItems.length > 0) {
          setItems(
            data.serviceItems.map((item) => ({
              id: item.id,
              type: item.type,
              name: item.name,
              quantity: Number(item.quantity),
              unitPrice: Number(item.unitPrice),
              cgst: Number(item.cgst),
              sgst: Number(item.sgst),
              itemCode: null,
              inventoryId: null,
            })),
          );
        }

        setExistingImages(data.serviceMedia || []);
      } catch (err) {
        console.error("Fetch service error:", err);
        toast.error(err.response?.data?.message || "Failed to load service");
        if (err.response?.status === 403 || err.response?.status === 404) {
          setTimeout(() => navigate("/bike-services"), 2000);
        }
      }
    };

    fetchService();
  }, [id, isEditMode, navigate]);

  /* =====================================================
     FETCH CATEGORIES BY BIKE
  ===================================================== */
  useEffect(() => {
    if (!form.client) return;

    const fetchCategories = async () => {
      try {
        setCategoryLoading(true);
        const res = await api.get(
          `/api/bike-services/types/by-bike/${form.client}`,
        );
        setCategories(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Fetch categories error:", err);
        toast.error("Failed to load categories");
      } finally {
        setCategoryLoading(false);
      }
    };

    fetchCategories();
  }, [form.client]);

  /* =====================================================
     FETCH SUB SERVICES
  ===================================================== */
  useEffect(() => {
    const selected = categories.find((c) => c.id === Number(form.category));
    setSubServices(selected?.subServices || []);
  }, [form.category, categories]);

  /* =====================================================
     FILTER CATEGORIES & SUBSERVICES
  ===================================================== */
  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(categoryQuery.toLowerCase()),
  );

  const filteredSubServices = subServices.filter((sub) =>
    sub.name.toLowerCase().includes(subServiceQuery.toLowerCase()),
  );

  /* =====================================================
     CATEGORY SELECTION
  ===================================================== */
  const handleCategorySelect = (category) => {
    setForm({
      ...form,
      category: category.id,
      categoryText: category.name,
      subService: "",
      subServiceText: "",
    });
    setCategoryQuery(category.name);
    setShowCategoryDropdown(false);
    setSubServiceQuery("");
  };

  const handleCategoryChange = (e) => {
    const value = e.target.value;
    setCategoryQuery(value);
    // typed name exactly matches an existing one -> use that one
    const match = findExactType(categories, value);
    setForm({
      ...form,
      category: match ? match.id : "",
      categoryText: match ? match.name : value,
      subService: "",
      subServiceText: "",
    });
    setShowCategoryDropdown(true);
    setSubServiceQuery("");
  };

  /* =====================================================
     SUB SERVICE SELECTION
  ===================================================== */
  const handleSubServiceSelect = (subService) => {
    setForm({
      ...form,
      subService: subService.id,
      subServiceText: subService.name,
    });
    setSubServiceQuery(subService.name);
    setShowSubServiceDropdown(false);
  };

  const handleSubServiceChange = (e) => {
    const value = e.target.value;
    setSubServiceQuery(value);
    const match = findExactType(subServices, value);
    setForm({
      ...form,
      subService: match ? match.id : "",
      subServiceText: match ? match.name : value,
    });
    setShowSubServiceDropdown(true);
  };

  /* =====================================================
     ADD NEW CATEGORY / SUB-SERVICE
     - blocks duplicates (case / spacing ignored)
     - if it already exists, selects the existing one instead
  ===================================================== */
  const openAddPanel = (kind) => {
    const query = kind === "category" ? categoryQuery : subServiceQuery;
    const list = kind === "category" ? categories : subServices;
    setNewTypeName(findExactType(list, query) ? "" : query.trim());
    setAddPanel(kind);
    setShowCategoryDropdown(false);
    setShowSubServiceDropdown(false);
  };

  const closeAddPanel = () => {
    setAddPanel(null);
    setNewTypeName("");
  };

  const selectExistingType = (kind, item) => {
    if (kind === "category") {
      const cat = { ...item, subServices: item.subServices || [] };
      setCategories((prev) =>
        prev.some((c) => c.id === cat.id) ? prev : [...prev, cat],
      );
      handleCategorySelect(cat);
    } else {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === Number(form.category) &&
          !(c.subServices || []).some((x) => x.id === item.id)
            ? { ...c, subServices: [...(c.subServices || []), item] }
            : c,
        ),
      );
      handleSubServiceSelect(item);
    }
  };

  const saveNewType = async (kind, rawName) => {
    const name = String(rawName || "")
      .trim()
      .replace(/\s+/g, " ");
    const label = kind === "category" ? "Category" : "Sub-service";

    if (name.length < 2) {
      toast.error(`${label} name must be at least 2 characters`);
      return;
    }

    // already in the list -> select it, don't add again
    const list = kind === "category" ? categories : subServices;
    const dup = findExactType(list, name);
    if (dup) {
      selectExistingType(kind, dup);
      toast(`"${dup.name}" already exists – selected it for you`, {
        icon: "ℹ️",
      });
      closeAddPanel();
      return;
    }

    if (kind === "subService" && !form.category) {
      toast.error("Select or add the category first");
      return;
    }

    try {
      setSavingType(true);

      if (kind === "category") {
        const res = await api.post("/api/bike-services/types/categories", {
          name,
          bikeId: form.client || undefined,
        });
        const cat = {
          ...res.data.category,
          subServices: res.data.category.subServices || [],
        };
        setCategories((prev) => [...prev, cat]);
        handleCategorySelect(cat);
        toast.success(`Category "${cat.name}" added`);
      } else {
        const res = await api.post(
          `/api/bike-services/types/categories/${form.category}/sub-services`,
          { name },
        );
        const sub = res.data.subService;
        setCategories((prev) =>
          prev.map((c) =>
            c.id === Number(form.category)
              ? { ...c, subServices: [...(c.subServices || []), sub] }
              : c,
          ),
        );
        handleSubServiceSelect(sub);
        toast.success(`Sub-service "${sub.name}" added`);
      }

      closeAddPanel();
    } catch (err) {
      const existing = err.response?.data?.existing;
      if (err.response?.status === 409 && existing) {
        // server found a duplicate (e.g. added from another tab) -> use it
        selectExistingType(kind, existing);
        toast(err.response.data.message, { icon: "ℹ️" });
        closeAddPanel();
        return;
      }
      toast.error(
        err.response?.data?.message || `Failed to add ${label.toLowerCase()}`,
      );
    } finally {
      setSavingType(false);
    }
  };

  const renderAddPanel = (kind) => {
    const list = kind === "category" ? categories : subServices;
    const label = kind === "category" ? "category" : "sub-service";
    const exact = findExactType(list, newTypeName);
    const similar = findSimilarTypes(list, newTypeName);
    const tooShort = newTypeName.trim().length < 2;
    const t = tk(isDark);

    return (
      <div
        className={`mt-2 rounded-xl border-2 border-dashed p-3 ${
          isDark
            ? "border-green-500/40 bg-green-500/5"
            : "border-green-500/40 bg-green-50/60"
        }`}
      >
        <p
          className={`mb-2 text-[12px] font-bold uppercase tracking-wider ${t.heading}`}
        >
          Add new {label}
          {kind === "subService" && categoryQuery
            ? ` in "${categoryQuery}"`
            : ""}
        </p>

        <div className="flex gap-2">
          <input
            autoFocus
            type="text"
            value={newTypeName}
            maxLength={60}
            onChange={(e) => setNewTypeName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (!tooShort && !exact && !savingType)
                  saveNewType(kind, newTypeName);
              }
              if (e.key === "Escape") closeAddPanel();
            }}
            placeholder={`New ${label} name`}
            className={smallInputClass(
              isDark,
              exact ? "!border-red-500" : "",
            )}
          />
          <button
            type="button"
            disabled={savingType || tooShort || !!exact}
            onClick={() => saveNewType(kind, newTypeName)}
            className={`${btnBase} h-10 shrink-0 bg-green-600 px-4 text-white hover:bg-green-700`}
          >
            {savingType ? (
              <FiLoader size={14} className="animate-spin" />
            ) : (
              <FiPlus size={14} />
            )}
            Add
          </button>
          <button
            type="button"
            onClick={closeAddPanel}
            title="Cancel"
            aria-label="Cancel"
            className={`${btnBase} h-10 w-10 shrink-0 border-2 ${t.btnGhost}`}
          >
            <FiX size={14} />
          </button>
        </div>

        {exact && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] font-semibold text-red-500">
            <FiAlertCircle size={14} />
            <span>"{exact.name}" already exists.</span>
            <button
              type="button"
              onClick={() => {
                selectExistingType(kind, exact);
                closeAddPanel();
              }}
              className="font-black uppercase tracking-wider text-green-600 hover:underline"
            >
              Use existing
            </button>
          </div>
        )}

        {!exact && similar.length > 0 && (
          <div
            className={`mt-2 flex flex-wrap items-center gap-2 text-[12px] font-semibold ${t.muted}`}
          >
            <span>Similar existing:</span>
            {similar.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  selectExistingType(kind, item);
                  closeAddPanel();
                }}
                className={`rounded-full border-2 px-2 py-0.5 font-bold ${t.btnGhost}`}
              >
                {item.name}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  /* =====================================================
     CLICK OUTSIDE TO CLOSE DROPDOWNS
  ===================================================== */
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        categoryDropdownRef.current &&
        !categoryDropdownRef.current.contains(event.target) &&
        !categoryInputRef.current.contains(event.target)
      ) {
        setShowCategoryDropdown(false);
      }
      if (
        subServiceDropdownRef.current &&
        !subServiceDropdownRef.current.contains(event.target) &&
        !subServiceInputRef.current.contains(event.target)
      ) {
        setShowSubServiceDropdown(false);
      }
      if (
        mechanicBoxRef.current &&
        !mechanicBoxRef.current.contains(event.target)
      ) {
        setShowMechanicDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* =====================================================
     HANDLE FORM SUBMISSION
  ===================================================== */
  const handleSubmit = async (action = "create") => {
    // ✅ Basic validation
    if (!form.client || !form.inDate) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (!form.category && !form.categoryText) {
      toast.error("Please select a service category");
      return;
    }

    if (!form.subService && !form.subServiceText) {
      toast.error("Please select a sub-service");
      return;
    }

    // typed names must exist in the list (or be the old value of this service)
    const isLegacy = (field, value) =>
      isEditMode && typeKey(value) === typeKey(legacyTypesRef.current[field]);

    if (
      !form.category &&
      !findExactType(categories, form.categoryText) &&
      !isLegacy("category", form.categoryText)
    ) {
      toast.error(
        `"${form.categoryText}" is not in the list. Click "+ Add New" to add it.`,
      );
      return;
    }

    if (
      !form.subService &&
      !findExactType(subServices, form.subServiceText) &&
      !isLegacy("subService", form.subServiceText)
    ) {
      toast.error(
        `"${form.subServiceText}" is not in the list. Click "+ Add New" to add it.`,
      );
      return;
    }

    setLoading(true);

    try {
      // ✅ USE FormData (IMPORTANT)
      const formData = new FormData();

      // ─────────────────────────────────
      // BASIC FIELDS
      // ─────────────────────────────────
      formData.append("clientId", Number(form.client));
      formData.append("categoryId", Number(form.category));
      formData.append("subServiceId", Number(form.subService));
      formData.append("inDate", form.inDate);
      formData.append("outDate", form.outDate || "");
      formData.append("expectedDelivery", form.expectedDelivery || "");
      formData.append("status", form.status);
      formData.append("priority", form.priority);
      formData.append("assignedMechanic", form.assignedMechanic || "");
      formData.append("notes", form.notes || "");
      formData.append("discountType", form.discountType);
      formData.append("discountValue", form.discountValue || 0);
      formData.append("advancePaid", form.advancePaid || 0);
      formData.append(
        "invoiceStatus",
        action === "draft" ? "draft" : form.invoiceStatus,
      );
      formData.append("categoryText", form.categoryText || "");
      formData.append("subServiceText", form.subServiceText || "");

      // ─────────────────────────────────
      // SERVICE ITEMS (ARRAY → STRING)
      // ─────────────────────────────────
      // Strip frontend-only inventory fields before saving
      const cleanItems = items.map(
        ({ itemCode, inventoryId, ...rest }) => rest,
      );
      formData.append("parsedServiceItems", JSON.stringify(cleanItems));

      // ─────────────────────────────────
      // MEDIA FILES (DIRECT UPLOAD)
      // ─────────────────────────────────
      if (mediaFiles.length > 0) {
        mediaFiles.forEach((file) => {
          formData.append("files", file); // multer -> file.buffer
        });
      }

      // ─────────────────────────────────
      // CREATE / UPDATE
      // ─────────────────────────────────
      if (isEditMode) {
        await api.put(`/api/bike-services/${id}`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
        toast.success("Service updated successfully!");
      } else {
        const res = await api.post("/api/bike-services", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
        toast.success("Service created successfully!");
      }

      // ─────────────────────────────────
      // OPTIONAL ACTIONS
      // ─────────────────────────────────
      if (isEditMode && action === "generate") {
        await api.post(`/api/bike-services/${id}/generate-invoice`);
        toast.success("Invoice generated!");
      }

      if (isEditMode && action === "send") {
        await api.post(`/api/bike-services/${id}/send-invoice`);
        toast.success("Invoice sent!");
      }

      setTimeout(() => navigate("/bike-services"), 1500);
    } catch (err) {
      console.error("Submit error:", err);
      toast.error(err.response?.data?.message || "Failed to save service");
    } finally {
      setLoading(false);
    }
  };

  const handleSend = () => {
    alert("✅ Client confirmation sent successfully!");
  };

  /* ---------------- UI ---------------- */
  const t = tk(isDark);
  const inputCls = inputClass(isDark, "disabled:cursor-not-allowed disabled:opacity-60");
  const smallInput = smallInputClass(isDark);
  const selectedClient = clients.find(
    (c) => String(c.id) === String(form.client),
  );
  const seg = (on) =>
    `h-8 flex-1 rounded-lg text-[12px] font-black uppercase tracking-wider transition ${
      on
        ? t.chipNavy
        : isDark
          ? "text-slate-400 hover:text-white"
          : "text-slate-500 hover:text-[#001F3F]"
    }`;

  const addNewBtn = (onClick, disabled, title) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="inline-flex items-center gap-1 text-[12px] font-black uppercase tracking-wider text-green-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline"
    >
      <FiPlus size={12} /> Add new
    </button>
  );

  const saveButton = (extra = "") => (
    <button
      type="button"
      disabled={loading}
      onClick={() => handleSubmit("create")}
      className={`${btnBase} h-11 px-6 ${t.btnPrimary} shadow-xl ${extra}`}
    >
      {loading ? (
        <FiLoader size={14} className="animate-spin" />
      ) : (
        <FiSave size={14} />
      )}
      {loading ? "Saving…" : isEditMode ? "Update service" : "Create service"}
    </button>
  );

  return (
    <div className={PAGE}>
      <Toaster
        position="top-right"
        toastOptions={{ style: { fontSize: 14 } }}
      />

      <div className="mx-auto w-full max-w-7xl space-y-4 pb-28 sm:space-y-5 lg:pb-8">
        {/* header */}
        <div className="space-y-3">
          <BackLink to="/bike-services" label="Services" isDark={isDark} />
          <PageHeading
            isDark={isDark}
            badge={isEditMode ? `Editing #${id}` : "New job card"}
            title={isEditMode ? "Edit" : "New"}
            accent="service."
            subtitle={
              selectedClient
                ? `Job card for ${selectedClient.ownerName}`
                : "Pick a client, add the work and parts, then save."
            }
          />
        </div>

        {/* 01 client & job */}
        <SectionCard
          isDark={isDark}
          icon={FiUser}
          step="01"
          title="Client & job"
          subtitle="Who is this job for"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <FieldLabel
                isDark={isDark}
                icon={<FiUser size={12} />}
                label="Client"
                required
              />
              <div className="relative">
                <select
                  value={form.client}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      client: e.target.value,
                      category: "",
                      subService: "",
                    })
                  }
                  className={`${inputCls} cursor-pointer`}
                >
                  <option value="">Select client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.ownerName} - {client.bikeBrand} {client.bikeModel}
                    </option>
                  ))}
                </select>
              </div>
              {selectedClient && (
                <div
                  className={`mt-2 flex flex-wrap items-center gap-3 rounded-xl border-2 p-3 ${t.inner}`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[14px] font-black ${t.chipNavy}`}
                  >
                    {selectedClient.ownerName?.charAt(0)?.toUpperCase() || "C"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[14px] font-black ${t.heading}`}>
                      {selectedClient.ownerName}
                    </p>
                    <p className={`truncate text-[12px] ${t.muted}`}>
                      {[selectedClient.bikeBrand, selectedClient.bikeModel]
                        .filter(Boolean)
                        .join(" ") || "Bike"}
                      {selectedClient.phone ? ` · ${selectedClient.phone}` : ""}
                    </p>
                  </div>
                  <Plate value={selectedClient.regNumber} />
                </div>
              )}
            </div>

            <div>
              <FieldLabel
                isDark={isDark}
                icon={<FiAlertCircle size={12} />}
                label="Status"
              />
              <div
                className={`flex h-11 gap-1 rounded-xl border-2 p-1 ${isDark ? "border-white/10" : "border-[#CBD5E1]"}`}
              >
                {["Pending", "In Progress", "Completed", "Cancelled"].map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setForm({ ...form, status: st })}
                      className={`${seg(form.status === st)} h-full px-1 !tracking-normal`}
                    >
                      {st}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div>
              <FieldLabel
                isDark={isDark}
                icon={<FiAlertCircle size={12} />}
                label="Priority"
              />
              <div
                className={`flex h-11 gap-1 rounded-xl border-2 p-1 ${isDark ? "border-white/10" : "border-[#CBD5E1]"}`}
              >
                {["Low", "Normal", "High", "Urgent"].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setForm({ ...form, priority: p })}
                    className={`${seg(form.priority === p)} h-full px-1 !tracking-normal`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SectionCard>

        {/* 02 timeline */}
        <SectionCard
          isDark={isDark}
          icon={FiCalendar}
          step="02"
          title="Timeline"
          subtitle="Check-in, delivery and out dates"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <FieldLabel isDark={isDark} label="In date" required />
              <input
                type="date"
                value={form.inDate}
                onChange={(e) => setForm({ ...form, inDate: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel isDark={isDark} label="Expected delivery" />
              <input
                type="date"
                value={form.expectedDelivery}
                onChange={(e) =>
                  setForm({ ...form, expectedDelivery: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <FieldLabel isDark={isDark} label="Out date" />
              <input
                type="date"
                value={form.outDate}
                onChange={(e) => setForm({ ...form, outDate: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>
        </SectionCard>

        {/* 03 work – dropdowns must not be clipped */}
        <OpenSectionCard
          isDark={isDark}
          icon={FiLayers}
          step="03"
          title="Work"
          subtitle="Category, sub-service and mechanic"
          className="z-20"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* category */}
            <div className="relative">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel
                  isDark={isDark}
                  icon={<FiTool size={12} />}
                  label="Service category"
                  required
                />
                <span className="mb-1.5">
                  {addNewBtn(
                    () =>
                      addPanel === "category"
                        ? closeAddPanel()
                        : openAddPanel("category"),
                    !form.client || categoryLoading,
                    !form.client
                      ? "Select a client first"
                      : "Add a new category",
                  )}
                </span>
              </div>
              <input
                ref={categoryInputRef}
                type="text"
                value={categoryQuery}
                onChange={handleCategoryChange}
                onFocus={() => setShowCategoryDropdown(true)}
                disabled={!form.client || categoryLoading}
                placeholder={
                  !form.client
                    ? "Select a client first"
                    : categoryLoading
                      ? "Loading…"
                      : "Select or type category"
                }
                autoComplete="off"
                className={inputCls}
              />

              {showCategoryDropdown && !categoryLoading && form.client && (
                <div ref={categoryDropdownRef} className={menuClass(isDark)}>
                  {filteredCategories.map((cat) => (
                    <div
                      key={cat.id}
                      onClick={() => handleCategorySelect(cat)}
                      className={optionClass(isDark)}
                    >
                      <span className="font-semibold">{cat.name}</span>
                    </div>
                  ))}

                  {filteredCategories.length === 0 &&
                    !categoryQuery.trim() && (
                      <div className={`px-3 py-3 text-[14px] ${t.muted}`}>
                        No categories found
                      </div>
                    )}

                  {categoryQuery.trim() &&
                    !findExactType(categories, categoryQuery) && (
                      <div
                        onClick={() => openAddPanel("category")}
                        className={`flex cursor-pointer items-center gap-2 border-t-2 px-3 py-2.5 text-[14px] font-semibold text-green-600 ${t.line} ${isDark ? "hover:bg-white/10" : "hover:bg-green-50"}`}
                      >
                        <FiPlus size={14} />
                        <span>
                          Add "<strong>{categoryQuery.trim()}</strong>" as new
                          category
                        </span>
                      </div>
                    )}
                </div>
              )}

              {addPanel === "category" && renderAddPanel("category")}
            </div>

            {/* sub-service */}
            <div className="relative">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel
                  isDark={isDark}
                  icon={<FiTool size={12} />}
                  label="Sub-service"
                  required
                />
                <span className="mb-1.5">
                  {addNewBtn(
                    () =>
                      addPanel === "subService"
                        ? closeAddPanel()
                        : openAddPanel("subService"),
                    !form.category,
                    !form.category
                      ? "Select a category from the list first"
                      : "Add a new sub-service",
                  )}
                </span>
              </div>
              <input
                ref={subServiceInputRef}
                type="text"
                value={subServiceQuery}
                onChange={handleSubServiceChange}
                onFocus={() => setShowSubServiceDropdown(true)}
                disabled={!form.category && !form.categoryText}
                placeholder="Select or type sub-service"
                autoComplete="off"
                className={inputCls}
              />

              {showSubServiceDropdown &&
                (form.category || form.categoryText) && (
                  <div
                    ref={subServiceDropdownRef}
                    className={menuClass(isDark)}
                  >
                    {filteredSubServices.map((sub) => (
                      <div
                        key={sub.id}
                        onClick={() => handleSubServiceSelect(sub)}
                        className={optionClass(isDark)}
                      >
                        <span className="font-semibold">{sub.name}</span>
                      </div>
                    ))}

                    {filteredSubServices.length === 0 &&
                      !subServiceQuery.trim() && (
                        <div className={`px-3 py-3 text-[14px] ${t.muted}`}>
                          No sub-services yet for this category
                        </div>
                      )}

                    {subServiceQuery.trim() &&
                      form.category &&
                      !findExactType(subServices, subServiceQuery) && (
                        <div
                          onClick={() => openAddPanel("subService")}
                          className={`flex cursor-pointer items-center gap-2 border-t-2 px-3 py-2.5 text-[14px] font-semibold text-green-600 ${t.line} ${isDark ? "hover:bg-white/10" : "hover:bg-green-50"}`}
                        >
                          <FiPlus size={14} />
                          <span>
                            Add "<strong>{subServiceQuery.trim()}</strong>" as
                            new sub-service
                          </span>
                        </div>
                      )}
                  </div>
                )}

              {addPanel === "subService" && renderAddPanel("subService")}
            </div>

            {/* mechanic */}
            <div className="relative md:col-span-2" ref={mechanicBoxRef}>
              <FieldLabel
                isDark={isDark}
                icon={<FiUserCheck size={12} />}
                label="Assigned mechanic"
              />
              <input
                type="text"
                placeholder={
                  staffList.length
                    ? "Select from your staff or type a name"
                    : "Type mechanic name"
                }
                value={form.assignedMechanic}
                autoComplete="off"
                onChange={(e) => {
                  setForm({ ...form, assignedMechanic: e.target.value });
                  setShowMechanicDropdown(true);
                }}
                onFocus={() => setShowMechanicDropdown(true)}
                onKeyDown={(e) =>
                  e.key === "Escape" && setShowMechanicDropdown(false)
                }
                className={inputCls}
              />

              {showMechanicDropdown && staffList.length > 0 && (
                <div className={menuClass(isDark)}>
                  {filteredStaff.length > 0 ? (
                    filteredStaff.map((s) => (
                      <div
                        key={s.id}
                        onClick={() => {
                          setForm((prev) => ({
                            ...prev,
                            assignedMechanic: s.name,
                          }));
                          setShowMechanicDropdown(false);
                        }}
                        className={`${optionClass(isDark)} ${
                          typeKey(s.name) === mechanicQuery
                            ? isDark
                              ? "bg-white/10"
                              : "bg-[#F8FAFC]"
                            : ""
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[12px] font-black ${t.chipNavy}`}
                          >
                            {s.name?.charAt(0)?.toUpperCase()}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">
                              {s.name}
                            </span>
                            {s.phone && (
                              <span
                                className={`block text-[12px] ${t.muted}`}
                              >
                                {s.phone}
                              </span>
                            )}
                          </span>
                        </span>
                        {s.role && (
                          <span
                            className={`shrink-0 rounded-md border px-1.5 py-px text-[12px] font-bold uppercase tracking-wider ${t.inner} ${t.muted}`}
                          >
                            {s.role}
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className={`px-3 py-3 text-[14px] ${t.muted}`}>
                      No staff match "{form.assignedMechanic}" — it will be
                      saved as typed.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* notes */}
            <div className="md:col-span-2">
              <FieldLabel
                isDark={isDark}
                icon={<FiFileText size={12} />}
                label="Internal notes (staff only)"
              />
              <textarea
                placeholder="Enter internal notes or special instructions…"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={3}
                className={textAreaClass(isDark)}
              />
            </div>
          </div>
        </OpenSectionCard>

        {/* 04 parts & labour */}
        <SectionCard
          isDark={isDark}
          icon={FiPackage}
          step="04"
          title="Parts & labour"
          subtitle="Search inventory or type a custom part"
          right={
            <span className={`text-[12px] font-bold ${t.muted}`}>
              {fmtMoney(partsSubtotal + laborSubtotal + cgstTotal + sgstTotal)}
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
            {items.map((item, index) => {
              const linked = item.itemCode
                ? inventory.find((x) => x.itemCode === item.itemCode)
                : null;
              const overStock =
                item.type === "Part" &&
                linked &&
                Number(item.quantity) > Number(linked.quantity);
              const mobileLabel =
                "mb-1 block text-[12px] font-bold uppercase tracking-wider text-slate-400 xl:hidden";
              return (
                <div
                  key={item.id}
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
                          onClick={() => updateItem(item.id, "type", "Part")}
                        >
                          Part
                        </button>
                        <button
                          type="button"
                          className={seg(item.type === "Labor")}
                          onClick={() => updateItem(item.id, "type", "Labor")}
                        >
                          Labour
                        </button>
                      </div>
                    </div>
                    <div className="col-span-2 flex justify-end xl:hidden">
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label="Remove item"
                          className="mt-5 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-red-500/30 text-red-500 hover:bg-red-500/10"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      )}
                    </div>

                    {/* name — part only; labour has no item name */}
                    <div className="col-span-6 min-w-0 xl:col-span-3">
                      {item.type === "Part" ? (
                        <>
                          <span className={mobileLabel}>Part</span>
                          <PartAutocomplete
                            value={item.name}
                            isDark={isDark}
                            inventory={inventory}
                            selectedCode={item.itemCode}
                            onTextChange={(text) =>
                              // typing manually = custom part (unlinks inventory)
                              patchItem(item.id, {
                                name: text,
                                itemCode: null,
                                inventoryId: null,
                              })
                            }
                            onSelect={(inv) =>
                              patchItem(item.id, {
                                name: inv.itemName,
                                unitPrice: Number(inv.sellingPrice || 0),
                                itemCode: inv.itemCode,
                                inventoryId: inv.id,
                              })
                            }
                          />
                        </>
                      ) : (
                        <div
                          className={`flex h-10 items-center rounded-xl border-2 border-dashed px-3 text-[12px] font-semibold ${t.muted} ${isDark ? "border-white/10" : "border-[#CBD5E1]"}`}
                        >
                          Labour charge
                        </div>
                      )}
                    </div>

                    {/* qty */}
                    <div className="col-span-2 xl:col-span-1">
                      <span className={mobileLabel}>Qty</span>
                      <input
                        type="number"
                        min="0"
                        inputMode="decimal"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.id, "quantity", e.target.value)
                        }
                        className={`${smallInput} ${overStock ? "!border-red-500" : ""}`}
                      />
                      {overStock && (
                        <p className="mt-0.5 text-[12px] font-bold text-red-500">
                          Only {linked.quantity} in stock
                        </p>
                      )}
                    </div>

                    {/* price */}
                    <div className="col-span-4 xl:col-span-2">
                      <span className={mobileLabel}>Unit price</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(item.id, "unitPrice", e.target.value)
                        }
                        className={smallInput}
                      />
                    </div>

                    {/* cgst */}
                    <div className="col-span-2 xl:col-span-1">
                      <span className={mobileLabel}>CGST %</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        inputMode="decimal"
                        value={item.cgst}
                        onChange={(e) =>
                          updateItem(item.id, "cgst", e.target.value)
                        }
                        className={smallInput}
                      />
                    </div>

                    {/* sgst */}
                    <div className="col-span-2 xl:col-span-1">
                      <span className={mobileLabel}>SGST %</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        inputMode="decimal"
                        value={item.sgst}
                        onChange={(e) =>
                          updateItem(item.id, "sgst", e.target.value)
                        }
                        className={smallInput}
                      />
                    </div>

                    {/* total + remove (desktop) */}
                    <div className="col-span-2 flex items-end justify-end gap-2 xl:col-span-2 xl:items-center xl:pt-0">
                      <div className="text-right">
                        <span className={mobileLabel}>Total</span>
                        <p
                          className={`flex h-10 items-center justify-end text-[14px] font-black ${t.heading}`}
                        >
                          {fmtMoney(calculateItemTotal(item))}
                        </p>
                      </div>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label="Remove item"
                          className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-red-500/30 text-red-500 hover:bg-red-500/10 xl:flex"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addItem}
            className={`${btnBase} mt-3 h-9 border-2 px-3 ${t.btnGhost}`}
          >
            <FiPlus size={14} /> Add item
          </button>
        </SectionCard>

        {/* 05 media */}
        <SectionCard
          isDark={isDark}
          icon={FiUpload}
          step="05"
          title="Photos & files"
          subtitle="Images or PDFs for this job"
        >
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed p-6 text-center text-[12px] font-semibold transition ${t.inner} ${t.muted} ${isDark ? "hover:border-white/40 hover:text-white" : "hover:border-[#001F3F] hover:text-[#001F3F]"}`}
          >
            <span
              className={`mb-1 flex h-10 w-10 items-center justify-center rounded-xl ${t.chipNavy}`}
            >
              <FiUpload size={16} />
            </span>
            Click to choose files
            <span className="font-medium opacity-75">Images or PDF</span>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,application/pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {mediaFiles.length > 0 && (
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {mediaFiles.map((file, index) => (
                <div
                  key={index}
                  className={`flex items-center justify-between gap-2 rounded-xl border-2 p-2.5 ${t.inner}`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${t.chipNavy}`}
                    >
                      <FiFile size={14} />
                    </span>
                    <span
                      className={`truncate text-[14px] font-semibold ${t.heading}`}
                    >
                      {file.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    aria-label="Remove file"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-red-500/30 text-red-500 hover:bg-red-500/10"
                  >
                    <FiX size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* 06 billing summary */}
        <SectionCard
          isDark={isDark}
          icon={FaRupeeSign}
          step="06"
          title="Billing summary"
          subtitle="Discount, advance paid and totals"
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Parts", partsSubtotal],
              ["Labour", laborSubtotal],
              ["CGST", cgstTotal],
              ["SGST", sgstTotal],
            ].map(([l, v]) => (
              <div key={l} className={`rounded-xl border-2 p-3 ${t.inner}`}>
                <p
                  className={`text-[12px] font-bold uppercase tracking-wider ${t.muted}`}
                >
                  {l}
                </p>
                <p className={`text-[16px] font-black ${t.heading}`}>
                  {fmtMoney(v)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel label="Discount" isDark={isDark} />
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
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={form.discountValue}
                  onChange={(e) =>
                    setForm({ ...form, discountValue: e.target.value })
                  }
                  className={smallInput}
                />
              </div>
            </div>

            <div>
              <FieldLabel label="Advance paid" isDark={isDark} />
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                value={form.advancePaid}
                onChange={(e) =>
                  setForm({ ...form, advancePaid: e.target.value })
                }
                className={smallInput}
              />
            </div>
          </div>

          <div
            className={`mt-4 grid grid-cols-1 gap-3 rounded-xl border-2 p-4 sm:grid-cols-3 ${t.inner}`}
          >
            <div>
              <p className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
                Discount
              </p>
              <p className="text-[16px] font-black text-red-500">
                − {fmtMoney(discountAmount)}
              </p>
            </div>
            <div>
              <p className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
                Grand total
              </p>
              <p className={`text-[18px] font-black ${t.heading}`}>
                {fmtMoney(grandTotal)}
              </p>
            </div>
            <div>
              <p className="text-[12px] font-black uppercase tracking-[0.2em] text-slate-400">
                Balance due
              </p>
              <p
                className={`text-[18px] font-black ${balanceDue > 0 ? "text-red-500" : "text-green-600"}`}
              >
                {fmtMoney(balanceDue)}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            <button
              type="button"
              onClick={() => navigate("/bike-services")}
              className={`${btnBase} h-11 border-2 px-6 ${t.btnGhost}`}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleSubmit("draft")}
              className={`${btnBase} h-11 border-2 px-6 ${t.btnGhost}`}
            >
              <FiSave size={14} /> Save as draft
            </button>
            <button
              type="button"
              onClick={handleSend}
              className={`${btnBase} h-11 bg-green-600 px-6 text-white hover:bg-green-700`}
            >
              <FiSend size={14} /> Send client confirmation
            </button>
            {saveButton()}
          </div>
        </SectionCard>
      </div>

      {/* sticky save bar – phone/tablet */}
      <div className={stickyBarClass(isDark)} style={stickyBarStyle}>
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0">
            <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
              Grand total
            </p>
            <p className={`truncate text-[16px] font-black ${t.heading}`}>
              {fmtMoney(grandTotal)}
            </p>
          </div>
          {saveButton("ml-auto px-5")}
        </div>
      </div>
    </div>
  );
}