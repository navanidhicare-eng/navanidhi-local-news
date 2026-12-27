"use client";

import { useCallback, useEffect, useState } from "react";

interface JobCategory {
  id: string;
  name: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

interface JobItem {
  id: string;
  title: string;
  companyName: string;
  phone: string;
  categoryName: string;
  mandal: string;
  villageArea: string;
  salary: string;
  qualification: string;
  jobType: "Full Time" | "Part Time";
  description: string;
  status: "PENDING" | "ACTIVE" | "PAUSED";
  expireAt: string | null;
  createdAt: string;
}

const inputClass =
  "w-full rounded-lg border border-[#313131] bg-[#1F1F1F] px-3 py-2 text-sm text-neutral-100 placeholder:text-neutral-500 outline-none focus:border-neutral-500";

export default function AdminJobsTab({
  api,
  mandals,
}: {
  api: (path: string, opts?: RequestInit) => Promise<any>;
  mandals: string[];
}) {
  const [categories, setCategories] = useState<JobCategory[]>([]);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  // Category form
  const [catName, setCatName] = useState("");
  const [catIcon, setCatIcon] = useState("💼");

  // Manual Add / Edit Job form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [mandal, setMandal] = useState(mandals[0] || "");
  const [villageArea, setVillageArea] = useState("");
  const [salary, setSalary] = useState("");
  const [qualification, setQualification] = useState("");
  const [jobType, setJobType] = useState<"Full Time" | "Part Time">("Full Time");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "PAUSED" | "PENDING">("ACTIVE");
  const [durationMode, setDurationMode] = useState<"none" | "days" | "date">("days");
  const [durationDays, setDurationDays] = useState(15);
  const [endDate, setEndDate] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cData, jData] = await Promise.all([
        api("/admin/job-categories"),
        api("/admin/jobs"),
      ]);
      const cats: JobCategory[] = cData.categories || [];
      setCategories(cats);
      setJobs(jData.jobs || []);
      setCategoryName((prev) => prev || cats[0]?.name || "");
      setMandal((prev) => prev || mandals[0] || "");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to load jobs");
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
    setCompanyName("");
    setPhone("");
    setCategoryName(categories[0]?.name || "");
    setMandal(mandals[0] || "");
    setVillageArea("");
    setSalary("");
    setQualification("");
    setJobType("Full Time");
    setDescription("");
    setStatus("ACTIVE");
    setDurationMode("days");
    setDurationDays(15);
    setEndDate("");
  }

  function startEdit(j: JobItem) {
    setEditingId(j.id);
    setTitle(j.title);
    setCompanyName(j.companyName);
    setPhone(j.phone);
    setCategoryName(j.categoryName);
    setMandal(j.mandal);
    setVillageArea(j.villageArea);
    setSalary(j.salary);
    setQualification(j.qualification);
    setJobType(j.jobType === "Part Time" ? "Part Time" : "Full Time");
    setDescription(j.description);
    setStatus(j.status);
    if (j.expireAt) {
      const dt = new Date(j.expireAt);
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
      await api("/admin/job-categories", {
        method: "POST",
        body: JSON.stringify({
          name: catName.trim(),
          icon: catIcon.trim() || "💼",
          sortOrder: categories.length + 1,
        }),
      });
      setCatName("");
      setCatIcon("💼");
      setMsg("Job category added.");
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to add category");
    }
  }

  async function saveJob() {
    setMsg("");
    if (!title.trim() || !companyName.trim() || !phone.trim() || !categoryName || !mandal || !villageArea.trim()) {
      setMsg("Title, shop/company, phone, category, mandal, and village/area are required.");
      return;
    }
    if (durationMode === "date" && !endDate) {
      setMsg("Please pick an expiry date.");
      return;
    }
    const payload = {
      title: title.trim(),
      companyName: companyName.trim(),
      phone: phone.trim(),
      categoryName,
      mandal,
      villageArea: villageArea.trim(),
      salary: salary.trim(),
      qualification: qualification.trim(),
      jobType,
      description: description.trim(),
      status,
      durationDays: durationMode === "days" ? durationDays : null,
      expireAt: durationMode === "date" ? endDate : null,
    };
    try {
      if (editingId) {
        await api(`/admin/jobs/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setMsg("Job updated.");
      } else {
        await api("/admin/jobs", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setMsg("Job published.");
      }
      resetForm();
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Failed to save job");
    }
  }

  async function approveJob(j: JobItem, days: number) {
    setMsg("");
    try {
      await api(`/admin/jobs/${j.id}`, {
        method: "PATCH",
        body: JSON.stringify({ extendDays: days }),
      });
      setMsg(`"${j.title}" approved for ${days} days.`);
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Approve failed");
    }
  }

  const pendingList = jobs.filter((j) => j.status === "PENDING");
  const activeAndPaused = jobs.filter((j) => j.status !== "PENDING");

  return (
    <div className="flex flex-col gap-6">
      {/* Top Info & Public Links */}
      <div className="rounded-2xl bg-[#181818] border border-[#272727] p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">Local Jobs</h2>
          <p className="text-xs text-neutral-400">
            Promo poster click URL:{" "}
            <code className="text-amber-300">https://news.navanidhi.org/jobs</code>
          </p>
        </div>
        <div className="flex gap-2">
          <a
            href="/jobs"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-white"
          >
            Open /jobs ↗
          </a>
          <a
            href="/jobs/post"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-amber-300"
          >
            Open /jobs/post ↗
          </a>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-4 py-2.5 text-xs font-semibold text-emerald-400">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Add / Edit Job + Manage Categories */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">
                {editingId ? "Edit Job" : "Add Job Manually"}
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
              placeholder="Job Title (e.g., Sales Boy / Driver)"
              className={inputClass}
            />
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Shop / Company Name"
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
              placeholder="Village / Area / Address"
              className={inputClass}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                placeholder="Salary (e.g., ₹12,000)"
                className={inputClass}
              />
              <input
                type="text"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                placeholder="Qualification (e.g., Inter)"
                className={inputClass}
              />
            </div>
            <div className="flex gap-2">
              {(["Full Time", "Part Time"] as const).map((jt) => (
                <button
                  key={jt}
                  type="button"
                  onClick={() => setJobType(jt)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    jobType === jt
                      ? "bg-sky-600 border-sky-600 text-white"
                      : "bg-[#1F1F1F] border-[#313131] text-neutral-300"
                  }`}
                >
                  {jt}
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description / timings (optional)"
              className={inputClass}
            />

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-neutral-300">
                Listing Validity / Auto-Close
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: "No Expiry", mode: "none" as const, days: 0 },
                  { label: "7 Days", mode: "days" as const, days: 7 },
                  { label: "15 Days", mode: "days" as const, days: 15 },
                  { label: "30 Days", mode: "days" as const, days: 30 },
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
              onClick={saveJob}
              className="w-full py-2.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold cursor-pointer"
            >
              {editingId ? "Save Changes" : "Publish Job"}
            </button>
          </div>

          {/* Manage Dynamic Categories */}
          <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-3.5">
            <h3 className="text-sm font-semibold text-white">
              Manage Job Categories ({categories.length})
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value)}
                placeholder="💼"
                className="w-16 rounded-lg border border-[#313131] bg-[#1F1F1F] px-2 py-2 text-center text-sm text-white outline-none"
              />
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="New job category (Telugu/English)"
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
                      await api(`/admin/job-categories/${cat.id}`, {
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
                      await api(`/admin/job-categories/${cat.id}`, {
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

        {/* Right Column: Pending Requests + Active / Paused Jobs */}
        <div className="xl:col-span-7 flex flex-col gap-6">
          <div className="rounded-2xl bg-[#181818] border border-amber-500/30 p-6 flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-amber-300">
              Pending Job Requests ({pendingList.length})
            </h3>
            {loading ? (
              <p className="text-xs text-neutral-400">Loading...</p>
            ) : pendingList.length === 0 ? (
              <p className="text-xs text-neutral-400">No pending job requests.</p>
            ) : (
              pendingList.map((j) => (
                <div
                  key={j.id}
                  className="rounded-xl bg-[#1F1F1F] border border-[#313131] p-3.5 flex flex-wrap justify-between items-center gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white">
                      {j.title} • <span className="text-amber-300">{j.companyName}</span>
                    </div>
                    <div className="text-xs text-neutral-400">
                      {j.categoryName} • {j.jobType} • 📞 {j.phone} • 📍 {j.villageArea}, {j.mandal}
                      {j.salary ? ` • ${j.salary}` : ""}
                    </div>
                    {j.description && (
                      <div className="text-[11px] text-neutral-500 mt-0.5">{j.description}</div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => approveJob(j, 7)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Approve 7d
                    </button>
                    <button
                      type="button"
                      onClick={() => approveJob(j, 15)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      15d
                    </button>
                    <button
                      type="button"
                      onClick={() => approveJob(j, 30)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold cursor-pointer"
                    >
                      30d
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/admin/jobs/${j.id}`, { method: "DELETE" });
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
              Active &amp; Paused Jobs ({activeAndPaused.length})
            </h3>
            {loading ? (
              <p className="text-xs text-neutral-400">Loading...</p>
            ) : activeAndPaused.length === 0 ? (
              <p className="text-xs text-neutral-400">No jobs posted yet.</p>
            ) : (
              activeAndPaused.map((j) => {
                const expMs = j.expireAt ? new Date(j.expireAt).getTime() : null;
                const isExpired = expMs !== null && !Number.isNaN(expMs) && expMs <= Date.now();
                const daysLeft =
                  expMs !== null && !Number.isNaN(expMs)
                    ? Math.max(0, Math.ceil((expMs - Date.now()) / 86400000))
                    : null;
                return (
                  <div
                    key={j.id}
                    className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-3.5 flex flex-wrap justify-between items-center gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">
                        {j.title} • <span className="text-amber-300">{j.companyName}</span>
                      </div>
                      <div className="text-xs text-neutral-400 flex flex-wrap items-center gap-x-1.5">
                        <span>
                          {j.categoryName} • {j.jobType} • 📞 {j.phone} • 📍 {j.villageArea}, {j.mandal} •
                        </span>
                        {isExpired ? (
                          <span className="text-red-400 font-semibold">Expired</span>
                        ) : (
                          <span className={j.status === "ACTIVE" ? "text-emerald-400" : "text-neutral-500"}>
                            {j.status === "ACTIVE" ? "Active" : "Paused"}
                          </span>
                        )}
                        {expMs !== null && !Number.isNaN(expMs) ? (
                          <span className={isExpired ? "text-red-400" : daysLeft !== null && daysLeft <= 2 ? "text-amber-400" : "text-neutral-400"}>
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
                        onClick={() => startEdit(j)}
                        className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-xs font-semibold text-sky-300 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => approveJob(j, 30)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-amber-300 cursor-pointer"
                      >
                        +30d
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/jobs/${j.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({
                              status: j.status === "ACTIVE" ? "PAUSED" : "ACTIVE",
                            }),
                          });
                          await loadData();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-white cursor-pointer"
                      >
                        {j.status === "ACTIVE" ? "Pause" : "Enable"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/jobs/${j.id}`, { method: "DELETE" });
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
