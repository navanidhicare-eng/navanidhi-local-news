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
  const [sharingPostId, setSharingPostId] = useState<string | null>(null);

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

  async function loadCanvasImg(src: string): Promise<HTMLImageElement | null> {
    if (!src) return null;
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapCanvasLines(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number
  ): string[] {
    const lines: string[] = [];
    for (const para of text.split(/\r?\n/)) {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) continue;
      let line = "";
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = w;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  async function buildSharePosterFile(post: WebNewsPost): Promise<File | null> {
    try {
      await document.fonts.ready;
      const W = 840;
      const pad = 28;
      const innerW = W - pad * 2;
      const boxPad = 20;
      const boxW = innerW - boxPad * 2;

      const logoImg = await loadCanvasImg("/images/navanidhi_wordmark.png");
      const photoSrc = post.imageUrl
        ? post.imageUrl.startsWith(window.location.origin) ||
          post.imageUrl.startsWith("/") ||
          post.imageUrl.startsWith("data:")
          ? post.imageUrl
          : `/api/media/proxy?url=${encodeURIComponent(post.imageUrl)}`
        : "";
      const photoImg = photoSrc ? await loadCanvasImg(photoSrc) : null;

      const mCanvas = document.createElement("canvas");
      const mCtx = mCanvas.getContext("2d");
      if (!mCtx) return null;

      mCtx.font = '700 40px "Mandali", "Noto Sans Telugu", sans-serif';
      const headLines = wrapCanvasLines(mCtx, post.headline, boxW).slice(0, 3);
      mCtx.font = '700 28px "Mandali", "Noto Sans Telugu", sans-serif';
      const subLines = post.subHeading
        ? wrapCanvasLines(mCtx, post.subHeading, boxW).slice(0, 2)
        : [];

      const dateStr = new Date(post.createdAt).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
      const dateline = `${post.mandal || post.district}, ${dateStr} (నవనిధి): `;
      const fullBody = `${dateline}${post.bodyText || ""}`;
      mCtx.font = '400 30px "Mandali", "Noto Sans Telugu", sans-serif';
      const maxBodyLines = subLines.length === 0 && headLines.length <= 2 ? 5 : 4;
      const allBodyLines = wrapCanvasLines(mCtx, fullBody, boxW);
      const bodyLines = allBodyLines.slice(0, maxBodyLines);
      if (allBodyLines.length > maxBodyLines && bodyLines.length > 0) {
        bodyLines[bodyLines.length - 1] = `${bodyLines[bodyLines.length - 1].replace(/\s+\S*$/, "")}...`;
      }

      let photoDrawW = boxW;
      let photoDrawH = 0;
      if (photoImg && photoImg.width > 0 && photoImg.height > 0) {
        const maxPhotoH = 420;
        const scale = Math.min(boxW / photoImg.width, maxPhotoH / photoImg.height);
        photoDrawW = Math.round(photoImg.width * scale);
        photoDrawH = Math.round(photoImg.height * scale);
      }

      const mastheadH = 96;
      const headH = headLines.length * 48;
      const subH = subLines.length > 0 ? subLines.length * 34 + 8 : 0;
      const photoBlockH = photoDrawH > 0 ? photoDrawH + 18 : 0;
      const bodyH = bodyLines.length * 42;
      const boxH = boxPad + headH + subH + 16 + photoBlockH + bodyH + boxPad;
      const footerH = 74;
      const H = pad + mastheadH + boxH + 18 + footerH + pad;

      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, W - 3, H - 3);

      let y = pad;
      if (logoImg && logoImg.height > 0) {
        const lh = 72;
        const lw = Math.round((logoImg.width * lh) / logoImg.height);
        ctx.drawImage(logoImg, pad, y, lw, lh);
      }
      ctx.fillStyle = "#4b5563";
      ctx.font = '600 21px "Noto Sans Telugu", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText(`${post.mandal}, ${post.district} • ${dateStr}`, W - pad, y + 44);
      ctx.textAlign = "left";

      y += 82;
      ctx.fillStyle = "#111827";
      ctx.fillRect(pad, y, innerW, 4);
      ctx.fillStyle = "#6b7280";
      ctx.fillRect(pad, y + 8, innerW, 1.5);
      y += 18;

      ctx.fillStyle = "#f8fafe";
      ctx.beginPath();
      ctx.roundRect(pad, y, innerW, boxH, 14);
      ctx.fill();

      let by = y + boxPad;
      ctx.fillStyle = "#111827";
      ctx.font = '800 38px "Noto Sans Telugu", "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = "center";
      for (const line of headLines) {
        ctx.fillText(line, W / 2, by + 34);
        by += 48;
      }
      if (subLines.length > 0) {
        by += 4;
        ctx.fillStyle = "#b91c1c";
        ctx.font = '700 26px "Noto Sans Telugu", "Plus Jakarta Sans", sans-serif';
        for (const line of subLines) {
          ctx.fillText(line, W / 2, by + 24);
          by += 34;
        }
      }
      by += 16;

      if (photoImg && photoDrawH > 0) {
        const px = Math.round((W - photoDrawW) / 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(px, by, photoDrawW, photoDrawH);
        ctx.drawImage(photoImg, px, by, photoDrawW, photoDrawH);
        ctx.strokeStyle = "#4b5563";
        ctx.lineWidth = 2;
        ctx.strokeRect(px, by, photoDrawW, photoDrawH);
        by += photoDrawH + 18;
      }

      if (logoImg && logoImg.height > 0 && bodyH > 0) {
        const wmW = 440;
        const wmH = Math.round((logoImg.height * wmW) / logoImg.width);
        ctx.save();
        ctx.globalAlpha = 0.09;
        ctx.drawImage(logoImg, (W - wmW) / 2, by + (bodyH - wmH) / 2, wmW, wmH);
        ctx.restore();
      }

      ctx.textAlign = "left";
      ctx.fillStyle = "#111827";
      ctx.font = '500 28px "Noto Sans Telugu", "Plus Jakarta Sans", sans-serif';
      for (const line of bodyLines) {
        ctx.fillText(line, pad + boxPad, by + 28);
        by += 42;
      }

      y += boxH + 18;
      ctx.fillStyle = "#d1d5db";
      ctx.fillRect(pad, y, innerW, 2);
      ctx.fillStyle = "#111827";
      ctx.font = '700 23px "Noto Sans Telugu", "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`రిపోర్టర్: ${post.reporterName} News`, pad, y + 42);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) return null;
      return new File([blob], `navanidhi_${post.postId}.png`, {
        type: "image/png",
      });
    } catch {
      return null;
    }
  }

  async function shareOnWhatsApp(post: WebNewsPost) {
    const shareUrl = `${window.location.origin}/news/${post.postId}`;
    const text = `${post.headline}\n\nపూర్తి వార్త కోసం ఈ లింక్ క్లిక్ చేయండి:\n${shareUrl}`;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      setSharingPostId(post.postId);
      try {
        const file = await buildSharePosterFile(post);
        if (
          file &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] })
        ) {
          await navigator.share({
            files: [file],
            text,
          });
          return;
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      } finally {
        setSharingPostId(null);
      }
    }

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
            className="relative z-10 flex items-center bg-[#c62828] pr-3 shrink-0 shadow-[6px_0_12px_-2px_#c62828]"
          >
            <img
              src="/images/navanidhi_wordmark.png"
              alt="నవనిధి"
              className="h-9 w-auto object-contain shrink-0"
            />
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
        {highlightedPost && (() => {
          const postDateStr = new Date(highlightedPost.createdAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
          return (
            <article className="rounded-xl bg-white border border-[#cbd5e1] overflow-hidden shadow-md">
              <div className="bg-[#c62828] text-white px-4 py-1.5 flex items-center justify-between text-xs font-bold">
                <span>షేర్ చేసిన వార్త • Shared Story</span>
                <span className="font-mono text-[#fef3c7]">
                  👁 {highlightedPost.viewsCount}
                </span>
              </div>

              <div className="p-3 sm:p-4 flex flex-col gap-2.5 bg-white">
                {/* Newspaper Masthead matching Mobile App */}
                <div className="flex items-center justify-between gap-2">
                  <img
                    src="/images/navanidhi_wordmark.png"
                    alt="నవనిధి"
                    className="h-10 sm:h-11 w-auto object-contain shrink-0"
                  />
                  <span className="text-right text-[11px] sm:text-xs font-semibold text-[#4b5563]">
                    {highlightedPost.mandal}, {highlightedPost.district} • {postDateStr}
                  </span>
                </div>
                <div className="flex flex-col gap-[2px]">
                  <div className="h-[2px] bg-[#111827]" />
                  <div className="h-[1px] bg-black/50" />
                </div>

                {/* Soft Ice-Blue News Content Box */}
                <div
                  className="rounded-lg bg-[#f8fafe] p-3 sm:p-4 flex flex-col gap-3"
                  style={{ fontFamily: '"Mandali", "Noto Sans Telugu", sans-serif' }}
                >
                  <h1 className="text-center text-xl sm:text-2xl font-black leading-snug text-[#111827]">
                    {highlightedPost.headline}
                  </h1>
                  {highlightedPost.subHeading && (
                    <h2 className="text-center text-sm sm:text-base font-bold text-[#b91c1c]">
                      {highlightedPost.subHeading}
                    </h2>
                  )}

                  {highlightedPost.imageUrl && (
                    <div className="w-full border border-black/50 bg-white overflow-hidden">
                      <img
                        src={highlightedPost.imageUrl}
                        alt={highlightedPost.headline}
                        className="w-full h-auto max-h-[75vh] object-contain mx-auto"
                      />
                    </div>
                  )}

                  {/* Body Text with Dateline & Navanidhi Watermark */}
                  <div className="relative py-1">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                    >
                      <img
                        src="/images/navanidhi_wordmark.png"
                        alt=""
                        className="w-60 sm:w-64 opacity-[0.09] select-none object-contain"
                      />
                    </div>
                    <p className="relative z-10 text-[15px] sm:text-base leading-relaxed text-[#111827] whitespace-pre-line">
                      <strong className="font-extrabold">
                        {highlightedPost.mandal || highlightedPost.district}, {postDateStr} (నవనిధి):{" "}
                      </strong>
                      {highlightedPost.bodyText}
                    </p>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-black/25 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5 text-xs">
                    {highlightedPost.reporterPhotoUrl ? (
                      <img
                        src={highlightedPost.reporterPhotoUrl}
                        alt={highlightedPost.reporterName}
                        className="w-8 h-8 rounded-full object-cover border border-[#1e293b]/30 shrink-0"
                      />
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-[#1e293b] text-white font-bold flex items-center justify-center shrink-0">
                        {(highlightedPost.reporterName || "R").slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <div className="font-bold text-[#111827]">
                        రిపోర్టర్: {highlightedPost.reporterName} News
                      </div>
                      <div className="text-[11px] text-[#57534e]">
                        {highlightedPost.mandal} • {highlightedPost.district}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sharingPostId === highlightedPost.postId}
                    onClick={() => shareOnWhatsApp(highlightedPost)}
                    className="px-4 py-2 rounded-full bg-[#16a34a] disabled:opacity-60 text-white text-xs font-bold hover:opacity-95"
                  >
                    {sharingPostId === highlightedPost.postId
                      ? "సిద్ధమవుతోంది..."
                      : "WhatsApp లో షేర్ చేయండి"}
                  </button>
                </div>
              </div>
            </article>
          );
        })()}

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
                          disabled={sharingPostId === post.postId}
                          onClick={() => shareOnWhatsApp(post)}
                          className="px-2.5 py-1 rounded-full bg-[#dcfce7] text-[#14532d] font-bold disabled:opacity-60"
                        >
                          {sharingPostId === post.postId ? "..." : "Share"}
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
