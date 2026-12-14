import React, { useState } from "react";
import { useTheme } from "../../contexts/ThemeContext";
import { FiUsers } from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import StaffManagement from "./EmpManagement";
import SalaryManagement from "./SalaryPage";
import { PAGE, tk } from "../bikeUi";

const StaffSalaryContainer = () => {
  const { isDark } = useTheme();
  const t = tk(isDark);
  const [activeTab, setActiveTab] = useState("staff");

  const tabs = [
    { id: "staff", label: "Staff", icon: FiUsers },
    { id: "salary", label: "Salary management", short: "Salary", icon: FaRupeeSign },
  ];

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-[1600px] space-y-4 sm:space-y-5">
        {/* Tabs */}
        <div
          className={`flex w-full gap-1 overflow-x-auto rounded-xl border-2 p-1 sm:w-fit ${isDark ? "border-white/10 bg-[#000814]/40" : "border-[#CBD5E1] bg-white"}`}
        >
          {tabs.map(({ id, label, short, icon: Icon }) => {
            const on = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex h-9 flex-1 shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-[12px] font-black uppercase tracking-wider transition sm:flex-none ${
                  on
                    ? t.chipNavy
                    : `${t.muted} ${isDark ? "hover:text-white" : "hover:text-[#001F3F]"}`
                }`}
              >
                <Icon size={12} />
                <span className="whitespace-nowrap sm:hidden">{short || label}</span>
                <span className="hidden whitespace-nowrap sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        {activeTab === "staff" && <StaffManagement />}
        {activeTab === "salary" && <SalaryManagement />}
      </div>
    </div>
  );
};

export default StaffSalaryContainer;