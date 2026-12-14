"use client";

import { useEffect, useState } from "react";
import { MapPin, Plus, Save } from "lucide-react";

type Mode = "ALL" | "MANUAL";

export default function LocationHierarchyTab({ onNotify }: { onNotify: (msg: string) => void }) {
  const [parentLocations, setParentLocations] = useState<any[]>([]);
  const [selectedParentId, setSelectedParentId] = useState<string>("");
  const [grouped, setGrouped] = useState<{ areas: any[]; societies: any[]; avenues: any[] }>({
    areas: [],
    societies: [],
    avenues: [],
  });
  const [allDescendants, setAllDescendants] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);

  const [config, setConfig] = useState<any>({
    areas_mode: "ALL",
    selected_area_ids: [],
    societies_mode: "ALL",
    selected_society_ids: [],
    avenues_mode: "ALL",
    selected_avenue_ids: [],
    categories_mode: "ALL",
    selected_category_ids: [],
    services_mode: "ALL",
    selected_service_ids: [],
  });

  const [newChild, setNewChild] = useState({
    parent_id: "",
    title: "",
    location_type: "sector",
  });

  const loadHierarchy = async (parentId?: string) => {
    const url = parentId
      ? `/api/admin/location-hierarchy?parent_id=${parentId}`
      : "/api/admin/location-hierarchy";
    const res = await fetch(url).then((r) => r.json());
    if (!res.success) return onNotify(res.error || "Failed to load hierarchy");
    setParentLocations(res.parent_locations || []);
    setCategories(res.categories || []);
    setServices(res.services || []);
    if (parentId) {
      setGrouped(res.grouped || { areas: [], societies: [], avenues: [] });
      setAllDescendants(res.descendants || []);
      if (res.config) setConfig(res.config);
      setNewChild((prev) => ({ ...prev, parent_id: prev.parent_id || parentId }));
    }
  };

  useEffect(() => {
    loadHierarchy();
  }, []);

  const handleSelectParent = (id: string) => {
    setSelectedParentId(id);
    setNewChild({ parent_id: id, title: "", location_type: "sector" });
    if (id) loadHierarchy(id);
  };

  const toggleId = (field: string, id: number) => {
    setConfig((prev: any) => {
      const list: number[] = prev[field] || [];
      return {
        ...prev,
        [field]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
      };
    });
  };

  const handleSaveConfig = async () => {
    if (!selectedParentId) return onNotify("Please select a Parent Location first.");
    const res = await fetch("/api/admin/location-hierarchy", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...config, parent_location_id: Number(selectedParentId) }),
    }).then((r) => r.json());
    onNotify(res.success ? res.message : res.error);
  };

  const handleAddChild = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetParent = newChild.parent_id || selectedParentId;
    if (!targetParent || !newChild.title.trim()) {
      return onNotify("Select parent node and enter child location name.");
    }
    const res = await fetch("/api/admin/location-hierarchy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        parent_id: Number(targetParent),
        title: newChild.title.trim(),
        location_type: newChild.location_type,
      }),
    }).then((r) => r.json());
    onNotify(res.success ? res.message : res.error);
    if (res.success) {
      setNewChild((prev) => ({ ...prev, title: "" }));
      loadHierarchy(selectedParentId);
    }
  };

  const renderGroup = (
    title: string,
    modeKey: string,
    idsKey: string,
    items: any[],
    labelKey = "title"
  ) => {
    const mode: Mode = config[modeKey] || "ALL";
    const selected: number[] = config[idsKey] || [];

    return (
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wide">{title}</h3>
            <p className="text-[11px] text-slate-500">
              {mode === "ALL"
                ? `ALL Mode: Automatically includes all ${items.length} active records`
                : `MANUAL Mode: ${selected.length} of ${items.length} selected`}
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-xs font-semibold">
            <button
              type="button"
              onClick={() => setConfig({ ...config, [modeKey]: "ALL" })}
              className={`px-3 py-1.5 ${mode === "ALL" ? "bg-[#2E3192] text-white" : "bg-white text-slate-600"}`}
            >
              ALL
            </button>
            <button
              type="button"
              onClick={() => setConfig({ ...config, [modeKey]: "MANUAL" })}
              className={`px-3 py-1.5 ${mode === "MANUAL" ? "bg-[#2E3192] text-white" : "bg-white text-slate-600"}`}
            >
              MANUAL
            </button>
          </div>
        </div>

        {mode === "MANUAL" && (
          <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-2 border-t">
            {items.length === 0 ? (
              <p className="text-xs text-slate-400 col-span-full">No active records found under this parent.</p>
            ) : (
              items.map((item) => (
                <label
                  key={item.id}
                  className="flex items-center gap-2 text-xs text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(Number(item.id))}
                    onChange={() => toggleId(idsKey, Number(item.id))}
                  />
                  <span className="truncate">{item[labelKey]}</span>
                </label>
              ))
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-end justify-between gap-4">
        <div className="flex-1 min-w-[260px]">
          <label className="block text-xs font-bold text-slate-700 mb-1.5">
            Select Parent Location (Level 1 — Recursive Descendants Auto-Fetch)
          </label>
          <select
            value={selectedParentId}
            onChange={(e) => handleSelectParent(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium"
          >
            <option value="">-- Choose Parent Location (e.g. Noida) --</option>
            {parentLocations.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title} (#{p.id})
              </option>
            ))}
          </select>
        </div>
        {selectedParentId && (
          <button
            type="button"
            onClick={handleSaveConfig}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
          >
            <Save className="w-4 h-4" />
            Save ALL / MANUAL Selection
          </button>
        )}
      </div>

      {selectedParentId && (
        <>
          <form onSubmit={handleAddChild} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <h3 className="font-bold text-slate-900 text-xs flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#2E3192]" />
              Add Child Location at Any Level (Parent → Sector → Society → Avenue)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                value={newChild.parent_id}
                onChange={(e) => setNewChild({ ...newChild, parent_id: e.target.value })}
                className="border rounded-lg px-3 py-2 text-xs"
              >
                <option value={selectedParentId}>Direct under Selected Parent (#{selectedParentId})</option>
                {allDescendants.map((d) => (
                  <option key={d.id} value={d.id}>
                    {"— ".repeat(Math.min(d.depth, 4))}
                    {d.title} ({d.page_type})
                  </option>
                ))}
              </select>
              <select
                value={newChild.location_type}
                onChange={(e) => setNewChild({ ...newChild, location_type: e.target.value })}
                className="border rounded-lg px-3 py-2 text-xs"
              >
                <option value="sector">Level 2: Sector / Area / Locality</option>
                <option value="society">Level 3: Society</option>
                <option value="avenue">Level 4: Avenue / Building / Block</option>
              </select>
              <input
                placeholder="Location Name (e.g. Sector 62, 1st Avenue)"
                value={newChild.title}
                onChange={(e) => setNewChild({ ...newChild, title: e.target.value })}
                className="border rounded-lg px-3 py-2 text-xs"
                required
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#2E3192] text-white rounded-lg text-xs font-semibold"
              >
                <Plus className="w-4 h-4" />
                Add Child Location
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {renderGroup("1. Child Areas / Sectors / Localities (Level 2)", "areas_mode", "selected_area_ids", grouped.areas)}
            {renderGroup("2. Child Societies (Level 3)", "societies_mode", "selected_society_ids", grouped.societies)}
            {renderGroup("3. Child Avenues / Buildings / Blocks (Level 4)", "avenues_mode", "selected_avenue_ids", grouped.avenues)}
            {renderGroup("4. Service Categories", "categories_mode", "selected_category_ids", categories)}
            {renderGroup("5. Specific Services", "services_mode", "selected_service_ids", services)}
          </div>
        </>
      )}
    </div>
  );
}
