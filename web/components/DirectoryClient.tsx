"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

interface CategoryItem {
  id: string;
  name: string;
  icon: string;
}

interface ListingItem {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  categoryName: string;
  mandal: string;
  villageArea: string;
  timings: string;
  imageUrl?: string;
  description: string;
}

export default function DirectoryClient({
  initialCategories,
  initialListings,
  mandals,
}: {
  initialCategories: CategoryItem[];
  initialListings: ListingItem[];
  mandals: string[];
}) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedMandal, setSelectedMandal] = useState("All");
  const [search, setSearch] = useState("");
  const [activeListing, setActiveListing] = useState<ListingItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialListings.filter((item) => {
      if (selectedCategory !== "All" && item.categoryName !== selectedCategory) return false;
      if (selectedMandal !== "All" && item.mandal !== selectedMandal) return false;
      if (q) {
        const hay = `${item.name} ${item.ownerName} ${item.categoryName} ${item.villageArea} ${item.mandal} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialListings, selectedCategory, selectedMandal, search]);

  return (
    <div className="min-h-screen bg-[#faf8f4] text-[#141413] pb-20">
      <header className="sticky top-0 z-30 bg-[#c62828] text-white border-b border-[#a61d1d] shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center shrink-0">
            <img
              src="/images/navanidhi_wordmark.png"
              alt="నవనిధి"
              className="h-9 w-auto object-contain"
            />
          </Link>
          <Link
            href="/"
            className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold border border-white/25 whitespace-nowrap"
          >
            ← వార్తలకు
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-4 flex flex-col gap-4">
        <section className="rounded-2xl bg-gradient-to-br from-[#065f46] to-[#0f172a] text-white p-4 shadow-md flex flex-col gap-3">
          <div>
            <h1 className="text-lg font-extrabold leading-snug">
              🏪 లోకల్ సర్వీసులు &amp; బిజినెస్ డైరెక్టరీ
            </h1>
            <p className="text-xs text-white/80 mt-0.5">
              హాస్పిటల్స్, మెడికల్స్, ట్రావెల్స్, కేటరింగ్, ఫోటోగ్రఫీ మరియు ఇతర స్థానిక సర్వీసులు.
            </p>
          </div>
          <Link
            href="/services/join"
            className="w-full sm:w-auto self-start px-4 py-2 rounded-full bg-[#facc15] hover:bg-[#fde047] text-[#111827] text-xs font-extrabold shadow-sm transition-colors"
          >
            మీ బిజినెస్ / సర్వీస్‌ని యాడ్ చేయాలనుకుంటున్నారా? →
          </Link>
        </section>

        {/* Mandal & Search */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select
            value={selectedMandal}
            onChange={(e) => setSelectedMandal(e.target.value)}
            className="w-full rounded-xl border border-[#d6d3d1] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#141413] outline-none focus:border-[#c62828]"
          >
            <option value="All">📍 అన్ని మండలాలు (All)</option>
            {mandals.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="షాప్ / సర్వీస్ / ఊరు వెతకండి..."
            className="w-full rounded-xl border border-[#d6d3d1] bg-white px-3.5 py-2.5 text-sm text-[#141413] outline-none focus:border-[#c62828]"
          />
        </div>

        {/* Single horizontal scrolling row of dynamic categories */}
        <div className="flex flex-nowrap gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
          <button
            type="button"
            onClick={() => setSelectedCategory("All")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === "All"
                ? "bg-[#c62828] text-white border-[#c62828]"
                : "bg-white text-[#141413] border-[#e7e2d8] hover:bg-[#f4efe6]"
            }`}
          >
            అన్నీ ({initialListings.length})
          </button>
          {initialCategories.map((cat) => {
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#c62828] text-white border-[#c62828]"
                    : "bg-white text-[#141413] border-[#e7e2d8] hover:bg-[#f4efe6]"
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Listings */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#e7e2d8] p-8 text-center flex flex-col items-center gap-3">
            <div className="text-3xl">🏪</div>
            <p className="text-sm font-semibold text-[#57534e]">
              ప్రస్తుతం ఈ విభాగంలో సర్వీసులు అందుబాటులో లేవు.
            </p>
            <Link
              href="/services/join"
              className="px-4 py-2 rounded-full bg-[#c62828] text-white text-xs font-bold"
            >
              మీ సర్వీస్‌ని యాడ్ చేయండి →
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((item) => {
              const cleanPhone = item.phone.replace(/\D/g, "");
              const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
              const waMsg = encodeURIComponent(
                `నమస్కారం, నవనిధి లోకల్ న్యూస్ ద్వారా మీ సర్వీస్ "${item.name}" (${item.categoryName}) వివరాలు చూశాను.`
              );
              return (
                <article
                  key={item.id}
                  onClick={() => setActiveListing(item)}
                  className="rounded-2xl bg-white border border-[#e7e2d8] p-3 shadow-xs flex flex-col gap-2.5 cursor-pointer hover:border-[#d6c9b4] transition-colors"
                >
                  <div className="flex items-start gap-3">
                    {item.imageUrl && (
                      <div className="w-[104px] h-[104px] rounded-xl bg-[#f8f5ef] border border-[#ece6db] overflow-hidden shrink-0 flex items-center justify-center p-1">
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0 flex flex-col gap-1">
                      <h2 className="text-[14px] sm:text-[15px] font-extrabold text-[#111827] leading-snug line-clamp-2">
                        {item.name}
                      </h2>

                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="px-2 py-0.5 rounded-full bg-[#dcfce7] text-[#14532d] font-bold">
                          {item.categoryName}
                        </span>
                        {item.timings && (
                          <span className="px-2 py-0.5 rounded-full bg-[#f1f5f9] text-[#334155] font-semibold">
                            🕒 {item.timings}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] text-[#475569] truncate">
                        📍 <strong>{item.villageArea}</strong>
                        {item.mandal ? `, ${item.mandal}` : ""}
                        {item.ownerName ? ` • ${item.ownerName}` : ""}
                      </div>

                      {item.description && (
                        <p className="text-[11px] text-[#64748b] leading-snug line-clamp-2">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#f1ece2]">
                    <span className="text-[10px] font-semibold text-[#065f46]">
                      పూర్తి వివరాలకు క్లిక్ చేయండి →
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`tel:${cleanPhone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="px-3 py-1 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-[11px] font-bold shadow-xs"
                      >
                        📞 Call Now
                      </a>
                      <a
                        href={`https://wa.me/${waPhone}?text=${waMsg}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="px-3 py-1 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-[11px] font-bold shadow-xs"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {activeListing && (() => {
        const cleanPhone = activeListing.phone.replace(/\D/g, "");
        const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
        const waMsg = encodeURIComponent(
          `నమస్కారం, నవనిధి లోకల్ న్యూస్ ద్వారా మీ సర్వీస్ "${activeListing.name}" (${activeListing.categoryName}) వివరాలు చూశాను.`
        );
        return (
          <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setActiveListing(null)}
          >
            <div
              className="relative w-full max-w-md max-h-[90dvh] rounded-2xl bg-white overflow-hidden shadow-2xl flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setActiveListing(null)}
                aria-label="Close details"
                className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-black/65 hover:bg-black/80 text-white text-sm font-bold flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>

              <div className="overflow-y-auto flex-1">
                {activeListing.imageUrl && (
                  <div className="w-full bg-[#f8f5ef] border-b border-[#ece6db] flex items-center justify-center p-2">
                    <img
                      src={activeListing.imageUrl}
                      alt={activeListing.name}
                      className="w-full max-h-[52dvh] object-contain rounded-lg"
                    />
                  </div>
                )}

                <div className="p-4 flex flex-col gap-2.5">
                  <h2 className="text-base font-extrabold text-[#111827] leading-snug">
                    {activeListing.name}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#dcfce7] text-[#14532d] font-bold">
                      {activeListing.categoryName}
                    </span>
                    {activeListing.timings && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#f1f5f9] text-[#334155] font-semibold">
                        🕒 {activeListing.timings}
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-[#475569]">
                    📍 <strong>{activeListing.villageArea}</strong>
                    {activeListing.mandal ? `, ${activeListing.mandal}` : ""}
                    {activeListing.ownerName ? ` • ${activeListing.ownerName}` : ""}
                  </div>

                  {activeListing.description ? (
                    <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-line pt-2 border-t border-[#f1ece2]">
                      {activeListing.description}
                    </p>
                  ) : (
                    <p className="text-xs text-[#94a3b8] pt-2 border-t border-[#f1ece2]">
                      అదనపు వివరాలు అందుబాటులో లేవు.
                    </p>
                  )}
                </div>
              </div>

              <div className="p-3 bg-[#faf8f4] border-t border-[#e7e2d8] flex items-center gap-2.5 shrink-0">
                <a
                  href={`tel:${cleanPhone}`}
                  className="flex-1 text-center py-2.5 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-bold shadow-xs"
                >
                  📞 Call Now
                </a>
                <a
                  href={`https://wa.me/${waPhone}?text=${waMsg}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 text-center py-2.5 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-bold shadow-xs"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
