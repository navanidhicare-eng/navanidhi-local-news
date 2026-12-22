"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

export interface WebNewsPost {
  postId: string;
  headline: string;
  subHeading: string;
  bodyText: string;
  imageUrl: string;
  district: string;
  mandal: string;
  reporterName: string;
  reporterPhone: string;
  reporterPhotoUrl?: string;
  template: string;
  brandName: string;
  isPublicFeed: boolean;
  viewsCount: number;
  createdAt: string;
}

export interface WebAd {
  adId: string;
  imageUrl: string;
  title: string;
  clickUrl: string;
  targetMandal: string;
  adType: string;
  showAfterNews: number;
  extraImages: string[];
}

function AdCard({ ad }: { ad: WebAd }) {
  const images = useMemo(
    () => [ad.imageUrl, ...(ad.extraImages || [])].filter(Boolean),
    [ad.imageUrl, ad.extraImages]
  );
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    if (images.length <= 1) return;
    const t = setInterval(() => setSlide((s) => (s + 1) % images.length), 3500);
    return () => clearInterval(t);
  }, [images.length]);

  const content = (
    <aside className="rounded-xl bg-[#fdf8ec] border border-[#e7e2d8] overflow-hidden shadow-xs">
      <div className="px-3 py-1.5 flex items-center justify-between border-b border-[#e7e2d8]">
        <span className="px-2.5 py-0.5 rounded-full bg-[#b45309] text-white text-[11px] font-bold">
          ప్రకటన • Ad
        </span>
        <span className="text-xs text-[#57534e] font-semibold truncate max-w-[200px]">
          {ad.title || "Sponsored"}
        </span>
      </div>
      <div
        className={`relative w-full bg-[#f4efe6] ${
          ad.adType === "fullpage" ? "" : "aspect-[16/8]"
        }`}
      >
        {images[slide] && (
          <img
            src={images[slide]}
            alt={ad.title || "Advertisement"}
            className={
              ad.adType === "fullpage"
                ? "w-full h-auto max-h-[85vh] object-contain mx-auto"
                : "w-full h-full object-cover"
            }
          />
        )}
        {images.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/45 px-2 py-1 rounded-full">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setSlide(idx);
                }}
                aria-label={`Slide ${idx + 1}`}
                className={`h-2 rounded-full transition-all ${
                  idx === slide ? "w-4 bg-[#facc15]" : "w-2 bg-white/60"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </aside>
  );

  if (!ad.clickUrl) return content;
  return (
    <a href={ad.clickUrl} target="_blank" rel="noopener noreferrer" className="block">
      {content}
    </a>
  );
}

export default function NewsFeedClient({
  initialPosts,
  initialNextCursor,
  initialHasMore,
  initialAds,
  mandals,
  highlightedPost,
}: {
  initialPosts: WebNewsPost[];
  initialNextCursor: string | null;
  initialHasMore: boolean;
  initialAds: WebAd[];
  mandals: string[];
  highlightedPost?: WebNewsPost | null;
}) {
  const [selectedMandal, setSelectedMandal] = useState("All");
  const [posts, setPosts] = useState<WebNewsPost[]>(initialPosts);
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [ads, setAds] = useState<WebAd[]>(initialAds);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (highlightedPost?.postId) {
      fetch(`/api/news/${highlightedPost.postId}/view`, { method: "POST" }).catch(() => {});
    }
  }, [highlightedPost?.postId]);

  async function changeMandal(mandal: string) {
    setSelectedMandal(mandal);
    setLoading(true);
    try {
      const [nRes, aRes] = await Promise.all([
        fetch(`/api/news?mandal=${encodeURIComponent(mandal)}&limit=10`),
        fetch(`/api/ads?mandal=${encodeURIComponent(mandal)}`),
      ]);
      const nData = await nRes.json();
      const aData = await aRes.json();
      setPosts(nData.posts || []);
      setNextCursor(nData.nextCursor || null);
      setHasMore(Boolean(nData.hasMore));
      setAds(aData.ads || []);
    } finally {
      setLoading(false);
    }
  }

  async function loadMore() {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/news?mandal=${encodeURIComponent(selectedMandal)}&limit=10&cursor=${encodeURIComponent(nextCursor)}`
      );
      const data = await res.json();
      setPosts((prev) => [...prev, ...(data.posts || [])]);
      setNextCursor(data.nextCursor || null);
      setHasMore(Boolean(data.hasMore));
    } finally {
      setLoadingMore(false);
    }
  }

  const detailAd = useMemo(() => {
    if (!highlightedPost) return null;
    const mandalSpecific = ads.filter(
      (a) => a.adType === "detail" && a.targetMandal === highlightedPost.mandal
    );
    const pool = mandalSpecific.length > 0
      ? mandalSpecific
      : ads.filter((a) => a.adType === "detail" && a.targetMandal === "All");
    if (pool.length === 0) return null;
    let hash = 0;
    for (let i = 0; i < highlightedPost.postId.length; i++) {
      hash = (hash * 31 + highlightedPost.postId.charCodeAt(i)) >>> 0;
    }
    return pool[hash % pool.length];
  }, [ads, highlightedPost]);

  const feedAds = useMemo(
    () => ads.filter((a) => a.adType !== "detail"),
    [ads]
  );

  const visiblePosts = useMemo(() => {
    if (!highlightedPost) return posts;
    return posts.filter((p) => p.postId !== highlightedPost.postId);
  }, [posts, highlightedPost]);

  function shareOnWhatsApp(post: WebNewsPost) {
    const shareUrl = `${window.location.origin}/news/${post.postId}`;
    const text = `${post.headline}\n\nమరిన్ని వార్తల కోసం ఈ లింక్ క్లిక్ చేయండి:\n${shareUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  const tickerItems = posts.slice(0, 10);

  return (
    <div className="min-h-screen bg-[#faf8f4] text-[#141413] pb-20">
      {/* Editorial Crimson Masthead */}
      <header className="sticky top-0 z-30 bg-[#c62828] text-white border-b border-[#a61d1d]">
        <div className="max-w-2xl mx-auto px-4 py-2.5 flex items-center relative overflow-hidden">
          <Link
            href="/"
            className="relative z-10 flex items-center gap-2 bg-[#c62828] pr-3 shrink-0 shadow-[6px_0_12px_-2px_#c62828]"
          >
            <img
              src="/images/app_logo.jpg"
              alt="నవనిధి"
              className="w-8 h-8 rounded-full object-cover border border-[#fef3c7] shrink-0"
            />
            <span className="font-extrabold text-base tracking-wide whitespace-nowrap">
              నవనిధి
            </span>
          </Link>

          <div className="ticker-wrap flex-1 min-w-0 overflow-hidden">
            <div className="ticker-track items-center gap-6 text-xs sm:text-sm font-semibold text-[#fef3c7]">
              {tickerItems.length > 0 ? (
                [...tickerItems, ...tickerItems].map((p, i) => (
                  <Link
                    key={`${p.postId}-${i}`}
                    href={`/news/${p.postId}`}
                    className="inline-flex items-center gap-2 whitespace-nowrap hover:text-white transition-colors"
                  >
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#991b1b] text-white font-bold">
                      {p.mandal}
                    </span>
                    <span>{p.headline}</span>
                    <span className="text-[#fca5a5]">•</span>
                  </Link>
                ))
              ) : (
                <>
                  <span className="whitespace-nowrap px-4">
                    నవనిధి లోకల్ న్యూస్ • స్థానిక వార్తల వేదిక • తాజా ప్రాంతీయ వార్తలు
                  </span>
                  <span className="whitespace-nowrap px-4">
                    నవనిధి లోకల్ న్యూస్ • స్థానిక వార్తల వేదిక • తాజా ప్రాంతీయ వార్తలు
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mandal Filter Chips */}
      <div className="bg-[#faf8f4] border-b border-[#e7e2d8]">
        <div className="max-w-2xl mx-auto px-4 py-2.5 flex gap-2 overflow-x-auto">
          {["All", ...mandals].map((m) => {
            const active = selectedMandal === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => changeMandal(m)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-colors ${
                  active
                    ? "bg-[#fee2e2] text-[#991b1b] border-[#c62828]"
                    : "bg-white text-[#141413] border-[#e7e2d8] hover:bg-[#f4efe6]"
                }`}
              >
                {m === "All" ? "అన్నీ (All)" : m}
              </button>
            );
          })}
        </div>
      </div>

      <main className="max-w-2xl mx-auto px-4 pt-5 flex flex-col gap-5">
        {/* Highlighted Shared Story Card */}
        {highlightedPost && (
          <article className="rounded-xl bg-white border-2 border-[#c62828] overflow-hidden shadow-sm">
            <div className="bg-[#c62828] text-white px-4 py-2 flex items-center justify-between text-xs font-bold">
              <span>షేర్ చేసిన వార్త • Shared Story</span>
              <span className="font-mono text-[#fef3c7]">
                {new Date(highlightedPost.createdAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
            <div className="p-4 flex flex-col gap-3">
              <div className="border-t-2 border-b border-[#141413] py-1.5 flex items-center justify-between text-xs font-bold">
                <span className="truncate">
                  [{highlightedPost.brandName || "నవనిధి లోకల్ న్యూస్"}] • {highlightedPost.mandal} • {highlightedPost.district}
                </span>
                <span className="font-mono text-[#57534e] shrink-0 ml-2">
                  👁 {highlightedPost.viewsCount}
                </span>
              </div>

              {highlightedPost.imageUrl && (
                <div className="w-full rounded-lg overflow-hidden bg-[#f4efe6]">
                  <img
                    src={highlightedPost.imageUrl}
                    alt={highlightedPost.headline}
                    className="w-full h-auto max-h-[75vh] object-contain mx-auto"
                  />
                </div>
              )}

              <h1 className="text-xl sm:text-2xl font-extrabold leading-snug text-[#141413]">
                {highlightedPost.headline}
              </h1>
              {highlightedPost.subHeading && (
                <h2 className="text-base font-bold text-[#c62828]">
                  {highlightedPost.subHeading}
                </h2>
              )}
              {highlightedPost.bodyText && (
                <p className="text-base leading-relaxed text-[#141413] whitespace-pre-line">
                  {highlightedPost.bodyText}
                </p>
              )}

              <div className="pt-3 border-t border-[#e7e2d8] flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5 text-xs">
                  {highlightedPost.reporterPhotoUrl ? (
                    <img
                      src={highlightedPost.reporterPhotoUrl}
                      alt={highlightedPost.reporterName}
                      className="w-9 h-9 rounded-full object-cover border border-[#b45309]/50 shrink-0"
                    />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-[#1f2937] text-white font-bold flex items-center justify-center shrink-0">
                      {(highlightedPost.reporterName || "R").slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <div className="font-bold">{highlightedPost.reporterName} • రిపోర్టర్</div>
                    <div className="text-[11px] text-[#57534e]">
                      {highlightedPost.mandal} • {highlightedPost.district}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => shareOnWhatsApp(highlightedPost)}
                  className="px-4 py-2 rounded-full bg-[#16a34a] text-white text-xs font-bold hover:opacity-95"
                >
                  WhatsApp లో షేర్ చేయండి
                </button>
              </div>
            </div>
          </article>
        )}

        {detailAd && <AdCard ad={detailAd} />}

        {/* Regional News Feed */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-[#e7e2d8] pb-2">
            <h2 className="font-bold text-base">తాజా ప్రాంతీయ వార్తలు</h2>
            <span className="text-xs text-[#57534e]">
              {selectedMandal === "All" ? "అన్నీ" : selectedMandal}
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-[#57534e]">లోడ్ అవుతోంది...</div>
          ) : visiblePosts.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#57534e]">
              ఈ మండలంలో ప్రస్తుతం వార్తలు లేవు.
            </div>
          ) : (
            visiblePosts.map((post, idx) => {
              const adAfter = feedAds.find((a) => (a.showAfterNews || 4) === idx + 1);
              return (
                <div key={post.postId} className="flex flex-col gap-3">
                  <article className="rounded-xl bg-white border border-[#e7e2d8] p-3.5 flex flex-col gap-2.5 shadow-2xs">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#c62828]">
                      <span>
                        [{post.brandName || "నవనిధి లోకల్ న్యూస్"}] • {post.mandal} • {post.district}
                      </span>
                      <span className="font-mono text-[#57534e]">
                        👁 {post.viewsCount}
                      </span>
                    </div>
                    <Link href={`/news/${post.postId}`} className="flex gap-3 items-start group">
                      {post.imageUrl && (
                        <img
                          src={post.imageUrl}
                          alt={post.headline}
                          className="w-28 sm:w-36 h-auto max-h-36 rounded-lg shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-base leading-snug text-[#141413] group-hover:text-[#c62828]">
                          {post.headline}
                        </h3>
                        {post.subHeading && (
                          <p className="text-xs font-semibold text-[#c62828] mt-1 line-clamp-1">
                            {post.subHeading}
                          </p>
                        )}
                        <p className="text-xs text-[#57534e] mt-1 line-clamp-2">
                          {post.bodyText}
                        </p>
                      </div>
                    </Link>
                    <div className="pt-2 border-t border-[#e7e2d8] flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 text-[#57534e] min-w-0">
                        {post.reporterPhotoUrl ? (
                          <img
                            src={post.reporterPhotoUrl}
                            alt={post.reporterName}
                            className="w-6 h-6 rounded-full object-cover border border-[#b45309]/40 shrink-0"
                          />
                        ) : (
                          <span className="w-6 h-6 rounded-full bg-[#1f2937] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                            {(post.reporterName || "R").slice(0, 1).toUpperCase()}
                          </span>
                        )}
                        <span className="truncate">
                          రిపోర్టర్: <strong className="text-[#141413]">{post.reporterName}</strong>
                        </span>
                      </span>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/news/${post.postId}`}
                          className="text-[#c62828] font-bold hover:underline"
                        >
                          పూర్తి వార్త →
                        </Link>
                        <button
                          type="button"
                          onClick={() => shareOnWhatsApp(post)}
                          className="px-2.5 py-1 rounded-full bg-[#dcfce7] text-[#14532d] font-bold"
                        >
                          Share
                        </button>
                      </div>
                    </div>
                  </article>
                  {adAfter && <AdCard ad={adAfter} />}
                </div>
              );
            })
          )}

          {hasMore && (
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="mt-2 w-full py-3 rounded-lg bg-white border border-[#e7e2d8] font-bold text-sm text-[#c62828] hover:bg-[#f4efe6] disabled:opacity-50"
            >
              {loadingMore ? "లోడ్ అవుతోంది..." : "మరిన్ని వార్తలు చూడండి ↓"}
            </button>
          )}
        </section>
      </main>

      <footer className="max-w-2xl mx-auto px-4 mt-10 pt-5 border-t border-[#e7e2d8] text-center text-xs text-[#57534e] flex flex-col gap-2">
        <div className="font-semibold text-[#141413]">
          © {new Date().getFullYear()} నవనిధి లోకల్ న్యూస్ (Navanidhi Local News)
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-bold text-[#c62828]">
          <Link href="/privacy" className="hover:underline">
            Privacy Policy
          </Link>
          <span className="text-[#d6d3d1]">•</span>
          <Link href="/terms" className="hover:underline">
            Terms &amp; Conditions
          </Link>
          <span className="text-[#d6d3d1]">•</span>
          <Link href="/grievance" className="hover:underline">
            Grievance Officer &amp; Contact
          </Link>
        </div>
      </footer>
    </div>
  );
}
