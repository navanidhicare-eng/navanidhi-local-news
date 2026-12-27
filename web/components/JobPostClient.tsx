"use client";

import { useState } from "react";
import Link from "next/link";

interface CategoryItem {
  id: string;
  name: string;
  icon: string;
}

export default function JobPostClient({
  categories,
  mandals,
}: {
  categories: CategoryItem[];
  mandals: string[];
}) {
  const [title, setTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [categoryName, setCategoryName] = useState(categories[0]?.name || "");
  const [mandal, setMandal] = useState(mandals[0] || "");
  const [villageArea, setVillageArea] = useState("");
  const [salary, setSalary] = useState("");
  const [qualification, setQualification] = useState("");
  const [jobType, setJobType] = useState<"Full Time" | "Part Time">("Full Time");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/jobs/post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          companyName,
          phone,
          categoryName,
          mandal,
          villageArea,
          salary,
          qualification,
          jobType,
          description,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "సబ్మిట్ చేయడం విఫలమైంది. దయచేసి మళ్ళీ ప్రయత్నించండి.");
        return;
      }
      setSubmitted(true);
    } catch {
      setError("నెట్‌వర్క్ సమస్య. దయచేసి మళ్ళీ ప్రయత్నించండి.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#faf8f4] text-[#141413] pb-16">
      <header className="sticky top-0 z-30 bg-[#c62828] text-white border-b border-[#a61d1d]">
        <div className="max-w-lg mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center shrink-0">
            <img
              src="/images/navanidhi_wordmark.png"
              alt="నవనిధి"
              className="h-9 w-auto object-contain"
            />
          </Link>
          <Link
            href="/jobs"
            className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold border border-white/25 whitespace-nowrap"
          >
            ← వెనక్కి
          </Link>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5">
        {submitted ? (
          <div className="rounded-2xl bg-white border border-[#bbf7d0] p-6 text-center shadow-sm flex flex-col items-center gap-3">
            <div className="text-4xl">✅</div>
            <h1 className="text-lg font-extrabold text-[#14532d]">
              మీ జాబ్ వివరాలు అందాయి!
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              మా అడ్మిన్ బృందం వెరిఫై చేసిన తర్వాత మీ ఉద్యోగం{" "}
              <strong>నవనిధి లోకల్ జాబ్స్</strong> లిస్టులో కనిపిస్తుంది.
            </p>
            <div className="flex gap-2 pt-2">
              <Link
                href="/jobs"
                className="px-4 py-2 rounded-full bg-[#c62828] text-white text-xs font-bold"
              >
                జాబ్స్ పేజీకి వెళ్ళండి
              </Link>
              <Link
                href="/"
                className="px-4 py-2 rounded-full border border-[#d6d3d1] bg-white text-[#141413] text-xs font-bold"
              >
                వార్తలకు
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-white border border-[#e7e2d8] p-5 shadow-sm flex flex-col gap-3.5"
          >
            <div>
              <h1 className="text-lg font-extrabold text-[#111827]">
                ఉద్యోగ అవకాశం పోస్ట్ చేయండి
              </h1>
              <p className="text-xs text-[#64748b] mt-0.5">
                మీ షాప్ లేదా సంస్థ వివరాలు నమోదు చేయండి. అడ్మిన్ వెరిఫై చేశాక పబ్లిక్‌లో కనిపిస్తుంది.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                ఉద్యోగం పేరు *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="ఉదా: సేల్స్ బాయ్ / డ్రైవర్ / కంప్యూటర్ ఆపరేటర్"
                className="w-full rounded-xl border border-[#d6d3d1] px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                షాప్ / సంస్థ పేరు *
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="ఉదా: శ్రీ సాయి ఎలక్ట్రానిక్స్"
                className="w-full rounded-xl border border-[#d6d3d1] px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                మొబైల్ నంబర్ (Call / WhatsApp) *
              </label>
              <input
                type="tel"
                required
                maxLength={12}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="ఉదా: 9876543210"
                className="w-full rounded-xl border border-[#d6d3d1] px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  జాబ్ కేటగిరీ *
                </label>
                <select
                  required
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  className="w-full rounded-xl border border-[#d6d3d1] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.name}>
                      {cat.icon} {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  మండలం *
                </label>
                <select
                  required
                  value={mandal}
                  onChange={(e) => setMandal(e.target.value)}
                  className="w-full rounded-xl border border-[#d6d3d1] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
                >
                  {mandals.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                ఊరు / ఏరియా / అడ్రస్ *
              </label>
              <input
                type="text"
                required
                value={villageArea}
                onChange={(e) => setVillageArea(e.target.value)}
                placeholder="ఉదా: మెయిన్ రోడ్, బస్టాండ్ దగ్గర"
                className="w-full rounded-xl border border-[#d6d3d1] px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  జీతం (ఐచ్ఛికం)
                </label>
                <input
                  type="text"
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                  placeholder="ఉదా: ₹12,000 - ₹15,000"
                  className="w-full rounded-xl border border-[#d6d3d1] px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#334155] mb-1">
                  అర్హత (ఐచ్ఛికం)
                </label>
                <input
                  type="text"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  placeholder="ఉదా: 10th / Inter / Degree"
                  className="w-full rounded-xl border border-[#d6d3d1] px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                ఉద్యోగ రకం
              </label>
              <div className="flex gap-2">
                {(["Full Time", "Part Time"] as const).map((jt) => (
                  <button
                    key={jt}
                    type="button"
                    onClick={() => setJobType(jt)}
                    className={`flex-1 py-2 rounded-xl text-xs font-bold border ${
                      jobType === jt
                        ? "bg-[#1e3a8a] text-white border-[#1e3a8a]"
                        : "bg-white text-[#334155] border-[#d6d3d1]"
                    }`}
                  >
                    {jt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                అదనపు వివరాలు / సమయాలు (ఐచ్ఛికం)
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="ఉదా: ఉదయం 9 నుండి రాత్రి 8 వరకు, అనుభవం ఉన్నవారికి ప్రాధాన్యత..."
                className="w-full rounded-xl border border-[#d6d3d1] px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-[#b91c1c] bg-[#fee2e2] rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 w-full py-3 rounded-xl bg-[#c62828] hover:bg-[#b91c1c] disabled:opacity-60 text-white text-sm font-extrabold shadow-sm"
            >
              {submitting ? "పంపబడుతోంది..." : "ఉద్యోగం పోస్ట్ చేయండి →"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
