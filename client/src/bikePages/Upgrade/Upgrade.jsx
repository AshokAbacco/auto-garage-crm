// client/src/bikePages/Upgrade/Upgrade.jsx
// Bike CRM upgrade page – region pricing (Urban / Rural) with Premium & Customise,
// same prices and backend plan keys as the public pricing page (buildPlans).
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiCheck,
  FiArrowRight,
  FiShield,
  FiClock,
  FiStar,
  FiAward,
  FiMapPin,
  FiCalendar,
} from "react-icons/fi";
import { useTheme } from "../../contexts/ThemeContext";
import PaymentModal from "../../payment/PaymentModal.jsx";
import { buildPlans, REGION_PRICING } from "../../payment/PricingPage.jsx";
import { PAGE, PageHeading, PageLoader, tk, btnBase, fmtDate } from "../bikeUi";

const REGIONS = [
  { id: "urban", label: "Urban cities" },
  { id: "rural", label: "Rural areas" },
];

export default function UpgradePlans() {
  const { isDark } = useTheme();
  const t = tk(isDark);
  const navigate = useNavigate();
  const [region, setRegion] = useState("urban");
  const [showModal, setShowModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [loading, setLoading] = useState(true);

  // Monthly pricing only (as per the bike garage price list)
  const billingPeriod = "monthly";
  const months = 1;
  const planType = "bike";

  // Fetch current user's plan
  useEffect(() => {
    const fetchCurrentPlan = async () => {
      try {
        const token = localStorage.getItem("token");
        const user = JSON.parse(localStorage.getItem("user"));

        if (!token || !user?.email) {
          setLoading(false);
          return;
        }

        const API =
          window.location.hostname === "localhost"
            ? "http://localhost:5001"
            : "https://auto-garage-crm-zrxc.onrender.com";

        const response = await fetch(
          `${API}/api/payments/user-plan/${user.email}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await response.json();
        // the API returns the latest record as `currentPlan`
        const latest = data.currentPlan || data.payment;
        if (data.success && latest) {
          setCurrentPlan(latest);
        }
      } catch (error) {
        console.error("Error fetching current plan:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCurrentPlan();
  }, []);

  // Premium & Customise for the selected region (Urban ₹500/₹700, Rural ₹350/₹500).
  // Upgrades are paid straight away – no free trial on this page.
  const activePlans = buildPlans(planType, region).map((p) => ({
    ...p,
    freeTrial: false,
    tagline: "",
    features: p.features.filter((f) => !/free/i.test(f) || /website/i.test(f)),
  }));
  const regionCfg = REGION_PRICING[region];

  const handlePlanSelect = (plan) => {
    setSelectedPlan(plan);
    setShowModal(true);
  };

  const handlePaymentComplete = () => {
    setShowModal(false);
    // Redirect to dashboard after successful payment
    navigate("/bike-dashboard");
    // Refresh the page to load new plan data
    window.location.reload();
  };

  if (loading) {
    return (
      <div className={PAGE}>
        <PageLoader isDark={isDark} text="Loading plans…" />
      </div>
    );
  }
  const user = JSON.parse(localStorage.getItem("user"));
  const validUntil =
    currentPlan?.expiryDate ||
    currentPlan?.nextBillingDate ||
    currentPlan?.trialEndDate;

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-5xl space-y-5 sm:space-y-6">
        <PageHeading
          isDark={isDark}
          badge="Plans & pricing"
          title="Upgrade"
          accent="your plan."
          subtitle="Simple monthly pricing for your bike garage. Pick your area and plan."
        />

        {/* Current plan */}
        {currentPlan && (
          <div
            className={`flex flex-wrap items-center gap-3 rounded-2xl border-2 p-3 sm:p-4 ${t.card}`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-500/10 text-green-600">
              <FiShield size={16} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold uppercase tracking-wider text-slate-400">
                Current plan
              </p>
              <p className={`text-[14px] font-black capitalize ${t.heading}`}>
                {String(currentPlan.plan || "—").toLowerCase()}
                {currentPlan.isTrial ? " · free trial" : ""}
              </p>
            </div>
            {currentPlan.status && (
              <span className="rounded-full border border-green-500/30 bg-green-500/10 px-2.5 py-0.5 text-[12px] font-bold capitalize text-green-600">
                {String(currentPlan.status).toLowerCase()}
              </span>
            )}
            {validUntil && (
              <span
                className={`inline-flex items-center gap-1.5 text-[12px] font-semibold ${t.muted}`}
              >
                <FiCalendar size={12} /> Valid until {fmtDate(validUntil)}
              </span>
            )}
          </div>
        )}

        {/* Region selector */}
        <div className="flex flex-col items-center gap-2">
          <div
            className={`flex w-full gap-1 rounded-xl border-2 p-1 sm:w-auto ${isDark ? "border-white/10 bg-[#000814]/40" : "border-[#CBD5E1] bg-white"}`}
          >
            {REGIONS.map((r) => {
              const on = region === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRegion(r.id)}
                  className={`flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-5 text-[12px] font-black uppercase tracking-wider transition sm:flex-none ${
                    on
                      ? t.chipNavy
                      : `${t.muted} ${isDark ? "hover:text-white" : "hover:text-[#001F3F]"}`
                  }`}
                >
                  <FiMapPin size={12} />
                  {r.label}
                </button>
              );
            })}
          </div>
          <p className={`text-[12px] font-semibold ${t.muted}`}>
            Monthly billing · prices for {regionCfg.label.toLowerCase()}
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {activePlans.map((plan) => {
            const featured = plan.id === "premium";
            const Icon = plan.id === "premium" ? FiStar : FiAward;
            return (
              <div
                key={`${region}-${plan.id}`}
                className={`relative flex flex-col rounded-2xl border-2 p-5 transition-all duration-300 hover:-translate-y-0.5 sm:p-6 ${
                  featured
                    ? isDark
                      ? "border-white/40 bg-[#001F3F] shadow-2xl shadow-black/30"
                      : "border-[#001F3F] bg-white shadow-xl"
                    : `${t.card} ${isDark ? "" : "hover:border-[#001F3F]"}`
                }`}
              >
                {plan.badge && (
                  <span
                    className={`absolute -top-3 left-5 rounded-full px-3 py-1 text-[12px] font-black uppercase tracking-[0.15em] shadow-lg ${
                      featured ? t.chipNavy : "bg-green-600 text-white"
                    }`}
                  >
                    {plan.badge === "POPULAR" ? "Most popular" : "Best value"}
                  </span>
                )}

                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p
                      className={`text-[16px] font-black uppercase tracking-tight ${t.heading}`}
                    >
                      {plan.id === "premium" ? "Premium" : "Customise"}
                    </p>
                    <p className={`mt-0.5 text-[12px] font-semibold ${t.muted}`}>
                      {plan.id === "premium"
                        ? "Everything your garage needs"
                        : "Premium + your own website & branding"}
                    </p>
                  </div>
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
                  >
                    <Icon size={16} />
                  </div>
                </div>

                {/* Price */}
                <div className={`mt-5 rounded-xl border-2 p-4 ${t.inner}`}>
                  <div className="flex items-baseline gap-1">
                    <span className={`text-[32px] font-black leading-none ${t.heading}`}>
                      ₹{plan.numericPrice.toLocaleString("en-IN")}
                    </span>
                    <span className={`text-[14px] font-bold ${t.muted}`}>
                      /month
                    </span>
                  </div>
                  <p className={`mt-2 text-[12px] font-semibold ${t.muted}`}>
                    Billed monthly · pay now, starts immediately
                  </p>
                </div>

                {/* Features */}
                <ul className="mt-5 flex-1 space-y-2.5">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-500/10 text-green-600">
                        <FiCheck size={12} />
                      </span>
                      <span className={`text-[14px] font-medium ${t.body}`}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <button
                  type="button"
                  onClick={() => handlePlanSelect(plan)}
                  className={`${btnBase} mt-6 h-12 w-full ${
                    featured
                      ? `${t.btnPrimary} shadow-xl`
                      : `border-2 ${t.btnGhost}`
                  }`}
                >
                  Choose {plan.id === "premium" ? "Premium" : "Customise"}
                  <FiArrowRight size={14} />
                </button>
              </div>
            );
          })}
        </div>

        {/* Price summary (both areas) */}
        <div className={`overflow-hidden rounded-2xl border-2 ${t.card}`}>
          <div
            className={`border-b-2 px-4 py-3 sm:px-5 ${t.cardHead}`}
          >
            <h2
              className={`text-[14px] font-black uppercase tracking-tight ${t.heading}`}
            >
              Bike garage price list
            </h2>
            <p className={`text-[12px] font-medium ${t.muted}`}>
              Monthly prices by area
            </p>
          </div>
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className={`border-b-2 ${t.line}`}>
                {["Area", "Premium", "Customise"].map((h, i) => (
                  <th
                    key={h}
                    className={`px-4 py-3 text-[12px] font-black uppercase tracking-[0.15em] text-slate-400 sm:px-5 ${i ? "text-right" : ""}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {REGIONS.map((r) => {
                const p = REGION_PRICING[r.id].prices.bike;
                const on = region === r.id;
                return (
                  <tr
                    key={r.id}
                    onClick={() => setRegion(r.id)}
                    className={`cursor-pointer border-b transition-colors last:border-0 ${
                      isDark ? "border-white/5" : "border-[#E2E8F0]"
                    } ${on ? (isDark ? "bg-white/5" : "bg-[#F8FAFC]") : ""}`}
                  >
                    <td className={`px-4 py-3 text-[14px] font-bold sm:px-5 ${t.heading}`}>
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${on ? "bg-green-500" : isDark ? "bg-white/20" : "bg-slate-300"}`}
                        />
                        {REGION_PRICING[r.id].label}
                      </span>
                    </td>
                    <td className={`px-4 py-3 text-right text-[14px] font-black sm:px-5 ${t.heading}`}>
                      ₹{p.premium}
                      <span className={`font-semibold ${t.muted}`}>/mo</span>
                    </td>
                    <td className={`px-4 py-3 text-right text-[14px] font-black sm:px-5 ${t.heading}`}>
                      ₹{p.customise}
                      <span className={`font-semibold ${t.muted}`}>/mo</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Trust Indicators */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { icon: FiShield, label: "Secure payment", desc: "Bank-level encryption" },
            { icon: FiClock, label: "Instant access", desc: "Start immediately" },
            { icon: FiStar, label: "24/7 support", desc: "Always here to help" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`flex items-center gap-3 rounded-2xl border-2 p-3 sm:p-4 ${t.card}`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${t.chipNavy}`}
                >
                  <Icon size={16} />
                </div>
                <div className="min-w-0">
                  <p className={`text-[14px] font-black ${t.heading}`}>
                    {item.label}
                  </p>
                  <p className={`text-[12px] font-medium ${t.muted}`}>
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment Modal */}
      <PaymentModal
        show={showModal}
        plan={selectedPlan}
        billingPeriod={billingPeriod}
        months={months}
        isDark={isDark}
        planType={planType}
        onClose={() => setShowModal(false)}
        onComplete={handlePaymentComplete}
        userData={user}
        isUpgradePage={true}
      />
    </div>
  );
}