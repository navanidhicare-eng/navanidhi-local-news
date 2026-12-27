"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

interface CategoryItem {
  id: string;
  name: string;
  icon: string;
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
}

export default function RentalsClient({
  initialCategories,
  initialRentals,
  mandals,
}: {
  initialCategories: CategoryItem[];
  initialRentals: RentalItem[];
  mandals: string[];
}) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedMandal, setSelectedMandal] = useState("All");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialRentals.filter((item) => {
      if (selectedCategory !== "All" && item.categoryName !== selectedCategory) return false;
      if (selectedMandal !== "All" && item.mandal !== selectedMandal) return false;
      if (q) {
        const hay = `${item.title} ${item.ownerName} ${item.categoryName} ${item.villageArea} ${item.mandal} ${item.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialRentals, selectedCategory, selectedMandal, search]);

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
        <section className="rounded-2xl bg-gradient-to-br from-[#7c2d12] to-[#1c1917] text-white p-4 shadow-md flex flex-col gap-3">
          <div>
            <h1 className="text-lg font-extrabold leading-snug">
              🏠 లోకల్ రెంటల్స్ (అద్దెకు)
            </h1>
            <p className="text-xs text-white/80 mt-0.5">
              ఇళ్లు, షాపులు, కార్లు, ఫంక్షన్ హాల్స్, DJ/టెంట్ మరియు వ్యవసాయ యంత్రాలు అద్దెకు.
            </p>
          </div>
          <Link
            href="/rentals/post"
            className="w-full sm:w-auto self-start px-4 py-2 rounded-full bg-[#facc15] hover:bg-[#fde047] text-[#111827] text-xs font-extrabold shadow-sm transition-colors"
          >
            మీ దగ్గర అద్దెకు ఇవ్వడానికి ఏదైనా ఉందా? పోస్ట్ చేయండి →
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
            placeholder="ఇల్లు / కారు / ఊరు వెతకండి..."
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
            అన్నీ ({initialRentals.length})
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

        {/* Rentals List */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#e7e2d8] p-8 text-center flex flex-col items-center gap-3">
            <div className="text-3xl">🏠</div>
            <p className="text-sm font-semibold text-[#57534e]">
              ప్రస్తుతం ఈ విభాగంలో రెంటల్స్ అందుబాటులో లేవు.
            </p>
            <Link
              href="/rentals/post"
              className="px-4 py-2 rounded-full bg-[#c62828] text-white text-xs font-bold"
            >
              మీ రెంటల్ పోస్ట్ చేయండి →
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filtered.map((item) => {
              const cleanPhone = item.phone.replace(/\D/g, "");
              const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
              const waMsg = encodeURIComponent(
                `నమస్కారం, నవనిధి లోకల్ న్యూస్‌లో చూసిన "${item.title}" (${item.categoryName}) అద్దె వివరాలు తెలుసుకోవాలి.`
              );
              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-white border border-[#e7e2d8] overflow-hidden shadow-xs flex flex-col"
                >
                  {item.imageUrl && (
                    <div className="w-full bg-[#f4efe6] max-h-56 overflow-hidden">
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full max-h-56 object-cover"
                      />
                    </div>
                  )}
                  <div className="p-3.5 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-base font-extrabold text-[#111827] leading-snug">
                          {item.title}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="px-2 py-0.5 rounded-full bg-[#ffedd5] text-[#9a3412] font-bold">
                            {item.categoryName}
                          </span>
                        </div>
                      </div>
                      {item.rentAmount && (
                        <div className="px-2.5 py-1 rounded-xl bg-[#dcfce7] text-[#14532d] text-xs font-extrabold whitespace-nowrap shrink-0">
                          {item.rentAmount}
                        </div>
                      )}
                    </div>

                    <div className="text-xs text-[#475569] flex flex-col gap-1">
                      <div>
                        📍 <strong>{item.villageArea}</strong>
                        {item.mandal ? `, ${item.mandal}` : ""}
                        {item.ownerName ? ` • ${item.ownerName}` : ""}
                      </div>
                      {item.description && (
                        <div className="text-[#64748b]">{item.description}</div>
                      )}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <a
                        href={`tel:${cleanPhone}`}
                        className="px-3.5 py-1.5 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-[11px] font-bold shadow-xs"
                      >
                        📞 Call Now
                      </a>
                      <a
                        href={`https://wa.me/${waPhone}?text=${waMsg}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-1.5 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-[11px] font-bold shadow-xs"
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
    </div>
  );
}
