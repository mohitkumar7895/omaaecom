"use client";

import { useEffect, useState } from "react";
import LocationHierarchyTab from "./LocationHierarchyTab";
import AvailabilityTab from "./AvailabilityTab";
import {
  Users,
  PhoneCall,
  ShieldCheck,
  Wallet,
  Settings,
  FileCheck2,
  Camera,
  KeyRound,
  Send,
  RefreshCw,
  CheckCircle2,
  XCircle,
  MapPin,
  Percent,
  QrCode,
  Activity,
  Sparkles,
} from "lucide-react";

type TabId =
  | "overview"
  | "partners"
  | "bookings"
  | "estimates"
  | "payments"
  | "selfies"
  | "commissions"
  | "settings"
  | "locations"
  | "availability";

export default function PartnerOpsClient() {
  const [tab, setTab] = useState<TabId>("overview");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [overview, setOverview] = useState<any>(null);
  const [partners, setPartners] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [estimates, setEstimates] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [commissionRules, setCommissionRules] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);

  // Phone booking form
  const [phoneForm, setPhoneForm] = useState({
    customer_name: "",
    mobile: "",
    address: "",
    category_id: "",
    booking_date: new Date().toISOString().slice(0, 10),
    time_slot: "Afternoon (12:00 PM - 4:00 PM)",
    customer_problem: "",
    admin_instructions: "",
    hub_area: "",
    auto_dispatch: true,
  });

  // Commission form
  const [commForm, setCommForm] = useState({
    category_id: "",
    stage: "LEAD_ACCEPTANCE",
    model: "FIXED",
    fixed_amount: "50",
    percentage_rate: "0",
  });

  // New Partner with KYC form
  const [newPartner, setNewPartner] = useState({
    full_name: "",
    mobile: "",
    password: "",
    service_area: "",
    category_id: "",
    experience_years: "3-5 Years",
    doc_type: "AADHAAR",
    doc_number: "",
    auto_approve: true,
  });

  // Broadcast announcement
  const [announcement, setAnnouncement] = useState({ title: "", message: "" });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ov, pt, bk, es, py, cm, st] = await Promise.all([
        fetch("/api/admin/partner-ops/overview").then((r) => r.json()),
        fetch("/api/admin/partner-ops/partners").then((r) => r.json()),
        fetch("/api/admin/partner-ops/bookings").then((r) => r.json()),
        fetch("/api/admin/partner-ops/estimates").then((r) => r.json()),
        fetch("/api/admin/partner-ops/payments").then((r) => r.json()),
        fetch("/api/admin/partner-ops/commissions").then((r) => r.json()),
        fetch("/api/admin/partner-ops/settings").then((r) => r.json()),
      ]);
      if (ov.success) setOverview(ov);
      if (pt.success) setPartners(pt.partners || []);
      if (bk.success) {
        setBookings(bk.bookings || []);
        setCategories(bk.categories || []);
      }
      if (es.success) setEstimates(es.estimates || []);
      if (py.success) setPayments(py.payments || []);
      if (cm.success) setCommissionRules(cm.rules || []);
      if (st.success) setSettings(st.settings);
    } catch (e: any) {
      notify("Failed to load Partner Ops data: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/partner-ops/partners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPartner),
    }).then((r) => r.json());
    notify(res.success ? res.message : res.error);
    if (res.success) {
      setNewPartner({
        full_name: "",
        mobile: "",
        password: "",
        service_area: "",
        category_id: "",
        experience_years: "3-5 Years",
        doc_type: "AADHAAR",
        doc_number: "",
        auto_approve: true,
      });
      loadAll();
    }
  };

  const handleSetPartnerHub = async (partner_id: number, currentArea?: string) => {
    const area = prompt("Enter Partner Location / Hub (e.g. Noida, Indirapuram, Delhi):", currentArea || "");
    if (!area || !area.trim()) return;
    const res = await fetch("/api/admin/partner-ops/partners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_SERVICE_AREA", partner_id, service_area: area.trim() }),
    }).then((r) => r.json());
    notify(res.success ? res.message : res.error);
    loadAll();
  };

  const handleKyc = async (partner_id: number, kyc_status: string) => {
    const res = await fetch("/api/admin/partner-ops/partners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "KYC_DECISION", partner_id, kyc_status }),
    }).then((r) => r.json());
    notify(res.success ? res.message : res.error);
    loadAll();
  };

  const handleWalletAdjust = async (partner_id: number, txn_type: string) => {
    const amtStr = window.prompt(`Enter amount (₹) for ${txn_type}:`, "500");
    if (!amtStr) return;
    const desc = window.prompt("Audit note / reference:", `Admin ${txn_type}`) || `Admin ${txn_type}`;
    const res = await fetch("/api/admin/partner-ops/partners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "WALLET_ADJUST",
        partner_id,
        txn_type,
        amount: Number(amtStr),
        description: desc,
      }),
    }).then((r) => r.json());
    notify(res.success ? `Wallet updated! New balance: ₹${res.wallet_balance}` : res.error);
    loadAll();
  };

  const handleCreatePhoneBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/partner-ops/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(phoneForm),
    }).then((r) => r.json());
    if (res.success) {
      notify(`Phone Booking #${res.order_id} created! Dispatched to ${res.dispatch?.dispatchedCount || 0} partner(s).`);
      setPhoneForm({
        ...phoneForm,
        customer_name: "",
        mobile: "",
        address: "",
        customer_problem: "",
        admin_instructions: "",
      });
      loadAll();
    } else {
      notify(res.error || "Failed to create booking");
    }
  };

  const handleBookingAction = async (payload: any) => {
    const res = await fetch("/api/admin/partner-ops/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).then((r) => r.json());
    if (res.success) {
      notify(res.otp ? `Generated One-Time Job OTP: ${res.otp}` : res.message || "Action completed");
      loadAll();
    } else {
      notify(res.error || "Action blocked");
    }
  };

  const handleEstimateDecision = async (estimate_id: number, decision: "APPROVED" | "REJECTED") => {
    const note =
      decision === "APPROVED"
        ? window.prompt("Customer approval note:", "Customer approved on call")
        : window.prompt("Rejection reason:", "Customer asked to revise spare parts");
    if (note === null) return;
    const res = await fetch("/api/admin/partner-ops/estimates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        estimate_id,
        decision,
        customer_approval_note: decision === "APPROVED" ? note : undefined,
        rejection_reason: decision === "REJECTED" ? note : undefined,
      }),
    }).then((r) => r.json());
    notify(res.success ? `Estimate ${decision}` : res.error);
    loadAll();
  };

  const handlePaymentVerify = async (payment_id: number, status: "VERIFIED" | "DISPUTED") => {
    const res = await fetch("/api/admin/partner-ops/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payment_id, status }),
    }).then((r) => r.json());
    notify(res.success ? `Payment marked ${status}` : res.error);
    loadAll();
  };

  const handleSaveCommission = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/partner-ops/commissions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category_id: commForm.category_id === "" ? null : Number(commForm.category_id),
        stage: commForm.stage,
        model: commForm.model,
        fixed_amount: Number(commForm.fixed_amount),
        percentage_rate: Number(commForm.percentage_rate),
        is_active: true,
      }),
    }).then((r) => r.json());
    notify(res.success ? "Commission rule saved!" : res.error);
    loadAll();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/partner-ops/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    }).then((r) => r.json());
    notify(res.success ? "Super Admin settings saved!" : res.error);
    loadAll();
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/partner-ops/partners", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "BROADCAST_ANNOUNCEMENT", ...announcement }),
    }).then((r) => r.json());
    notify(res.success ? `Announcement sent to ${res.recipients} active partner(s)` : res.error);
    setAnnouncement({ title: "", message: "" });
  };

  const tabs: { id: TabId; label: string; icon: any }[] = [
    { id: "overview", label: "Overview & Analytics", icon: Activity },
    { id: "partners", label: "Partners, KYC & Wallet", icon: Users },
    { id: "bookings", label: "Phone Booking, Dispatch & OTP", icon: PhoneCall },
    { id: "estimates", label: "Estimate Approvals", icon: FileCheck2 },
    { id: "payments", label: "Payments", icon: Wallet },
    { id: "selfies", label: "Selfie & Liveness", icon: Camera },
    { id: "commissions", label: "Commissions", icon: Percent },
    { id: "settings", label: "GPS, Timers, Warranty & QR", icon: Settings },
    { id: "locations", label: "Location Hierarchy", icon: MapPin },
    { id: "availability", label: "Partner Availability", icon: Activity },
  ];

  return (
    <div className="p-4 md:p-6 max-w-[1440px] mx-auto space-y-6 font-sans text-sm bg-slate-50/60 min-h-screen">
      {/* Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#2E3192] via-[#25287A] to-[#1E2266] text-white p-5 md:p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-semibold tracking-wide uppercase mb-2">
            <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
            OMAA Partner App 2.0
          </div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">Super Admin Control Center</h1>
          <p className="text-indigo-100/90 text-xs mt-1 max-w-3xl">
            Unified control for Partner KYC, Location/Hub Lead Dispatch, Phone Bookings, GPS/Selfie Audit, Admin OTP, Central Rate Card Estimates, Commissions, Wallet & Google Review QR.
          </p>
        </div>
        <button
          onClick={loadAll}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh Live Data
        </button>
      </div>

      {toast && (
        <div className="bg-[#2E3192] text-white px-4 py-3 rounded-xl font-medium shadow-lg flex items-center justify-between border border-indigo-400/30">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-xs underline text-indigo-100 hover:text-white">Dismiss</button>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap gap-1.5">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                active
                  ? "bg-[#2E3192] text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {tab === "overview" && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Partners", val: overview.summary.total_partners || 0, sub: `${overview.summary.pending_kyc || 0} Pending KYC` },
              { label: "Active / Online", val: `${overview.summary.active_partners || 0} / ${overview.summary.online_partners || 0}`, sub: "Verified & Ready" },
              { label: "Awaiting Admin OTP", val: overview.summary.awaiting_otp || 0, sub: "Selfie Verified" },
              { label: "Awaiting Estimate Approval", val: overview.summary.awaiting_estimate_approval || 0, sub: "Needs Customer Call" },
              { label: "Acceptance Commission", val: `₹${Number(overview.summary.total_acceptance_comm || 0).toFixed(0)}`, sub: "Total Deducted" },
              { label: "Completion Commission", val: `₹${Number(overview.summary.total_completion_comm || 0).toFixed(0)}`, sub: "Total Deducted" },
              { label: "Partner Wallet Recharges", val: `₹${Number(overview.summary.total_recharges || 0).toFixed(0)}`, sub: "Total Credited" },
              { label: "Completed Partner Jobs", val: overview.summary.completed_jobs || 0, sub: `${overview.summary.phone_bookings || 0} Phone Bookings` },
            ].map((k, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs text-slate-500 font-medium">{k.label}</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{k.val}</div>
                <div className="text-[11px] text-indigo-600 font-medium mt-1">{k.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h2 className="font-bold text-slate-900 mb-3">Partner Performance Leaderboard</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 uppercase">
                    <tr>
                      <th className="p-2">Partner</th>
                      <th className="p-2">KYC</th>
                      <th className="p-2">Completed</th>
                      <th className="p-2">Accepted/Rej</th>
                      <th className="p-2">Wallet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {(overview.partner_performance || []).map((p: any) => (
                      <tr key={p.id}>
                        <td className="p-2 font-semibold">{p.full_name} <span className="text-slate-400">({p.partner_code})</span></td>
                        <td className="p-2">{p.kyc_status}</td>
                        <td className="p-2 font-bold text-emerald-700">{p.completed_jobs}</td>
                        <td className="p-2">{p.accepted_leads} / {p.rejected_leads}</td>
                        <td className="p-2 font-semibold">₹{Number(p.wallet_balance || 0).toFixed(0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h2 className="font-bold text-slate-900 mb-3">Recent System Audit Logs</h2>
              <div className="max-h-72 overflow-y-auto divide-y text-xs">
                {(overview.audit_logs || []).map((log: any) => (
                  <div key={log.id} className="py-2 flex items-center justify-between gap-2">
                    <div>
                      <span className="font-bold text-indigo-700">{log.action}</span>
                      <span className="text-slate-500 ml-2">{log.actor_type} #{log.actor_id || "-"} → {log.entity_type} #{log.entity_id}</span>
                    </div>
                    <span className="text-[11px] text-slate-400">{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PARTNERS, KYC & WALLET */}
      {tab === "partners" && (
        <div className="space-y-6">
          <form onSubmit={handleBroadcast} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap gap-3 items-end">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Admin Announcement Title</label>
              <input
                value={announcement.title}
                onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })}
                placeholder="e.g. Festival Bonus Policy"
                className="w-full border rounded-lg px-3 py-2 text-xs"
                required
              />
            </div>
            <div className="flex-[2] min-w-[260px]">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Message to All Active Partners</label>
              <input
                value={announcement.message}
                onChange={(e) => setAnnouncement({ ...announcement, message: e.target.value })}
                placeholder="Enter announcement text..."
                className="w-full border rounded-lg px-3 py-2 text-xs"
                required
              />
            </div>
            <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5" /> Broadcast
            </button>
          </form>

          <form onSubmit={handleCreatePartner} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-indigo-600" />
              Add New Partner (With KYC & Documents)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input placeholder="Partner Full Name *" required value={newPartner.full_name} onChange={(e) => setNewPartner({ ...newPartner, full_name: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="10-Digit Mobile *" required value={newPartner.mobile} onChange={(e) => setNewPartner({ ...newPartner, mobile: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Login Password *" required value={newPartner.password} onChange={(e) => setNewPartner({ ...newPartner, password: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Location / Hub (e.g. Noida) *" required value={newPartner.service_area} onChange={(e) => setNewPartner({ ...newPartner, service_area: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <select value={newPartner.category_id} onChange={(e) => setNewPartner({ ...newPartner, category_id: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="">Select Service Category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              <input placeholder="Experience (e.g. 3-5 Years)" value={newPartner.experience_years} onChange={(e) => setNewPartner({ ...newPartner, experience_years: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <select value={newPartner.doc_type} onChange={(e) => setNewPartner({ ...newPartner, doc_type: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="AADHAAR">Aadhaar Card</option>
                <option value="PAN">PAN Card</option>
                <option value="DL">Driving License</option>
                <option value="VOTER_ID">Voter ID</option>
              </select>
              <input placeholder="Document Number (Aadhaar / PAN)" value={newPartner.doc_number} onChange={(e) => setNewPartner({ ...newPartner, doc_number: e.target.value })} className="border rounded-lg px-3 py-2 text-xs md:col-span-2" />
            </div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={newPartner.auto_approve} onChange={(e) => setNewPartner({ ...newPartner, auto_approve: e.target.checked })} />
                Approve KYC immediately (Partner can login & receive leads right away)
              </label>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">
                Create Partner
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-3">Partner</th>
                  <th className="p-3">Categories & Area</th>
                  <th className="p-3">KYC Status</th>
                  <th className="p-3">Wallet</th>
                  <th className="p-3">KYC Actions</th>
                  <th className="p-3">Wallet Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {partners.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{p.full_name}</div>
                      <div className="text-slate-500">{p.partner_code} • {p.mobile}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-medium">{p.category_names || "All"}</div>
                      <div className="text-slate-500 flex items-center gap-2">
                        <span>{p.service_area || p.address}</span>
                        <button
                          type="button"
                          onClick={() => handleSetPartnerHub(p.id, p.service_area)}
                          className="text-[10px] px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded border border-indigo-200 hover:bg-indigo-100"
                        >
                          Set Hub
                        </button>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded-full font-bold text-[11px] ${
                        p.kyc_status === "APPROVED" ? "bg-emerald-100 text-emerald-800" :
                        p.kyc_status === "REJECTED" ? "bg-rose-100 text-rose-800" :
                        "bg-amber-100 text-amber-800"
                      }`}>
                        {p.kyc_status}
                      </span>
                      <div className="text-[11px] text-slate-400 mt-1">{p.is_available ? "Online" : "Offline"}</div>
                    </td>
                    <td className="p-3 font-bold text-slate-900">₹{Number(p.wallet_balance || 0).toFixed(2)}</td>
                    <td className="p-3 space-x-1.5 whitespace-nowrap">
                      <button onClick={() => handleKyc(p.id, "APPROVED")} className="px-2.5 py-1 bg-emerald-600 text-white rounded font-semibold">Approve</button>
                      <button onClick={() => handleKyc(p.id, "REJECTED")} className="px-2.5 py-1 bg-rose-600 text-white rounded font-semibold">Reject</button>
                      <button onClick={() => handleKyc(p.id, "SUSPENDED")} className="px-2.5 py-1 bg-slate-600 text-white rounded font-semibold">Suspend</button>
                    </td>
                    <td className="p-3 space-x-1.5 whitespace-nowrap">
                      <button onClick={() => handleWalletAdjust(p.id, "RECHARGE")} className="px-2.5 py-1 bg-indigo-600 text-white rounded font-semibold">+ Recharge</button>
                      <button onClick={() => handleWalletAdjust(p.id, "REFUND")} className="px-2.5 py-1 bg-teal-600 text-white rounded font-semibold">+ Refund</button>
                      <button onClick={() => handleWalletAdjust(p.id, "ADJUSTMENT_DEBIT")} className="px-2.5 py-1 bg-amber-600 text-white rounded font-semibold">- Debit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: PHONE BOOKING, LEAD DISPATCH, GPS PIN & ADMIN OTP */}
      {tab === "bookings" && (
        <div className="space-y-6">
          <form onSubmit={handleCreatePhoneBooking} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-indigo-600" />
              Create Google Business Profile Phone Booking (Admin Manual Entry)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input placeholder="Customer Name *" required value={phoneForm.customer_name} onChange={(e) => setPhoneForm({ ...phoneForm, customer_name: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Customer Mobile (Hidden from Partner) *" required value={phoneForm.mobile} onChange={(e) => setPhoneForm({ ...phoneForm, mobile: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <select value={phoneForm.category_id} onChange={(e) => setPhoneForm({ ...phoneForm, category_id: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="">Select Service Category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              <input placeholder="Complete Address *" required value={phoneForm.address} onChange={(e) => setPhoneForm({ ...phoneForm, address: e.target.value })} className="border rounded-lg px-3 py-2 text-xs md:col-span-2" />
              <input type="date" value={phoneForm.booking_date} onChange={(e) => setPhoneForm({ ...phoneForm, booking_date: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Time Slot" value={phoneForm.time_slot} onChange={(e) => setPhoneForm({ ...phoneForm, time_slot: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Customer Problem" value={phoneForm.customer_problem} onChange={(e) => setPhoneForm({ ...phoneForm, customer_problem: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Admin Instructions for Partner" value={phoneForm.admin_instructions} onChange={(e) => setPhoneForm({ ...phoneForm, admin_instructions: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input
                list="omaa-hub-list"
                placeholder="Location / Hub (e.g. Noida, Indirapuram)"
                value={phoneForm.hub_area}
                onChange={(e) => setPhoneForm({ ...phoneForm, hub_area: e.target.value })}
                className="border rounded-lg px-3 py-2 text-xs"
              />
              <datalist id="omaa-hub-list">
                {Array.from(new Set(partners.map((p) => p.service_area).filter(Boolean))).map((area: any) => (
                  <option key={area} value={area} />
                ))}
              </datalist>
            </div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={phoneForm.auto_dispatch} onChange={(e) => setPhoneForm({ ...phoneForm, auto_dispatch: e.target.checked })} />
                Automatically geocode & dispatch lead wave to eligible partners
              </label>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">
                Create Phone Booking & Dispatch
              </button>
            </div>
          </form>

          <form onSubmit={handleCreatePartner} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-indigo-600" />
              Add New Partner (With KYC & Documents)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input placeholder="Partner Full Name *" required value={newPartner.full_name} onChange={(e) => setNewPartner({ ...newPartner, full_name: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="10-Digit Mobile *" required value={newPartner.mobile} onChange={(e) => setNewPartner({ ...newPartner, mobile: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Login Password *" required value={newPartner.password} onChange={(e) => setNewPartner({ ...newPartner, password: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Location / Hub (e.g. Noida) *" required value={newPartner.service_area} onChange={(e) => setNewPartner({ ...newPartner, service_area: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <select value={newPartner.category_id} onChange={(e) => setNewPartner({ ...newPartner, category_id: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="">Select Service Category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              <input placeholder="Experience (e.g. 3-5 Years)" value={newPartner.experience_years} onChange={(e) => setNewPartner({ ...newPartner, experience_years: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <select value={newPartner.doc_type} onChange={(e) => setNewPartner({ ...newPartner, doc_type: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="AADHAAR">Aadhaar Card</option>
                <option value="PAN">PAN Card</option>
                <option value="DL">Driving License</option>
                <option value="VOTER_ID">Voter ID</option>
              </select>
              <input placeholder="Document Number (Aadhaar / PAN)" value={newPartner.doc_number} onChange={(e) => setNewPartner({ ...newPartner, doc_number: e.target.value })} className="border rounded-lg px-3 py-2 text-xs md:col-span-2" />
            </div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={newPartner.auto_approve} onChange={(e) => setNewPartner({ ...newPartner, auto_approve: e.target.checked })} />
                Approve KYC immediately (Partner can login & receive leads right away)
              </label>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">
                Create Partner
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-3">Order & Source</th>
                  <th className="p-3">Customer (Admin Only Phone)</th>
                  <th className="p-3">Partner & Status</th>
                  <th className="p-3">Active Admin OTP</th>
                  <th className="p-3">Super Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3">
                      <div className="font-mono font-bold">#{b.order_id}</div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 font-semibold">{b.booking_source || "WEBSITE"}</span>
                    </td>
                    <td className="p-3">
                      <div className="font-bold">{b.customer_name}</div>
                      <div className="text-indigo-700 font-semibold">{b.mobile}</div>
                      <div className="text-slate-500 max-w-xs truncate">{b.address}</div>
                    </td>
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{b.job_status || "NEW"}</div>
                      <div className="text-slate-500">{b.partner_name ? `${b.partner_name} (${b.partner_code})` : `Unassigned (${b.pending_dispatches || 0} pending)`}</div>
                    </td>
                    <td className="p-3">
                      {b.active_otp ? (
                        <span className="font-mono text-base font-bold bg-emerald-100 text-emerald-900 px-2.5 py-1 rounded">
                          {b.active_otp}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="p-3 space-x-1.5 whitespace-nowrap">
                      {!b.assigned_partner_id && (
                        <>
                          <button
                            onClick={() => handleBookingAction({ action: "DISPATCH_AUTO", booking_id: b.id })}
                            className="px-2.5 py-1 bg-indigo-600 text-white rounded font-semibold"
                          >
                            Auto Dispatch
                          </button>
                          <button
                            onClick={() => {
                              const pid = window.prompt("Enter Partner ID for manual assignment:");
                              if (pid) handleBookingAction({ action: "DISPATCH_MANUAL", booking_id: b.id, partner_id: Number(pid) });
                            }}
                            className="px-2.5 py-1 bg-slate-700 text-white rounded font-semibold"
                          >
                            Manual Assign
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => {
                          const lat = window.prompt("Customer Latitude:", String(b.customer_lat || "28.6279"));
                          const lng = window.prompt("Customer Longitude:", String(b.customer_lng || "77.3649"));
                          if (lat && lng) handleBookingAction({ action: "FIX_GPS_PIN", booking_id: b.id, customer_lat: Number(lat), customer_lng: Number(lng) });
                        }}
                        className="px-2.5 py-1 bg-sky-600 text-white rounded font-semibold inline-flex items-center gap-1"
                      >
                        <MapPin className="w-3 h-3" /> Fix GPS
                      </button>
                      <button
                        onClick={() => handleBookingAction({ action: "GENERATE_JOB_OTP", booking_id: b.id })}
                        className="px-2.5 py-1 bg-emerald-600 text-white rounded font-semibold inline-flex items-center gap-1"
                        title="Only available after Partner passes Live Selfie + GPS + Face Verification"
                      >
                        <KeyRound className="w-3 h-3" /> Generate OTP
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: ESTIMATE APPROVALS */}
      {tab === "estimates" && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase">
              <tr>
                <th className="p-3">Order / Partner</th>
                <th className="p-3">Customer (Call for Approval)</th>
                <th className="p-3">Central Rate Card Items</th>
                <th className="p-3">Total</th>
                <th className="p-3">Status</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {estimates.map((e) => (
                <tr key={e.id}>
                  <td className="p-3">
                    <div className="font-bold">#{e.order_id} (v{e.version_no})</div>
                    <div className="text-slate-500">{e.partner_name}</div>
                  </td>
                  <td className="p-3">
                    <div className="font-bold">{e.customer_name}</div>
                    <a href={`tel:${e.customer_mobile}`} className="text-indigo-600 font-semibold">{e.customer_mobile}</a>
                  </td>
                  <td className="p-3">
                    {(e.items || []).map((it: any) => (
                      <div key={it.id}>{it.item_name} × {it.quantity} — ₹{Number(it.line_total).toFixed(0)}</div>
                    ))}
                  </td>
                  <td className="p-3 font-bold text-slate-900">₹{Number(e.total_amount).toFixed(2)}</td>
                  <td className="p-3 font-bold">{e.status}</td>
                  <td className="p-3 space-x-1.5 whitespace-nowrap">
                    {e.status === "SUBMITTED" && (
                      <>
                        <button onClick={() => handleEstimateDecision(e.id, "APPROVED")} className="px-2.5 py-1 bg-emerald-600 text-white rounded font-semibold inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button onClick={() => handleEstimateDecision(e.id, "REJECTED")} className="px-2.5 py-1 bg-rose-600 text-white rounded font-semibold inline-flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: PAYMENTS */}
      {tab === "payments" && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase">
              <tr>
                <th className="p-3">Invoice / Order</th>
                <th className="p-3">Partner</th>
                <th className="p-3">Mode & Ref</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Verification</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-mono font-bold">{p.invoice_number} (#{p.order_id})</td>
                  <td className="p-3">{p.partner_name} ({p.partner_code})</td>
                  <td className="p-3">{p.payment_mode} {p.transaction_ref ? `• ${p.transaction_ref}` : ""}</td>
                  <td className="p-3 font-bold">₹{Number(p.amount).toFixed(2)}</td>
                  <td className="p-3 font-bold">{p.admin_verification_status}</td>
                  <td className="p-3 space-x-1.5">
                    <button onClick={() => handlePaymentVerify(p.id, "VERIFIED")} className="px-2.5 py-1 bg-emerald-600 text-white rounded font-semibold">Verify</button>
                    <button onClick={() => handlePaymentVerify(p.id, "DISPUTED")} className="px-2.5 py-1 bg-rose-600 text-white rounded font-semibold">Dispute</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 6: SELFIE & LIVENESS AUDIT */}
      {tab === "selfies" && overview && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase">
              <tr>
                <th className="p-3">Order & Partner</th>
                <th className="p-3">GPS Distance</th>
                <th className="p-3">Face Match</th>
                <th className="p-3">Liveness</th>
                <th className="p-3">Result</th>
                <th className="p-3">Captured At</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(overview.selfie_verifications || []).map((s: any) => (
                <tr key={s.id}>
                  <td className="p-3 font-bold">#{s.order_id} • {s.partner_name}</td>
                  <td className="p-3">{Math.round(Number(s.distance_meters))}m / {s.allowed_radius_meters}m</td>
                  <td className="p-3">{s.face_matched ? "PASS" : "FAIL"} ({s.face_match_score}%)</td>
                  <td className="p-3">{s.liveness_passed ? "PASS" : "FAIL"} ({s.liveness_score}%)</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded font-bold ${s.status === "PASSED" ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"}`}>
                      {s.status}
                    </span>
                    {s.failure_reason && <div className="text-rose-600 text-[11px] mt-1">{s.failure_reason}</div>}
                  </td>
                  <td className="p-3 text-slate-500">{new Date(s.captured_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 7: COMMISSION RULES */}
      {tab === "commissions" && (
        <div className="space-y-6">
          <form onSubmit={handleSaveCommission} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-bold text-slate-900">Configure Global / Category-Wise Commission Rule</h2>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              <select value={commForm.category_id} onChange={(e) => setCommForm({ ...commForm, category_id: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="">Global Default (All Categories)</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              <select value={commForm.stage} onChange={(e) => setCommForm({ ...commForm, stage: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="LEAD_ACCEPTANCE">Lead Acceptance Commission</option>
                <option value="JOB_COMPLETION">Service Completion Commission</option>
              </select>
              <select value={commForm.model} onChange={(e) => setCommForm({ ...commForm, model: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="FIXED">Fixed Amount (₹)</option>
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_PLUS_PERCENTAGE">Fixed + Percentage</option>
              </select>
              <input type="number" step="0.01" placeholder="Fixed Amount ₹" value={commForm.fixed_amount} onChange={(e) => setCommForm({ ...commForm, fixed_amount: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input type="number" step="0.01" placeholder="Percentage %" value={commForm.percentage_rate} onChange={(e) => setCommForm({ ...commForm, percentage_rate: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">
              Save Commission Rule
            </button>
          </form>

          <form onSubmit={handleCreatePartner} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-indigo-600" />
              Add New Partner (With KYC & Documents)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input placeholder="Partner Full Name *" required value={newPartner.full_name} onChange={(e) => setNewPartner({ ...newPartner, full_name: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="10-Digit Mobile *" required value={newPartner.mobile} onChange={(e) => setNewPartner({ ...newPartner, mobile: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Login Password *" required value={newPartner.password} onChange={(e) => setNewPartner({ ...newPartner, password: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <input placeholder="Location / Hub (e.g. Noida) *" required value={newPartner.service_area} onChange={(e) => setNewPartner({ ...newPartner, service_area: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <select value={newPartner.category_id} onChange={(e) => setNewPartner({ ...newPartner, category_id: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="">Select Service Category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
              <input placeholder="Experience (e.g. 3-5 Years)" value={newPartner.experience_years} onChange={(e) => setNewPartner({ ...newPartner, experience_years: e.target.value })} className="border rounded-lg px-3 py-2 text-xs" />
              <select value={newPartner.doc_type} onChange={(e) => setNewPartner({ ...newPartner, doc_type: e.target.value })} className="border rounded-lg px-3 py-2 text-xs">
                <option value="AADHAAR">Aadhaar Card</option>
                <option value="PAN">PAN Card</option>
                <option value="DL">Driving License</option>
                <option value="VOTER_ID">Voter ID</option>
              </select>
              <input placeholder="Document Number (Aadhaar / PAN)" value={newPartner.doc_number} onChange={(e) => setNewPartner({ ...newPartner, doc_number: e.target.value })} className="border rounded-lg px-3 py-2 text-xs md:col-span-2" />
            </div>
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <input type="checkbox" checked={newPartner.auto_approve} onChange={(e) => setNewPartner({ ...newPartner, auto_approve: e.target.checked })} />
                Approve KYC immediately (Partner can login & receive leads right away)
              </label>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold">
                Create Partner
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 uppercase">
                <tr>
                  <th className="p-3">Scope</th>
                  <th className="p-3">Stage</th>
                  <th className="p-3">Model</th>
                  <th className="p-3">Fixed (₹)</th>
                  <th className="p-3">Percentage (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {commissionRules.map((r) => (
                  <tr key={r.id}>
                    <td className="p-3 font-bold">{r.category_title || "Global Default"}</td>
                    <td className="p-3">{r.stage}</td>
                    <td className="p-3">{r.model}</td>
                    <td className="p-3">₹{Number(r.fixed_amount).toFixed(2)}</td>
                    <td className="p-3">{Number(r.percentage_rate).toFixed(2)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 8: SUPER ADMIN SYSTEM SETTINGS (GPS, TIMERS, WARRANTY, WALLET, GOOGLE REVIEW QR) */}
      {tab === "settings" && settings && (
        <form onSubmit={handleSaveSettings} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <QrCode className="w-4 h-4 text-indigo-600" />
            Super Admin System Controls (All Limits, Timers, Warranty & Official Review QR)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Lead Batch Size (2–3 Partners)</label>
              <input type="number" value={settings.lead_batch_size} onChange={(e) => setSettings({ ...settings, lead_batch_size: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Acceptance Timer (Seconds, 60–180)</label>
              <input type="number" value={settings.lead_accept_timeout_sec} onChange={(e) => setSettings({ ...settings, lead_accept_timeout_sec: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">GPS Verification Radius (Meters)</label>
              <input type="number" value={settings.gps_verification_radius_m} onChange={(e) => setSettings({ ...settings, gps_verification_radius_m: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Admin OTP Expiry (Minutes)</label>
              <input type="number" value={settings.otp_expiry_minutes} onChange={(e) => setSettings({ ...settings, otp_expiry_minutes: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Service / Repair Warranty (Default 45 Days)</label>
              <input type="number" value={settings.default_service_warranty_days} onChange={(e) => setSettings({ ...settings, default_service_warranty_days: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Spare Parts Warranty (Default 90 Days)</label>
              <input type="number" value={settings.default_parts_warranty_days} onChange={(e) => setSettings({ ...settings, default_parts_warranty_days: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Minimum Wallet Balance (₹)</label>
              <input type="number" value={settings.default_min_wallet_balance} onChange={(e) => setSettings({ ...settings, default_min_wallet_balance: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Max Negative Wallet Limit (₹)</label>
              <input type="number" value={settings.max_negative_wallet_limit} onChange={(e) => setSettings({ ...settings, max_negative_wallet_limit: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Lead Popup Visit Charge (₹)</label>
              <input type="number" value={settings.visit_charge ?? 149} onChange={(e) => setSettings({ ...settings, visit_charge: Number(e.target.value) })} className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input type="checkbox" checked={Boolean(settings.allow_negative_wallet_balance)} onChange={(e) => setSettings({ ...settings, allow_negative_wallet_balance: e.target.checked })} />
                Allow Negative Wallet Balance
              </label>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">OMAA Official Google Review QR Image URL</label>
              <input value={settings.google_review_qr_url || ""} onChange={(e) => setSettings({ ...settings, google_review_qr_url: e.target.value })} placeholder="https://.../omaa-google-review-qr.png" className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">OMAA Google Review Page URL</label>
              <input value={settings.google_review_page_url || ""} onChange={(e) => setSettings({ ...settings, google_review_page_url: e.target.value })} placeholder="https://g.page/r/..." className="w-full border rounded-lg px-3 py-2 text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Geocoding Provider</label>
              <select value={settings.provider_geocoding} onChange={(e) => setSettings({ ...settings, provider_geocoding: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-xs">
                <option value="MOCK">MOCK (Local Test Mode)</option>
                <option value="GOOGLE">Google Maps API</option>
                <option value="NOMINATIM">OpenStreetMap Nominatim</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Face & Liveness Provider</label>
              <select value={settings.provider_face_liveness} onChange={(e) => setSettings({ ...settings, provider_face_liveness: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-xs">
                <option value="MOCK">MOCK (Local Test Mode)</option>
                <option value="AWS_REKOGNITION">AWS Rekognition</option>
                <option value="FACEPP">Face++ API</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Push Notification Provider</label>
              <select value={settings.provider_push} onChange={(e) => setSettings({ ...settings, provider_push: e.target.value })} className="w-full border rounded-lg px-3 py-2 text-xs">
                <option value="MOCK">MOCK (Local Test Mode)</option>
                <option value="FCM">Firebase Cloud Messaging (FCM)</option>
              </select>
            </div>
          </div>

          <button type="submit" className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg text-xs font-bold">
            Save All Super Admin Settings
          </button>
        </form>
      )}

      {tab === "locations" && <LocationHierarchyTab onNotify={notify} />}
      {tab === "availability" && (
        <AvailabilityTab
          categories={categories}
          bookings={bookings}
          onNotify={notify}
          onRefresh={loadAll}
        />
      )}
    </div>
  );
}
