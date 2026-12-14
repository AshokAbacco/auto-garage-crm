// client/src/bikePages/client/Clients.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  FiUsers,
  FiPhone,
  FiMail,
  FiUserPlus,
  FiRefreshCw,
  FiEye,
  FiEdit,
  FiTrash2,
  FiCalendar,
} from "react-icons/fi";
import { Bike } from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";
import { useNavigate } from "react-router-dom";
import { Toaster, toast } from "react-hot-toast";
import api from "../../utils/axiosInstance";
import {
  PAGE,
  PageHeading,
  Plate,
  BikeImage,
  MiniStat,
  EmptyState,
  ErrorBanner,
  SkeletonGrid,
  PaginationBar,
  SearchBox,
  ConfirmDialog,
  tk,
  btnBase,
  btnDanger,
  fmtDate,
} from "../bikeUi";

const PAGE_SIZES = [10, 30, 50, "all"];

const imageSrc = (img) => {
  if (!img) return null;
  if (img.startsWith("data:image") || img.startsWith("http")) return img;
  return `${import.meta.env.VITE_API_BASE_URL || ""}${img}`;
};

const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "?";

export default function Clients() {
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [deleting, setDeleting] = useState(null);

  const fetchClients = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get("/api/bikes");
      setClients(Array.isArray(res.data) ? res.data : res.data?.data || []);
    } catch (err) {
      console.error("Fetch clients error:", err);
      toast.error(err.response?.data?.message || "Failed to load clients");
      setError("Failed to load clients");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await api.delete(`/api/bikes/${deleting.id}`);
      toast.success("Client deleted");
      setClients((prev) => prev.filter((c) => c.id !== deleting.id));
    } catch (err) {
      console.error("Delete error:", err);
      toast.error(err.response?.data?.message || "Failed to delete client");
    } finally {
      setDeleting(null);
    }
  };

  /* ---------- derived ---------- */
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      [
        c.ownerName,
        c.fullName,
        c.phone,
        c.bikeBrand,
        c.bikeModel,
        c.regNumber,
        c.vin,
        c.email,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [clients, search]);

  const addedThisMonth = useMemo(() => {
    const now = new Date();
    return clients.filter((c) => {
      if (!c.createdAt) return false;
      const d = new Date(c.createdAt);
      return (
        d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      );
    }).length;
  }, [clients]);

  const brandsCount = useMemo(
    () =>
      new Set(
        clients
          .map((c) => (c.bikeBrand || "").trim().toLowerCase())
          .filter(Boolean),
      ).size,
    [clients],
  );

  const perPage = pageSize === "all" ? Math.max(filtered.length, 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const first = (safePage - 1) * perPage;
  const last = Math.min(first + perPage, filtered.length);
  const pageItems = filtered.slice(first, last);

  const t = tk(isDark);

  const addBtn = (
    <button
      type="button"
      onClick={() => navigate("/editclient/new")}
      className={`${btnBase} h-10 px-4 ${t.btnPrimary} shadow-lg`}
    >
      <FiUserPlus size={14} /> Add client
    </button>
  );

  return (
    <div className={PAGE}>
      <Toaster
        position="top-right"
        toastOptions={{ style: { fontSize: 14 } }}
      />

      <div className="mx-auto max-w-[1600px] space-y-4 sm:space-y-5">
        <PageHeading
          isDark={isDark}
          badge="Client registry"
          title="Clients"
          accent="directory."
          subtitle="Every customer and their bike, searchable in one place."
          right={
            <>
              <button
                type="button"
                onClick={fetchClients}
                title="Refresh"
                aria-label="Refresh clients"
                className={`${btnBase} h-10 w-10 border-2 ${t.btnGhost}`}
              >
                <FiRefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
              {addBtn}
            </>
          }
        />

        {/* search + stats */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
          <SearchBox
            isDark={isDark}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            onClear={() => setSearch("")}
            placeholder="Search name, phone, bike, reg. or chassis number…"
          />
          <div className="grid grid-cols-3 gap-2">
            <MiniStat
              isDark={isDark}
              icon={FiUsers}
              label="Clients"
              value={clients.length}
            />
            <MiniStat
              isDark={isDark}
              icon={FiCalendar}
              label="This month"
              value={addedThisMonth}
            />
            <MiniStat
              isDark={isDark}
              icon={Bike}
              label="Brands"
              value={brandsCount}
            />
          </div>
        </div>

        {/* list */}
        {error && !loading ? (
          <ErrorBanner message={error} onRetry={fetchClients} />
        ) : loading ? (
          <SkeletonGrid isDark={isDark} h="h-[300px]" />
        ) : pageItems.length === 0 ? (
          <EmptyState
            isDark={isDark}
            icon={FiUsers}
            title={clients.length ? "No matches" : "No clients yet"}
            text={
              clients.length
                ? "Try a different name, phone or number."
                : "Add your first customer to get started."
            }
            action={!clients.length && addBtn}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {pageItems.map((c) => (
              <ClientCard
                key={c.id}
                client={c}
                isDark={isDark}
                onView={() => navigate(`/bikes/${c.id}`)}
                onEdit={() =>
                  navigate(`/bikes/${c.id}`, { state: { edit: true } })
                }
                onDelete={() => setDeleting(c)}
              />
            ))}
          </div>
        )}

        {/* pagination */}
        {!loading && !error && filtered.length > 0 && (
          <PaginationBar
            isDark={isDark}
            from={first + 1}
            to={last}
            total={filtered.length}
            page={safePage}
            totalPages={totalPages}
            onPrev={() => setPage((p) => Math.max(1, p - 1))}
            onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
            pageSize={pageSize}
            pageSizes={PAGE_SIZES}
            onPageSize={(v) => {
              setPageSize(v === "all" ? "all" : Number(v));
              setPage(1);
            }}
          />
        )}
      </div>

      <ConfirmDialog
        isDark={isDark}
        open={!!deleting}
        title="Delete client?"
        message={`${deleting?.ownerName || "This client"} (${
          deleting?.regNumber || "no reg."
        }) and their records will be removed. This can't be undone.`}
        confirmText="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

/* ───────────── pieces ───────────── */

function ClientCard({ client, isDark, onView, onEdit, onDelete }) {
  const t = tk(isDark);
  const name = client.ownerName || client.fullName || "Unknown";
  const bike = [client.bikeBrand, client.bikeModel].filter(Boolean).join(" ");
  const src = imageSrc(client.adImage || client.bikeImage);
  return (
    <div
      className={`group flex flex-col overflow-hidden rounded-2xl border-2 transition-all duration-300 hover:-translate-y-0.5 ${t.card} ${isDark ? "" : "hover:border-[#001F3F]"}`}
    >
      {/* image */}
      <button
        type="button"
        onClick={onView}
        className="relative block h-36 w-full overflow-hidden text-left"
        aria-label="View client"
      >
        <BikeImage
          src={src}
          className="h-full w-full transition-transform duration-500 group-hover:scale-105"
          label={bike}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#000814]/70 via-transparent to-transparent" />
        <div className="absolute bottom-2 left-2">
          <Plate value={client.regNumber} size="sm" />
        </div>
        {(client.bikeYear || client.fuel) && (
          <span className="absolute right-2 top-2 rounded-md bg-[#000814]/70 px-1.5 py-px text-[12px] font-bold text-white backdrop-blur">
            {[client.bikeYear, client.fuel].filter(Boolean).join(" · ")}
          </span>
        )}
      </button>

      {/* body */}
      <div className="flex flex-1 flex-col gap-3 p-3 sm:p-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[14px] font-black ${t.chipNavy}`}
          >
            {initials(name)}
          </div>
          <div className="min-w-0">
            <p className={`truncate text-[14px] font-black ${t.heading}`}>
              {name}
            </p>
            <p className={`truncate text-[12px] font-semibold ${t.muted}`}>
              {bike || "Bike not set"}
            </p>
          </div>
        </div>

        <div className="space-y-1.5 text-[12px] font-medium">
          {client.phone && (
            <a
              href={`tel:${client.phone}`}
              className={`flex items-center gap-2 ${t.body} hover:underline`}
            >
              <FiPhone size={12} className="shrink-0 text-slate-400" />
              <span className="truncate">{client.phone}</span>
            </a>
          )}
          {client.email && (
            <a
              href={`mailto:${client.email}`}
              className={`flex items-center gap-2 ${t.body} hover:underline`}
            >
              <FiMail size={12} className="shrink-0 text-slate-400" />
              <span className="truncate">{client.email}</span>
            </a>
          )}
          <p className={`flex items-center gap-2 ${t.muted}`}>
            <FiCalendar size={12} className="shrink-0 text-slate-400" />
            Added {fmtDate(client.createdAt)}
          </p>
        </div>

        <div
          className={`mt-auto grid grid-cols-3 gap-2 border-t-2 pt-3 ${t.line}`}
        >
          <button
            type="button"
            onClick={onView}
            className={`${btnBase} h-9 ${t.btnPrimary}`}
            title="View details"
          >
            <FiEye size={14} /> <span className="hidden sm:inline">View</span>
          </button>
          <button
            type="button"
            onClick={onEdit}
            className={`${btnBase} h-9 border-2 ${t.btnGhost}`}
            title="Edit client"
          >
            <FiEdit size={14} /> <span className="hidden sm:inline">Edit</span>
          </button>
          <button
            type="button"
            onClick={onDelete}
            className={`${btnBase} h-9 ${btnDanger}`}
            title="Delete client"
          >
            <FiTrash2 size={14} />{" "}
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}