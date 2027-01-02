"use client";

import { useCallback, useEffect, useState } from "react";

interface ServiceCategory {
  id: string;
  name: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

interface TechnicianItem {
  id: string;
  name: string;
  phone: string;
  categoryName: string;
  mandal: string;
  villageArea: string;
  experience: string;
  imageUrl?: string;
  notes: string;
  status: "PENDING" | "ACTIVE" | "PAUSED";
  expireAt: string | null;
  createdAt: string;
}

const inputClass =
  "w-full rounded-lg border border-[#313131] bg-[#1F1F1F] px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 outline-none focus:border-neutral-500";

export default function AdminTechniciansTab({
  api,
  mandals,
  uploadImage,
}: {
  api: (path: string, opts?: RequestInit) => Promise<any>;
  mandals: string[];
  uploadImage: (file: File) => Promise<string>;
}) {
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  // Category form
  const [catName, setCatName] = useState("");
  const [catIcon, setCatIcon] = useState("🛠️");

  // Manual Add / Edit Technician form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [mandal, setMandal] = useState(mandals[0] || "");
  const [villageArea, setVillageArea] = useState("");
  const [experience, setExperience] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "PAUSED" | "PENDING">("ACTIVE");
  const [durationMode, setDurationMode] = useState<"none" | "days" | "date">("days");
  const [durationDays, setDurationDays] = useState(30);
  const [endDate, setEndDate] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cData, tData] = await Promise.all([
        api("/admin/service-categories"),
        api("/admin/technicians"),
      ]);
      const cats: ServiceCategory[] = cData.categories || [];
      setCategories(cats);
      setTechnicians(tData.technicians || []);
      setCategoryName((prev) => prev || cats[0]?.name || "");
      setMandal((prev) => prev || mandals[0] || "");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to load technicians");
    } finally {
      setLoading(false);
    }
  }, [api, mandals]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function resetTechForm() {
    setEditingId(null);
    setName("");
    setPhone("");
    setCategoryName(categories[0]?.name || "");
    setMandal(mandals[0] || "");
    setVillageArea("");
    setExperience("");
    setImageUrl("");
    setImageFile(null);
    setNotes("");
    setStatus("ACTIVE");
    setDurationMode("days");
    setDurationDays(30);
    setEndDate("");
  }

  function startEdit(t: TechnicianItem) {
    setEditingId(t.id);
    setName(t.name);
    setPhone(t.phone);
    setCategoryName(t.categoryName);
    setMandal(t.mandal);
    setVillageArea(t.villageArea);
    setExperience(t.experience);
    setImageUrl(t.imageUrl || "");
    setImageFile(null);
    setNotes(t.notes);
    setStatus(t.status);
    if (t.expireAt) {
      const dt = new Date(t.expireAt);
      if (!Number.isNaN(dt.getTime())) {
        setDurationMode("date");
        setEndDate(dt.toISOString().slice(0, 10));
      } else {
        setDurationMode("none");
        setEndDate("");
      }
    } else {
      setDurationMode("none");
      setEndDate("");
    }
    setMsg("");
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function addCategory() {
    if (!catName.trim()) return;
    setMsg("");
    try {
      await api("/admin/service-categories", {
        method: "POST",
        body: JSON.stringify({
          name: catName.trim(),
          icon: catIcon.trim() || "🛠️",
          sortOrder: categories.length + 1,
        }),
      });
      setCatName("");
      setCatIcon("🛠️");
      setMsg("Category added.");
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to add category");
    }
  }

  async function saveTechnician() {
    setMsg("");
    if (!name.trim() || !phone.trim() || !categoryName || !mandal || !villageArea.trim()) {
      setMsg("Name, phone, category, mandal, and village/area are required.");
      return;
    }
    if (durationMode === "date" && !endDate) {
      setMsg("Please pick an expiry date.");
      return;
    }
    try {
      const finalImageUrl = imageFile ? await uploadImage(imageFile) : imageUrl.trim();
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        categoryName,
        mandal,
        villageArea: villageArea.trim(),
        experience: experience.trim(),
        imageUrl: finalImageUrl,
        notes: notes.trim(),
        status,
        durationDays: durationMode === "days" ? durationDays : null,
        expireAt: durationMode === "date" ? endDate : null,
      };
      if (editingId) {
        await api(`/admin/technicians/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setMsg("Technician updated.");
      } else {
        await api("/admin/technicians", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setMsg("Technician added.");
      }
      resetTechForm();
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to save technician");
    }
  }

  async function approveTechnician(t: TechnicianItem, days: number) {
    setMsg("");
    try {
      await api(`/admin/technicians/${t.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          extendDays: days,
        }),
      });
      setMsg(`${t.name} approved for ${days} days.`);
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Approve failed");
    }
  }

  const pendingList = technicians.filter((t) => t.status === "PENDING");
  const activeAndPaused = technicians.filter((t) => t.status !== "PENDING");

  return (
    <div className="flex flex-col gap-6">
      {/* Top Info & Public Link */}
      <div className="rounded-2xl bg-[#181818] border border-[#272727] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">
            Local Technicians &amp; Services
          </h2>
          <p className="text-xs text-neutral-400">
            Promo poster click URL:{" "}
            <code className="text-amber-300">https://news.navanidhi.org/technicians</code>
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/technicians"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-white"
          >
            Open /technicians ↗
          </a>
          <a
            href="/technicians/join"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-amber-300"
          >
            Open /technicians/join ↗
          </a>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-4 py-2.5 text-xs font-semibold text-emerald-400">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Manual Add / Edit Technician + Manage Categories */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">
                {editingId ? "Edit Technician" : "Add Technician Manually"}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetTechForm}
                  className="px-2.5 py-1 rounded-lg bg-[#272727] border border-[#313131] text-xs font-semibold text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Technician Full Name"
              className={inputClass}
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Mobile Number (10 digits)"
              className={inputClass}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                className={inputClass}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.icon} {cat.name}
                  </option>
                ))}
              </select>
              <select
                value={mandal}
                onChange={(e) => setMandal(e.target.value)}
                className={inputClass}
              >
                {mandals.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={villageArea}
              onChange={(e) => setVillageArea(e.target.value)}
              placeholder="Village / Area / Landmark"
              className={inputClass}
            />
            <input
              type="text"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="Experience (e.g., 5 yrs)"
              className={inputClass}
            />
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-neutral-300">
                Photo Upload (optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-neutral-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#3b3b3b] file:bg-[#2a2a2a] file:text-xs file:font-semibold file:text-white hover:file:bg-[#333333] cursor-pointer"
              />
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Or paste image URL (optional)"
                className={inputClass}
              />
            </div>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Short note (optional)"
              className={inputClass}
            />

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-neutral-300">
                Listing Validity / Auto-Close
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: "No Expiry", mode: "none" as const, days: 0 },
                  { label: "30 Days", mode: "days" as const, days: 30 },
                  { label: "90 Days", mode: "days" as const, days: 90 },
                  { label: "1 Year", mode: "days" as const, days: 365 },
                  { label: "End Date", mode: "date" as const, days: 0 },
                ].map((opt) => {
                  const selected =
                    opt.mode === "none"
                      ? durationMode === "none"
                      : opt.mode === "date"
                        ? durationMode === "date"
                        : durationMode === "days" && durationDays === opt.days;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setDurationMode(opt.mode);
                        if (opt.mode === "days") setDurationDays(opt.days);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        selected
                          ? "bg-[#DC2626] border-[#DC2626] text-white"
                          : "bg-[#1F1F1F] border-[#313131] text-neutral-300 hover:bg-[#272727]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {durationMode === "date" && (
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={inputClass}
                />
              )}
            </div>

            <button
              type="button"
              onClick={saveTechnician}
              className="w-full py-2.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold cursor-pointer"
            >
              {editingId ? "Save Changes" : "Add Technician"}
            </button>
          </div>

          {/* Manage Dynamic Categories */}
          <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-3.5">
            <h3 className="text-sm font-semibold text-white">
              Manage Categories ({categories.length})
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value)}
                placeholder="🔧"
                className="w-16 rounded-lg border border-[#313131] bg-[#1F1F1F] px-2 py-2 text-center text-sm text-white outline-none"
              />
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="New category name (Telugu/English)"
                className={inputClass}
              />
              <button
                type="button"
                onClick={addCategory}
                className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-black text-xs font-bold shrink-0 cursor-pointer"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2 max-h-60 overflow-y-auto pt-1">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs ${
                    cat.isActive
                      ? "bg-[#1F1F1F] border-[#313131] text-white"
                      : "bg-[#111] border-[#272727] text-neutral-500 line-through"
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span className="font-semibold">{cat.name}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/admin/service-categories/${cat.id}`, {
                        method: "PATCH",
                        body: JSON.stringify({ isActive: !cat.isActive }),
                      });
                      await loadData();
                    }}
                    title={cat.isActive ? "Hide category" : "Show category"}
                    className="ml-1 text-[10px] text-sky-400 hover:underline cursor-pointer"
                  >
                    {cat.isActive ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/admin/service-categories/${cat.id}`, {
                        method: "DELETE",
                      });
                      await loadData();
                    }}
                    className="text-[10px] text-red-400 hover:underline cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Pending Requests + Active / Paused / Expired */}
        <div className="xl:col-span-7 flex flex-col gap-6">
          {/* Pending Join Requests */}
          <div className="rounded-2xl bg-[#181818] border border-amber-500/30 p-6 flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-amber-300">
              Pending Technician Requests ({pendingList.length})
            </h3>
            {loading ? (
              <p className="text-xs text-neutral-400">Loading...</p>
            ) : pendingList.length === 0 ? (
              <p className="text-xs text-neutral-400">No pending requests.</p>
            ) : (
              pendingList.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl bg-[#1F1F1F] border border-[#313131] p-3.5 flex flex-wrap justify-between items-center gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white">
                      {t.name} • <span className="text-amber-300">{t.categoryName}</span>
                    </div>
                    <div className="text-xs text-neutral-400">
                      📞 {t.phone} • 📍 {t.villageArea}, {t.mandal}
                      {t.experience ? ` • ${t.experience}` : ""}
                    </div>
                    {t.notes && (
                      <div className="text-[11px] text-neutral-500 mt-0.5">{t.notes}</div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => approveTechnician(t, 30)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Approve 30d
                    </button>
                    <button
                      type="button"
                      onClick={() => approveTechnician(t, 90)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      90d
                    </button>
                    <button
                      type="button"
                      onClick={() => approveTechnician(t, 365)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      1yr
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/admin/technicians/${t.id}`, { method: "DELETE" });
                        await loadData();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Active & Paused Technicians */}
          <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-white">
              Active &amp; Paused Technicians ({activeAndPaused.length})
            </h3>
            {loading ? (
              <p className="text-xs text-neutral-400">Loading...</p>
            ) : activeAndPaused.length === 0 ? (
              <p className="text-xs text-neutral-400">No technicians registered yet.</p>
            ) : (
              activeAndPaused.map((t) => {
                const expMs = t.expireAt ? new Date(t.expireAt).getTime() : null;
                const isExpired = expMs !== null && !Number.isNaN(expMs) && expMs <= Date.now();
                const daysLeft =
                  expMs !== null && !Number.isNaN(expMs)
                    ? Math.max(0, Math.ceil((expMs - Date.now()) / 86400000))
                    : null;
                return (
                  <div
                    key={t.id}
                    className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-3.5 flex flex-wrap justify-between items-center gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">
                        {t.name} • <span className="text-amber-300">{t.categoryName}</span>
                      </div>
                      <div className="text-xs text-neutral-400 flex flex-wrap items-center gap-x-1.5">
                        <span>
                          📞 {t.phone} • 📍 {t.villageArea}, {t.mandal} •
                        </span>
                        {isExpired ? (
                          <span className="text-red-400 font-semibold">Expired</span>
                        ) : (
                          <span
                            className={
                              t.status === "ACTIVE" ? "text-emerald-400" : "text-neutral-500"
                            }
                          >
                            {t.status === "ACTIVE" ? "Active" : "Paused"}
                          </span>
                        )}
                        {expMs !== null && !Number.isNaN(expMs) ? (
                          <span className={isExpired ? "text-red-400" : daysLeft !== null && daysLeft <= 3 ? "text-amber-400" : "text-neutral-400"}>
                            • {new Date(expMs).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                            {!isExpired && daysLeft !== null ? ` (${daysLeft}d left)` : ""}
                          </span>
                        ) : (
                          <span className="text-neutral-500">• No Expiry</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(t)}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-xs font-semibold text-sky-300 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => approveTechnician(t, 30)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-amber-300 cursor-pointer"
                      >
                        +30d
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/technicians/${t.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({
                              status: t.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
                            }),
                          });
                          await loadData();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-white cursor-pointer"
                      >
                        {t.status === "ACTIVE" ? "Pause" : "Enable"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/technicians/${t.id}`, { method: "DELETE" });
                          await loadData();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
