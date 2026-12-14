import React from "react";
import { Bike } from "lucide-react";
import { FiUsers, FiPhone, FiMail, FiHash, FiCalendar } from "react-icons/fi";
import { EmptyState, InfoItem, MiniStat, Plate, tk } from "../bikeUi";

export default function BikeClientsReport({ clients = [], isDark }) {
  const t = tk(isDark);

  if (clients.length === 0) {
    return (
      <EmptyState
        isDark={isDark}
        icon={FiUsers}
        title="No clients found"
        text="Client data will appear here once available."
      />
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Stats Header */}
      <div className="grid grid-cols-2 gap-2 sm:max-w-md">
        <MiniStat
          isDark={isDark}
          icon={FiUsers}
          label="Total clients"
          value={clients.length}
        />
        <MiniStat
          isDark={isDark}
          icon={Bike}
          label="Brands"
          value={
            new Set(
              clients
                .map((c) => (c.bikeBrand || "").trim().toLowerCase())
                .filter(Boolean),
            ).size
          }
        />
      </div>

      {/* Client Cards */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        {clients.map((client) => {
          const name = client.ownerName || client.fullName || "Unknown";
          const bike = [client.bikeBrand, client.bikeModel]
            .filter(Boolean)
            .join(" ");
          return (
            <div
              key={client.id}
              className={`rounded-2xl border-2 p-3 transition-all duration-300 hover:-translate-y-0.5 sm:p-4 ${t.card} ${isDark ? "" : "hover:border-[#001F3F]"}`}
            >
              {/* header */}
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[14px] font-black ${t.chipNavy}`}
                >
                  {name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={`truncate text-[14px] font-black ${t.heading}`}>
                    {name}
                  </p>
                  <p className={`truncate text-[12px] font-semibold ${t.muted}`}>
                    {bike || "Bike not set"}
                  </p>
                </div>
                <Plate value={client.regNumber} size="sm" />
              </div>

              {/* details */}
              <div
                className={`mt-3 grid grid-cols-1 gap-2 border-t-2 pt-3 sm:grid-cols-2 ${t.line}`}
              >
                <InfoItem
                  isDark={isDark}
                  icon={FiPhone}
                  label="Phone"
                  value={client.phone || "N/A"}
                  href={client.phone && `tel:${client.phone}`}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiMail}
                  label="Email"
                  value={client.email || "N/A"}
                  href={client.email && `mailto:${client.email}`}
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiHash}
                  label="Registration"
                  value={client.regNumber || "N/A"}
                  mono
                />
                <InfoItem
                  isDark={isDark}
                  icon={FiCalendar}
                  label="Year"
                  value={client.bikeYear || "-"}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}