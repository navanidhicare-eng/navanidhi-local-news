"use client";

import { useCallback, useEffect, useState } from "react";

interface RentalCategory {
  id: string;
  name: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

interface RentalItem {
  id: string;
  title: string;
  ownerName: string;
  phone: string;
  categoryName: string;
  mandal: string;
  villageArea: string;
  rentAmount: string;
  imageUrl: string;
  description: string;
  status: "PENDING" | "ACTIVE" | "PAUSED";
  expireAt: string | null;
  createdAt: string;
}

const inputClass =
  "w-full rounded-lg border border-[#313131] bg-[#1F1F1F] px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 outline-none focus:border-neutral-500";

export default function AdminRentalsTab({
  api,
  mandals,
  uploadImage,
}: {
  api: (path: string, opts?: RequestInit) => Promise<any>;
  mandals: string[];
  uploadImage: (file: File) => Promise<string>;
}) {
  const [categories, setCategories] = useState<RentalCategory[]>([]);
  const [rentals, setRentals] = useState<RentalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  // Category form
  const [catName, setCatName] = useState("");
  const [catIcon, setCatIcon] = useState("🏠");

  // Manual Add / Edit form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [mandal, setMandal] = useState(mandals[0] || "");
  const [villageArea, setVillageArea] = useState("");
  const [rentAmount, setRentAmount] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "PAUSED" | "PENDING">("ACTIVE");
  const [durationMode, setDurationMode] = useState<"none" | "days" | "date">("days");
  const [durationDays, setDurationDays] = useState(30);
  const [endDate, setEndDate] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cData, rData] = await Promise.all([
        api("/admin/rental-categories"),
        api("/admin/rentals"),
      ]);
      const cats: RentalCategory[] = cData.categories || [];
      setCategories(cats);
      setRentals(rData.rentals || []);
      setCategoryName((prev) => prev || cats[0]?.name || "");
      setMandal((prev) => prev || mandals[0] || "");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to load rentals");
    } finally {
      setLoading(false);
    }
  }, [api, mandals]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setOwnerName("");
    setPhone("");
    setCategoryName(categories[0]?.name || "");
    setMandal(mandals[0] || "");
    setVillageArea("");
    setRentAmount("");
    setImageFile(null);
    setImageUrl("");
    setDescription("");
    setStatus("ACTIVE");
    setDurationMode("days");
    setDurationDays(30);
    setEndDate("");
  }

  function startEdit(r: RentalItem) {
    setEditingId(r.id);
    setTitle(r.title);
    setOwnerName(r.ownerName);
    setPhone(r.phone);
    setCategoryName(r.categoryName);
    setMandal(r.mandal);
    setVillageArea(r.villageArea);
    setRentAmount(r.rentAmount);
    setImageFile(null);
    setImageUrl(r.imageUrl || "");
    setDescription(r.description);
    setStatus(r.status);
    if (r.expireAt) {
      const dt = new Date(r.expireAt);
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
      await api("/admin/rental-categories", {
        method: "POST",
        body: JSON.stringify({
          name: catName.trim(),
          icon: catIcon.trim() || "🏠",
          sortOrder: categories.length + 1,
        }),
      });
      setCatName("");
      setCatIcon("🏠");
      setMsg("Category added.");
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to add category");
    }
  }

  async function saveRental() {
    setMsg("");
    if (!title.trim() || !phone.trim() || !categoryName || !mandal || !villageArea.trim()) {
      setMsg("Title, phone, category, mandal, and village/area are required.");
      return;
    }
    if (durationMode === "date" && !endDate) {
      setMsg("Please pick an expiry date.");
      return;
    }
    try {
      const finalImgUrl = imageFile ? await uploadImage(imageFile) : imageUrl.trim();
      const payload = {
        title: title.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        categoryName,
        mandal,
        villageArea: villageArea.trim(),
        rentAmount: rentAmount.trim(),
        imageUrl: finalImgUrl,
        description: description.trim(),
        status,
        durationDays: durationMode === "days" ? durationDays : null,
        expireAt: durationMode === "date" ? endDate : null,
      };
      if (editingId) {
        await api(`/admin/rentals/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setMsg("Rental updated.");
      } else {
        await api("/admin/rentals", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setMsg("Rental added.");
      }
      resetForm();
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to save rental");
    }
  }

  async function approveRental(r: RentalItem, days: number) {
    setMsg("");
    try {
      await api(`/admin/rentals/${r.id}`, {
        method: "PATCH",
        body: JSON.stringify({ extendDays: days }),
      });
      setMsg(`"${r.title}" approved for ${days} days.`);
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Approve failed");
    }
  }

  const pendingList = rentals.filter((r) => r.status === "PENDING");
  const activeAndPaused = rentals.filter((r) => r.status !== "PENDING");

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-2xl bg-[#181818] border border-[#272727] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">Local Rentals</h2>
          <p className="text-xs text-neutral-400">
            Promo poster click URL:{" "}
            <code className="text-amber-300">https://news.navanidhi.org/rentals</code>
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/rentals"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-white"
          >
            Open /rentals ↗
          </a>
          <a
            href="/rentals/post"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-amber-300"
          >
            Open /rentals/post ↗
          </a>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-4 py-2.5 text-xs font-semibold text-emerald-400">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 flex flex-col gap-6">
          <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">
                {editingId ? "Edit Rental" : "Add Rental Manually"}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-2.5 py-1 rounded-lg bg-[#272727] border border-[#313131] text-xs font-semibold text-neutral-300 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title (e.g., 2BHK House for Rent)"
              className={inputClass}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Owner Name (optional)"
                className={inputClass}
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile (10 digits)"
                className={inputClass}
              />
            </div>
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
              value={rentAmount}
              onChange={(e) => setRentAmount(e.target.value)}
              placeholder="Rent (e.g., ₹6,000/month or ₹1,500/day)"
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
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description (optional)"
              className={inputClass}
            />

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-neutral-300">
                Listing Validity / Auto-Close
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: "No Expiry", mode: "none" as const, days: 0 },
                  { label: "15 Days", mode: "days" as const, days: 15 },
                  { label: "30 Days", mode: "days" as const, days: 30 },
                  { label: "90 Days", mode: "days" as const, days: 90 },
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
              onClick={saveRental}
              className="w-full py-2.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold cursor-pointer"
            >
              {editingId ? "Save Changes" : "Add Rental"}
            </button>
          </div>

          <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-3.5">
            <h3 className="text-sm font-semibold text-white">
              Manage Rental Categories ({categories.length})
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value)}
                placeholder="🏠"
                className="w-16 rounded-lg border border-[#313131] bg-[#1F1F1F] px-2 py-2 text-center text-sm text-white outline-none"
              />
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="New rental category (Telugu/English)"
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
                      await api(`/admin/rental-categories/${cat.id}`, {
                        method: "PATCH",
                        body: JSON.stringify({ isActive: !cat.isActive }),
                      });
                      await loadData();
                    }}
                    className="ml-1 text-[10px] text-sky-400 hover:underline cursor-pointer"
                  >
                    {cat.isActive ? "Hide" : "Show"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/admin/rental-categories/${cat.id}`, {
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

        <div className="xl:col-span-7 flex flex-col gap-6">
          <div className="rounded-2xl bg-[#181818] border border-amber-500/30 p-6 flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-amber-300">
              Pending Rental Requests ({pendingList.length})
            </h3>
            {loading ? (
              <p className="text-xs text-neutral-400">Loading...</p>
            ) : pendingList.length === 0 ? (
              <p className="text-xs text-neutral-400">No pending rental requests.</p>
            ) : (
              pendingList.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl bg-[#1F1F1F] border border-[#313131] p-3.5 flex flex-wrap justify-between items-center gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {r.imageUrl && (
                      <img
                        src={r.imageUrl}
                        alt={r.title}
                        className="w-16 h-12 rounded-lg object-cover border border-[#313131] shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">
                        {r.title} • <span className="text-amber-300">{r.categoryName}</span>
                      </div>
                      <div className="text-xs text-neutral-400">
                        📞 {r.phone} • 📍 {r.villageArea}, {r.mandal}
                        {r.rentAmount ? ` • ${r.rentAmount}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => approveRental(r, 15)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Approve 15d
                    </button>
                    <button
                      type="button"
                      onClick={() => approveRental(r, 30)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      30d
                    </button>
                    <button
                      type="button"
                      onClick={() => approveRental(r, 90)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      90d
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/admin/rentals/${r.id}`, { method: "DELETE" });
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

          <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-white">
              Active &amp; Paused Rentals ({activeAndPaused.length})
            </h3>
            {loading ? (
              <p className="text-xs text-neutral-400">Loading...</p>
            ) : activeAndPaused.length === 0 ? (
              <p className="text-xs text-neutral-400">No rentals posted yet.</p>
            ) : (
              activeAndPaused.map((r) => {
                const expMs = r.expireAt ? new Date(r.expireAt).getTime() : null;
                const isExpired = expMs !== null && !Number.isNaN(expMs) && expMs <= Date.now();
                const daysLeft =
                  expMs !== null && !Number.isNaN(expMs)
                    ? Math.max(0, Math.ceil((expMs - Date.now()) / 86400000))
                    : null;
                return (
                  <div
                    key={r.id}
                    className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-3.5 flex flex-wrap justify-between items-center gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {r.imageUrl && (
                        <img
                          src={r.imageUrl}
                          alt={r.title}
                          className="w-16 h-12 rounded-lg object-cover border border-[#313131] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">
                          {r.title} • <span className="text-amber-300">{r.categoryName}</span>
                        </div>
                        <div className="text-xs text-neutral-400 flex flex-wrap items-center gap-x-1.5">
                          <span>
                            📞 {r.phone} • 📍 {r.villageArea}, {r.mandal}
                            {r.rentAmount ? ` • ${r.rentAmount}` : ""} •
                          </span>
                          {isExpired ? (
                            <span className="text-red-400 font-semibold">Expired</span>
                          ) : (
                            <span className={r.status === "ACTIVE" ? "text-emerald-400" : "text-neutral-500"}>
                              {r.status === "ACTIVE" ? "Active" : "Paused"}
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
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(r)}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-xs font-semibold text-sky-300 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => approveRental(r, 30)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-amber-300 cursor-pointer"
                      >
                        +30d
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/rentals/${r.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({
                              status: r.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
                            }),
                          });
                          await loadData();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-white cursor-pointer"
                      >
                        {r.status === "ACTIVE" ? "Pause" : "Enable"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/rentals/${r.id}`, { method: "DELETE" });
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
