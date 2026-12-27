"use client";

import { useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Send } from "lucide-react";

export default function AvailabilityTab({
  categories,
  bookings,
  onNotify,
  onRefresh,
}: {
  categories: any[];
  bookings: any[];
  onNotify: (msg: string) => void;
  onRefresh: () => void;
}) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [locationFilter, setLocationFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [partners, setPartners] = useState<any[]>([]);
  const [assignBookingId, setAssignBookingId] = useState("");

  const load = async () => {
    const qs = new URLSearchParams({ month });
    if (locationFilter.trim()) qs.set("location", locationFilter.trim());
    if (categoryFilter) qs.set("category_id", categoryFilter);
    const res = await fetch(`/api/admin/partner-ops/availability?${qs.toString()}`).then((r) => r.json());
    if (res.success) setPartners(res.partners || []);
  };

  useEffect(() => {
    load();
  }, [month, categoryFilter]);

  const [yr, mo] = month.split("-").map(Number);
  const daysInMonth = new Date(yr, mo, 0).getDate();
  const unassignedBookings = (bookings || []).filter((b) => !b.assigned_partner_id && b.job_status !== "CANCELLED");

  const handleAssignJob = async (partnerId: number) => {
    if (!assignBookingId) {
      return onNotify("Please select an unassigned booking first.");
    }
    const res = await fetch("/api/admin/partner-ops/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "DISPATCH_MANUAL",
        booking_id: Number(assignBookingId),
        partner_id: partnerId,
      }),
    }).then((r) => r.json());
    onNotify(res.success ? "Job dispatched to partner!" : res.error);
    if (res.success) {
      setAssignBookingId("");
      onRefresh();
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Month</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Check Specific Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Filter by Location / Hub</label>
          <div className="flex gap-1.5">
            <input
              placeholder="e.g. Noida, Indirapuram"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="w-full border rounded-lg px-3 py-2 text-xs"
            />
            <button type="button" onClick={load} className="px-3 py-2 bg-[#2E3192] text-white rounded-lg text-xs font-semibold">
              Go
            </button>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Filter by Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full border rounded-lg px-3 py-2 text-xs"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs font-semibold">
          <span className="text-emerald-600">● Green: Available</span>
          <span className="text-rose-600">● Red: Unavailable</span>
          <span className="text-slate-400">● Grey: Not Marked</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={assignBookingId}
            onChange={(e) => setAssignBookingId(e.target.value)}
            className="border rounded-lg px-3 py-1.5 text-xs min-w-[240px]"
          >
            <option value="">Select Unassigned Job to Assign...</option>
            {unassignedBookings.map((b) => (
              <option key={b.id} value={b.id}>
                #{b.order_id} • {b.category} • {b.customer_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-3">
        {partners.map((p) => {
          const dayInfo = p.dates?.[selectedDate];
          return (
            <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[#2E3192]" />
                    {p.full_name} ({p.partner_code})
                  </div>
                  <div className="text-xs text-slate-500">
                    Hub: {p.service_area || "N/A"} • Categories: {p.category_names}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {p.submitted_at ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Submitted
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">
                      Not Submitted
                    </span>
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 text-[11px] font-bold">
                    {selectedDate}: {dayInfo?.status || "NOT MARKED"}
                  </span>
                  {assignBookingId && (
                    <button
                      type="button"
                      onClick={() => handleAssignJob(p.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2E3192] text-white rounded-lg text-xs font-semibold"
                    >
                      <Send className="w-3 h-3" />
                      Assign Job
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-11 sm:grid-cols-16 md:grid-cols-31 gap-1">
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dStr = `${month}-${String(idx + 1).padStart(2, "0")}`;
                  const d = p.dates?.[dStr];
                  const cls =
                    d?.status === "AVAILABLE"
                      ? "bg-emerald-500 text-white"
                      : d?.status === "UNAVAILABLE"
                      ? "bg-rose-500 text-white"
                      : "bg-slate-200 text-slate-600";
                  return (
                    <button
                      key={dStr}
                      type="button"
                      onClick={() => setSelectedDate(dStr)}
                      title={`${dStr}: ${d?.status || "Not Marked"}`}
                      className={`h-7 rounded text-[10px] font-bold ${cls} ${
                        selectedDate === dStr ? "ring-2 ring-[#2E3192]" : ""
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {partners.length === 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
            No approved partners match the selected filters.
          </div>
        )}
      </div>
    </div>
  );
}
