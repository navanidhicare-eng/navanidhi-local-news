"use client";

import { useState } from "react";
import Link from "next/link";

interface CategoryItem {
  id: string;
  name: string;
  icon: string;
}

export default function ServiceJoinClient({
  categories,
  mandals,
}: {
  categories: CategoryItem[];
  mandals: string[];
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [categoryName, setCategoryName] = useState(categories[0]?.name || "");
  const [mandal, setMandal] = useState(mandals[0] || "");
  const [villageArea, setVillageArea] = useState("");
  const [experience, setExperience] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/services/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          categoryName,
          mandal,
          villageArea,
          experience,
          imageUrl,
          notes,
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
            href="/technicians"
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
              మీ వివరాలు అందాయి!
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">
              మా అడ్మిన్ బృందం మీ వివరాలను వెరిఫై చేసిన తర్వాత మీ పేరు{" "}
              <strong>నవనిధి టెక్నీషియన్స్</strong> లిస్టులో కనిపిస్తుంది.
            </p>
            <div className="flex gap-2 pt-2">
              <Link
                href="/technicians"
                className="px-4 py-2 rounded-full bg-[#c62828] text-white text-xs font-bold"
              >
                టెక్నీషియన్ల పేజీకి వెళ్ళండి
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
                టెక్నీషియన్‌గా జాయిన్ అవ్వండి
              </h1>
              <p className="text-xs text-[#64748b] mt-0.5">
                మీ వివరాలు నమోదు చేయండి. అడ్మిన్ వెరిఫై చేశాక కస్టమర్లకు కనిపిస్తారు.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                మీ పూర్తి పేరు *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="ఉదా: రమేష్ కుమార్"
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
                  సర్వీస్ కేటగిరీ *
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
                ఊరు / ఏరియా / ల్యాండ్‌మార్క్ *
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

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                అనుభవం (ఐచ్ఛికం)
              </label>
              <input
                type="text"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="ఉదా: 5 సంవత్సరాలు"
                className="w-full rounded-xl border border-[#d6d3d1] px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                ఫోటో లింక్ / URL (ఐచ్ఛికం)
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-[#d6d3d1] px-3.5 py-2.5 text-sm outline-none focus:border-[#c62828]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#334155] mb-1">
                చిన్న వివరణ / చేసే పనులు (ఐచ్ఛికం)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="ఉదా: హౌస్ వైరింగ్, మోటార్ రిపేర్, 24 గంటల సర్వీస్..."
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
              {submitting ? "పంపబడుతోంది..." : "దరఖాస్తు సమర్పించండి →"}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
