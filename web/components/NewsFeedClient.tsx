"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import InstallAppPrompt from "./InstallAppPrompt";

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
  fontFamily?: string;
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
  extraLinks?: string[];
}

function CardBodyPreview({
  dateline,
  bodyText,
  onReadMore,
}: {
  dateline: string;
  bodyText: string;
  onReadMore: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLParagraphElement | null>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    const checkOverflow = () => {
      const box = containerRef.current;
      const p = textRef.current;
      if (!box || !p) return;
      setIsTruncated(p.scrollHeight > box.clientHeight + 4);
    };

    checkOverflow();
    const raf = requestAnimationFrame(checkOverflow);
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(checkOverflow)
        : null;
    if (ro && containerRef.current) ro.observe(containerRef.current);
    if (ro && textRef.current) ro.observe(textRef.current);
    document.fonts?.ready?.then(checkOverflow).catch(() => {});

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [dateline, bodyText]);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col">
      <div
        ref={containerRef}
        className="relative flex-1 min-h-0 overflow-hidden pt-0.5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
        >
          <img
            src="/images/navanidhi_wordmark.png"
            alt=""
            className="w-52 sm:w-60 opacity-[0.09] select-none object-contain"
          />
        </div>
        <p
          ref={textRef}
          className="relative z-10 text-[15px] sm:text-[16px] leading-[1.62] text-[#111827] whitespace-pre-line"
        >
          <strong className="font-bold">{dateline}</strong>
          {bodyText}
        </p>
        {isTruncated && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 bottom-0 h-10 bg-gradient-to-t from-[#f8fafe] via-[#f8fafe]/80 to-transparent z-20"
          />
        )}
      </div>

      {isTruncated && (
        <div className="shrink-0 pt-1 flex justify-end">
          <button
            type="button"
            onClick={onReadMore}
            className="px-3 py-1 rounded-full bg-[#fee2e2] hover:bg-[#fecaca] text-[#991b1b] text-[11px] font-bold border border-[#c62828]/30 transition-colors"
          >
            పూర్తిగా చదవండి →
          </button>
        </div>
      )}
    </div>
  );
}

function WhatsAppIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.01c-.24.68-1.4 1.3-1.93 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36.2 0 .39 0 .56.01.18.01.42-.07.65.49.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.2-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.63-.07.17-.2.72-.84.91-1.13.2-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
    </svg>
  );
}

type DeckItem =
  | { kind: "news"; key: string; post: WebNewsPost; isHighlighted?: boolean }
  | { kind: "ad"; key: string; ad: WebAd };

function getAdTheme(adType: string) {
  switch (adType) {
    case "birthday":
      return {
        label: "🎂 పుట్టినరోజు శుభాకాంక్షలు",
        outerBg: "bg-[#fff1f2] border-[#fda4af]",
        barBg: "bg-[#ffe4e6] border-[#fecdd3]",
        badgeBg: "bg-[#be123c] text-white",
        stageBg: "bg-[#fff5f6]",
        ctaBg: "bg-[#be123c]",
      };
    case "anniversary":
      return {
        label: "💐 పెళ్లి రోజు శుభాకాంక్షలు",
        outerBg: "bg-[#fdf4f5] border-[#d6b384]",
        barBg: "bg-[#fae8ea] border-[#e7cbd0]",
        badgeBg: "bg-[#881337] text-[#fef3c7]",
        stageBg: "bg-[#fcf2f3]",
        ctaBg: "bg-[#881337]",
      };
    case "condolence":
      return {
        label: "వర్ధంతి / సంతాపం",
        outerBg: "bg-[#f1f5f9] border-[#cbd5e1]",
        barBg: "bg-[#e2e8f0] border-[#cbd5e1]",
        badgeBg: "bg-[#334155] text-white",
        stageBg: "bg-[#eef2f6]",
        ctaBg: "bg-[#334155]",
      };
    case "special":
      return {
        label: "",
        outerBg: "bg-white border-[#cbd5e1]",
        barBg: "bg-white border-[#e2e8f0]",
        badgeBg: "",
        stageBg: "bg-[#f8fafc]",
        ctaBg: "bg-[#1e293b]",
      };
    default:
      return {
        label: "ప్రకటన • SPONSORED",
        outerBg: "bg-[#fdf8ec] border-[#e5d5b5]",
        barBg: "bg-[#fffaf0] border-[#e7e2d8]",
        badgeBg: "bg-[#b45309] text-white",
        stageBg: "bg-[#f4efe6]",
        ctaBg: "bg-[#b45309]",
      };
  }
}

function FullScreenAdCard({
  ad,
  isActive,
  selectedMandal,
  onOpenFilter,
  onShare,
  sharing,
  pageLabel,
  canPrev,
  canNext,
  onPrev,
  onNext,
}: {
  ad: WebAd;
  isActive: boolean;
  selectedMandal: string;
  onOpenFilter: () => void;
  onShare: (ad: WebAd, imageUrl: string) => void;
  sharing: boolean;
  pageLabel: string;
  canPrev: boolean;
  canNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const images = useMemo(
    () => [ad.imageUrl, ...(ad.extraImages || [])].filter(Boolean).slice(0, 10),
    [ad.imageUrl, ad.extraImages]
  );
  const [slide, setSlide] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [peekPct, setPeekPct] = useState(0);
  const [isSlideDragging, setIsSlideDragging] = useState(false);
  const touchXRef = useRef<number | null>(null);
  const touchYRef = useRef<number | null>(null);
  const slideAxisRef = useRef<"x" | "y" | null>(null);
  const dragXRef = useRef(0);
  const hasPeekedRef = useRef(false);
  const didMoveRef = useRef(false);
  const theme = getAdTheme(ad.adType);

  useEffect(() => {
    if (slide >= images.length) setSlide(0);
  }, [images.length, slide]);

  // One-time subtle "peek" nudge when the reader lands on a multi-image ad card
  useEffect(() => {
    if (!isActive || images.length <= 1 || hasPeekedRef.current || slide !== 0) return;
    hasPeekedRef.current = true;
    const t1 = window.setTimeout(() => setPeekPct(-20), 420);
    const t2 = window.setTimeout(() => setPeekPct(0), 1020);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [isActive, images.length, slide]);

  const handleSlideTouchStart = (e: React.TouchEvent) => {
    didMoveRef.current = false;
    if (images.length <= 1 || e.touches.length !== 1) return;
    setPeekPct(0);
    touchXRef.current = e.touches[0].clientX;
    touchYRef.current = e.touches[0].clientY;
    slideAxisRef.current = null;
    dragXRef.current = 0;
  };

  const handleSlideTouchMove = (e: React.TouchEvent) => {
    if (images.length <= 1 || touchXRef.current === null || touchYRef.current === null) return;
    const dx = e.touches[0].clientX - touchXRef.current;
    const dy = e.touches[0].clientY - touchYRef.current;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
      didMoveRef.current = true;
    }

    if (slideAxisRef.current === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      slideAxisRef.current = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
    }

    if (slideAxisRef.current === "x") {
      e.stopPropagation();
      e.nativeEvent.stopPropagation();
      // Subtle rubber-band resistance at first & last slide
      const atStart = slide === 0 && dx > 0;
      const atEnd = slide === images.length - 1 && dx < 0;
      const damped = atStart || atEnd ? dx * 0.32 : dx;
      dragXRef.current = damped;
      setIsSlideDragging(true);
      setDragX(damped);
    }
  };

  const handleSlideTouchEnd = () => {
    if (slideAxisRef.current === "x") {
      const dx = dragXRef.current;
      if (dx < -48 && slide < images.length - 1) {
        setSlide((s) => Math.min(images.length - 1, s + 1));
      } else if (dx > 48 && slide > 0) {
        setSlide((s) => Math.max(0, s - 1));
      }
    }
    touchXRef.current = null;
    touchYRef.current = null;
    slideAxisRef.current = null;
    dragXRef.current = 0;
    setIsSlideDragging(false);
    setDragX(0);
  };

  const activeClickUrl = (
    slide === 0 ? ad.clickUrl : ad.extraLinks?.[slide - 1] || ""
  ).trim();

  const handlePosterClick = () => {
    if (!activeClickUrl || didMoveRef.current) return;
    if (typeof window === "undefined") return;
    const isSameOrigin =
      activeClickUrl.startsWith("/") || activeClickUrl.startsWith(window.location.origin);
    if (isSameOrigin) {
      window.location.href = activeClickUrl;
    } else {
      window.open(activeClickUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <aside className={`h-full w-full flex flex-col rounded-2xl border shadow-2xl overflow-hidden ${theme.outerBg}`}>
      <div className={`px-3.5 py-2.5 flex items-center justify-between gap-2 border-b shrink-0 ${theme.barBg}`}>
        {theme.label ? (
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide truncate ${theme.badgeBg}`}>
            {theme.label}
          </span>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-1.5 min-w-0">
          {images.length > 1 && (
            <span className="px-1.5 py-0.5 rounded bg-black/10 text-[#141413] font-mono text-[10px] font-bold shrink-0">
              {slide + 1}/{images.length}
            </span>
          )}
          <span className="px-1.5 py-0.5 rounded bg-white/70 text-[#57534e] font-mono text-[10px] font-bold shrink-0">
            {pageLabel}
          </span>
        </div>
      </div>

      <div
        onTouchStart={handleSlideTouchStart}
        onTouchMove={handleSlideTouchMove}
        onTouchEnd={handleSlideTouchEnd}
        onTouchCancel={handleSlideTouchEnd}
        onClick={handlePosterClick}
        className={`relative flex-1 min-h-0 overflow-hidden ${activeClickUrl ? "cursor-pointer" : ""} ${theme.stageBg}`}
      >
        {/* Smooth horizontal sliding track following the user's finger 1:1 */}
        <div
          className="flex h-full w-full will-change-transform"
          style={{
            transform: `translate3d(calc(-${slide * 100}% + ${peekPct}% + ${dragX}px), 0, 0)`,
            transition: isSlideDragging
              ? "none"
              : peekPct !== 0
                ? "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)"
                : "transform 340ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {images.map((imgSrc, idx) => (
            <div
              key={`${ad.adId}-slide-${idx}`}
              className="relative w-full h-full shrink-0 flex items-center justify-center overflow-hidden"
            >
              {/* Soft blurred backdrop fills edge-to-edge so there are no empty gaps */}
              <img
                aria-hidden="true"
                src={imgSrc}
                alt=""
                draggable={false}
                className="pointer-events-none absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-45 select-none"
              />
              {/* Foreground ad image shows 100% uncropped text & logo */}
              <img
                src={imgSrc}
                alt={ad.title || theme.label}
                draggable={false}
                className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain select-none"
              />
            </div>
          ))}
        </div>

        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex gap-1.5 bg-black/45 px-2.5 py-1.5 rounded-full max-w-[90%] overflow-hidden">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSlide(idx);
                }}
                aria-label={`Slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === slide ? "w-4 bg-[#facc15]" : "w-1.5 bg-white/65"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {ad.title && (
        <div className={`px-3.5 py-1.5 border-t text-center text-xs font-bold text-[#141413] truncate shrink-0 ${theme.barBg}`}>
          {ad.title}
        </div>
      )}

      <div className={`px-3.5 py-2.5 border-t flex items-center justify-between gap-2 shrink-0 ${theme.barBg}`}>
        <div className="flex items-center gap-1.5 min-w-0">
          {activeClickUrl ? (
            <a
              href={activeClickUrl}
              target={
                activeClickUrl.startsWith("/") ||
                (typeof window !== "undefined" &&
                  activeClickUrl.startsWith(window.location.origin))
                  ? undefined
                  : "_blank"
              }
              rel="noopener noreferrer"
              className={`px-3 py-1.5 rounded-full text-white text-[11px] font-bold hover:opacity-95 shadow-xs shrink-0 ${theme.ctaBg}`}
            >
              వివరాలు →
            </a>
          ) : (
            <button
              type="button"
              onClick={onOpenFilter}
              className="px-2.5 py-1.5 rounded-full border border-[#d6d3d1] bg-white text-[#141413] text-[11px] font-bold max-w-[115px] truncate shrink-0"
            >
              📍 {selectedMandal === "All" ? "అన్నీ" : selectedMandal}
            </button>
          )}
          {activeClickUrl && (
            <button
              type="button"
              onClick={onOpenFilter}
              className="px-2 py-1.5 rounded-full border border-[#d6d3d1] bg-white text-[#141413] text-[11px] font-bold max-w-[96px] truncate shrink-0"
            >
              📍 {selectedMandal === "All" ? "అన్నీ" : selectedMandal}
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={sharing}
            onClick={() => onShare(ad, images[slide] || ad.imageUrl)}
            aria-label="Share on WhatsApp"
            title="WhatsApp లో షేర్ చేయండి"
            className="h-8 px-2.5 rounded-full bg-[#16a34a] disabled:opacity-60 text-white text-[11px] font-bold hover:opacity-95 shadow-xs shrink-0 inline-flex items-center justify-center gap-1"
          >
            {sharing ? "..." : <WhatsAppIcon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            disabled={!canPrev}
            onClick={onPrev}
            aria-label="Previous page"
            className="w-7 h-7 rounded-full border border-[#d6d3d1] bg-white text-[#141413] text-xs font-bold disabled:opacity-30 flex items-center justify-center"
          >
            ↑
          </button>
          <button
            type="button"
            disabled={!canNext}
            onClick={onNext}
            aria-label="Next page"
            className="w-7 h-7 rounded-full border border-[#d6d3d1] bg-white text-[#141413] text-xs font-bold disabled:opacity-30 flex items-center justify-center"
          >
            ↓
          </button>
        </div>
      </div>
    </aside>
  );
}

const FLIP_COMMIT_PX = 28;
const FLIP_DURATION_MS = 460;
const SNAP_DURATION_MS = 200;

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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
  const [filterOpen, setFilterOpen] = useState(false);
  const [readMorePost, setReadMorePost] = useState<WebNewsPost | null>(null);
  const [posts, setPosts] = useState<WebNewsPost[]>(initialPosts);
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [ads, setAds] = useState<WebAd[]>(initialAds);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sharingPostId, setSharingPostId] = useState<string | null>(null);
  const [sharingAdId, setSharingAdId] = useState<string | null>(null);

  // Center-fold 3D book flip reader state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipState, setFlipState] = useState<{
    dir: "next" | "prev";
    progress: number; // 0..1
    toIndex: number;
    fromScrollTop: number;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [stageHeight, setStageHeight] = useState(720);

  // Pull-to-Refresh state (active on page 1)
  const [pullY, setPullY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const PULL_THRESHOLD_PX = 58;

  const stageRef = useRef<HTMLDivElement | null>(null);
  const activeScrollRef = useRef<HTMLDivElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchLockedModeRef = useRef<"scroll" | "flip" | "pull" | null>(null);
  const touchStartTimeRef = useRef<number>(0);
  const pullYRef = useRef(0);
  const wheelLockRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const animatingRef = useRef(false);
  const dragProgressRef = useRef<{
    dir: "next" | "prev";
    progress: number;
    fromScrollTop: number;
  } | null>(null);
  const fromScrollTopRef = useRef(0);
  const viewedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    const updateSize = () => {
      if (stageRef.current) {
        setStageHeight(stageRef.current.clientHeight || window.innerHeight - 56);
      }
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  const detailAd = useMemo(() => {
    if (!highlightedPost) return null;
    const mandalSpecific = ads.filter(
      (a) => a.adType === "detail" && a.targetMandal === highlightedPost.mandal
    );
    const pool =
      mandalSpecific.length > 0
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
    () =>
      ads.filter(
        (a) =>
          a.adType !== "detail" &&
          a.adType !== "popup_daily" &&
          a.adType !== "popup_always"
      ),
    [ads]
  );

  const [activePopupAd, setActivePopupAd] = useState<WebAd | null>(null);
  const popupCheckedRef = useRef<string>("");

  useEffect(() => {
    const popupAd = ads.find(
      (a) => a.adType === "popup_daily" || a.adType === "popup_always"
    );
    if (!popupAd || !popupAd.imageUrl) return;
    if (popupCheckedRef.current === popupAd.adId) return;
    popupCheckedRef.current = popupAd.adId;

    if (popupAd.adType === "popup_daily") {
      try {
        const today = new Date().toLocaleDateString("en-CA");
        const key = `navanidhi_popup_seen_${popupAd.adId}`;
        if (window.localStorage.getItem(key) === today) return;
        window.localStorage.setItem(key, today);
      } catch {
        // Ignore storage restrictions and still show the popup once per load
      }
    }
    setActivePopupAd(popupAd);
  }, [ads]);

  const visiblePosts = useMemo(() => {
    if (!highlightedPost || selectedMandal !== "All") return posts;
    return posts.filter((p) => p.postId !== highlightedPost.postId);
  }, [posts, highlightedPost, selectedMandal]);

  const deckItems = useMemo<DeckItem[]>(() => {
    const items: DeckItem[] = [];
    if (highlightedPost && selectedMandal === "All") {
      items.push({
        kind: "news",
        key: `hi-${highlightedPost.postId}`,
        post: highlightedPost,
        isHighlighted: true,
      });
      if (detailAd) {
        items.push({
          kind: "ad",
          key: `detail-ad-${detailAd.adId}`,
          ad: detailAd,
        });
      }
    }

    const firstPageAds = feedAds.filter((a) => (a.showAfterNews ?? 4) === 0);
    firstPageAds.forEach((ad, adIdx) => {
      items.push({
        kind: "ad",
        key: `ad-first-${ad.adId}-${adIdx}`,
        ad,
      });
    });

    visiblePosts.forEach((post, idx) => {
      items.push({ kind: "news", key: `news-${post.postId}`, post });
      const matchingAds = feedAds.filter(
        (a) => (a.showAfterNews ?? 4) === idx + 1
      );
      matchingAds.forEach((ad, adIdx) => {
        items.push({
          kind: "ad",
          key: `ad-${ad.adId}-${idx}-${adIdx}`,
          ad,
        });
      });
    });

    return items;
  }, [highlightedPost, selectedMandal, detailAd, visiblePosts, feedAds]);

  // Clamp index if deck shrinks
  useEffect(() => {
    if (deckItems.length > 0 && currentIndex >= deckItems.length) {
      setCurrentIndex(deckItems.length - 1);
    }
  }, [deckItems.length, currentIndex]);

  // Track view count once per active news card
  useEffect(() => {
    const active = deckItems[currentIndex];
    if (active?.kind === "news" && active.post.postId) {
      if (!viewedIdsRef.current.has(active.post.postId)) {
        viewedIdsRef.current.add(active.post.postId);
        fetch(`/api/news/${active.post.postId}/view`, { method: "POST" }).catch(() => {});
      }
    }
  }, [currentIndex, deckItems]);

  const loadMore = useCallback(async () => {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetch(
        `/api/news?mandal=${encodeURIComponent(selectedMandal)}&limit=10&cursor=${encodeURIComponent(nextCursor)}`
      );
      const data = await res.json();
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.postId));
        const fresh = (data.posts || []).filter((p: WebNewsPost) => !seen.has(p.postId));
        return [...prev, ...fresh];
      });
      setNextCursor(data.nextCursor || null);
      setHasMore(Boolean(data.hasMore));
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, nextCursor, loadingMore, selectedMandal]);

  // Auto-fetch more news before user reaches the end
  useEffect(() => {
    if (deckItems.length > 0 && currentIndex >= deckItems.length - 3 && hasMore) {
      loadMore();
    }
  }, [currentIndex, deckItems.length, hasMore, loadMore]);

  const refreshLatest = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    setPullY(54);
    pullYRef.current = 54;
    try {
      const [nRes, aRes] = await Promise.all([
        fetch(`/api/news?mandal=${encodeURIComponent(selectedMandal)}&limit=10`, {
          cache: "no-store",
        }),
        fetch(`/api/ads?mandal=${encodeURIComponent(selectedMandal)}`, {
          cache: "no-store",
        }),
      ]);
      const nData = await nRes.json();
      const aData = await aRes.json();
      setPosts(nData.posts || []);
      setNextCursor(nData.nextCursor || null);
      setHasMore(Boolean(nData.hasMore));
      setAds(aData.ads || []);
      setCurrentIndex(0);
      if (activeScrollRef.current) {
        activeScrollRef.current.scrollTop = 0;
      }
    } finally {
      window.setTimeout(() => {
        setRefreshing(false);
        setPullY(0);
        pullYRef.current = 0;
      }, 280);
    }
  }, [refreshing, selectedMandal]);

  async function changeMandal(mandal: string) {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    animatingRef.current = false;
    dragProgressRef.current = null;
    setSelectedMandal(mandal);
    setFilterOpen(false);
    setCurrentIndex(0);
    setFlipState(null);
    setIsDragging(false);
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

  const animateFlipTo = useCallback(
    (
      dir: "next" | "prev",
      fromProgress: number,
      targetProgress: 0 | 1,
      durationMs: number,
      toIndex: number,
      useEaseInOut: boolean,
      fromScrollTop: number
    ) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      animatingRef.current = true;
      setIsDragging(false);

      const startTime = performance.now();
      const step = (now: number) => {
        const rawT = Math.min(1, (now - startTime) / durationMs);
        const eased = useEaseInOut ? easeInOutCubic(rawT) : easeOutCubic(rawT);
        const nextP = fromProgress + (targetProgress - fromProgress) * eased;

        if (rawT >= 1) {
          rafRef.current = null;
          animatingRef.current = false;
          dragProgressRef.current = null;
          if (targetProgress === 1) {
            setCurrentIndex(toIndex);
            setFlipState(null);
            requestAnimationFrame(() => {
              if (activeScrollRef.current) {
                activeScrollRef.current.scrollTop = 0;
              }
            });
          } else {
            setFlipState(null);
            requestAnimationFrame(() => {
              if (activeScrollRef.current) {
                activeScrollRef.current.scrollTop = fromScrollTop;
              }
            });
          }
          return;
        }

        setFlipState({
          dir,
          progress: Math.max(0, Math.min(1, nextP)),
          toIndex,
          fromScrollTop,
        });
        rafRef.current = requestAnimationFrame(step);
      };

      rafRef.current = requestAnimationFrame(step);
    },
    []
  );

  const commitFlip = useCallback(
    (dir: "next" | "prev", startProgress = 0, fromScrollTop?: number) => {
      if (animatingRef.current) return;
      const toIndex =
        dir === "next"
          ? Math.min(deckItems.length - 1, currentIndex + 1)
          : Math.max(0, currentIndex - 1);
      if (toIndex === currentIndex) return;

      const capturedScroll =
        fromScrollTop ?? activeScrollRef.current?.scrollTop ?? fromScrollTopRef.current ?? 0;
      const remaining = Math.max(0.25, 1 - startProgress);
      const duration = Math.round(FLIP_DURATION_MS * remaining);
      animateFlipTo(
        dir,
        startProgress,
        1,
        Math.max(220, duration),
        toIndex,
        startProgress === 0,
        capturedScroll
      );
    },
    [animateFlipTo, currentIndex, deckItems.length]
  );

  const snapBack = useCallback(
    (dir: "next" | "prev", startProgress: number, fromScrollTop?: number) => {
      const toIndex =
        dir === "next"
          ? Math.min(deckItems.length - 1, currentIndex + 1)
          : Math.max(0, currentIndex - 1);
      const capturedScroll =
        fromScrollTop ?? activeScrollRef.current?.scrollTop ?? fromScrollTopRef.current ?? 0;
      if (startProgress <= 0.01) {
        dragProgressRef.current = null;
        setIsDragging(false);
        setFlipState(null);
        return;
      }
      animateFlipTo(
        dir,
        startProgress,
        0,
        SNAP_DURATION_MS,
        toIndex,
        false,
        capturedScroll
      );
    },
    [animateFlipTo, currentIndex, deckItems.length]
  );

  const readMoreScrollRef = useRef<HTMLDivElement | null>(null);
  const readMoreTouchYRef = useRef<number | null>(null);
  const readMoreStartAtBottomRef = useRef(false);
  const readMoreStartAtTopRef = useRef(false);

  const handleReadMoreNext = useCallback(() => {
    const nextIdx = currentIndex + 1;
    setReadMorePost(null);
    if (nextIdx < deckItems.length) {
      requestAnimationFrame(() => {
        commitFlip("next", 0);
      });
    }
  }, [commitFlip, currentIndex, deckItems.length]);

  const handleReadMorePrev = useCallback(() => {
    const prevIdx = currentIndex - 1;
    setReadMorePost(null);
    if (prevIdx >= 0) {
      requestAnimationFrame(() => {
        commitFlip("prev", 0);
      });
    }
  }, [commitFlip, currentIndex]);

  // Native touch listener on Read More full article view:
  // scroll freely inside the article, and at the bottom swipe up -> flips straight to NEXT news!
  useEffect(() => {
    if (!readMorePost) return;
    const el = readMoreScrollRef.current;
    if (!el) return;

    const onStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      readMoreTouchYRef.current = e.touches[0].clientY;
      readMoreStartAtBottomRef.current =
        el.scrollTop + el.clientHeight >= el.scrollHeight - 12;
      readMoreStartAtTopRef.current = el.scrollTop <= 12;
    };

    const onMove = (e: TouchEvent) => {
      if (readMoreTouchYRef.current === null) return;
      const dy = e.touches[0].clientY - readMoreTouchYRef.current;
      const atBottomNow = el.scrollTop + el.clientHeight >= el.scrollHeight - 12;
      const atTopNow = el.scrollTop <= 12;

      // Started near bottom and swiped up -> flip directly to next news!
      if (dy < -28 && (readMoreStartAtBottomRef.current || atBottomNow)) {
        if (e.cancelable) e.preventDefault();
        readMoreTouchYRef.current = null;
        if (currentIndexRef.current < deckLengthRef.current - 1) {
          setReadMorePost(null);
          requestAnimationFrame(() => commitFlipRef.current("next", 0));
        }
        return;
      }

      // Started near top and swiped down -> flip back to previous news!
      if (dy > 32 && (readMoreStartAtTopRef.current || atTopNow)) {
        if (e.cancelable) e.preventDefault();
        readMoreTouchYRef.current = null;
        if (currentIndexRef.current > 0) {
          setReadMorePost(null);
          requestAnimationFrame(() => commitFlipRef.current("prev", 0));
        } else {
          setReadMorePost(null);
        }
      }
    };

    const onEnd = () => {
      readMoreTouchYRef.current = null;
    };

    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
    };
  }, [readMorePost]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (filterOpen) return;
      if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === "j") {
        e.preventDefault();
        if (readMorePost) {
          handleReadMoreNext();
        } else {
          commitFlip("next");
        }
      } else if (e.key === "ArrowUp" || e.key === "PageUp" || e.key === "k") {
        e.preventDefault();
        if (readMorePost) {
          handleReadMorePrev();
        } else {
          commitFlip("prev");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commitFlip, filterOpen, readMorePost, handleReadMoreNext, handleReadMorePrev]);

  // Keep refs synced for native non-passive touch listeners (so Android Chrome never scrolls outer page)
  const currentIndexRef = useRef(currentIndex);
  const deckLengthRef = useRef(deckItems.length);
  const filterOpenRef = useRef(filterOpen);
  const readMoreOpenRef = useRef(Boolean(readMorePost));
  const refreshingRef = useRef(refreshing);
  const stageHeightRef = useRef(stageHeight);
  const commitFlipRef = useRef(commitFlip);
  const snapBackRef = useRef(snapBack);
  const refreshLatestRef = useRef(refreshLatest);

  useEffect(() => { currentIndexRef.current = currentIndex; }, [currentIndex]);
  useEffect(() => { deckLengthRef.current = deckItems.length; }, [deckItems.length]);
  useEffect(() => { filterOpenRef.current = filterOpen; }, [filterOpen]);
  useEffect(() => { readMoreOpenRef.current = Boolean(readMorePost); }, [readMorePost]);
  useEffect(() => { refreshingRef.current = refreshing; }, [refreshing]);
  useEffect(() => { stageHeightRef.current = stageHeight; }, [stageHeight]);
  useEffect(() => { commitFlipRef.current = commitFlip; }, [commitFlip]);
  useEffect(() => { snapBackRef.current = snapBack; }, [snapBack]);
  useEffect(() => { refreshLatestRef.current = refreshLatest; }, [refreshLatest]);

  // Native non-passive touch handlers (100% pure flip & pull-to-refresh — zero scroll conflict!)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (animatingRef.current || filterOpenRef.current || readMoreOpenRef.current) return;
      if (e.touches.length !== 1) return;
      touchStartYRef.current = e.touches[0].clientY;
      touchStartXRef.current = e.touches[0].clientX;
      touchStartTimeRef.current = Date.now();
      touchLockedModeRef.current = null;
      dragProgressRef.current = null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (
        touchStartYRef.current === null ||
        touchStartXRef.current === null ||
        animatingRef.current ||
        filterOpenRef.current ||
        readMoreOpenRef.current
      ) {
        return;
      }
      const dy = e.touches[0].clientY - touchStartYRef.current;
      const dx = e.touches[0].clientX - touchStartXRef.current;

      if (touchLockedModeRef.current === null) {
        if (Math.abs(dy) < 4 && Math.abs(dx) < 4) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.4) {
          touchLockedModeRef.current = "scroll";
          return;
        }

        const idx = currentIndexRef.current;
        const len = deckLengthRef.current;

        if (dy > 0 && idx === 0 && !refreshingRef.current) {
          touchLockedModeRef.current = "pull";
        } else if ((dy < 0 && idx < len - 1) || (dy > 0 && idx > 0)) {
          touchLockedModeRef.current = "flip";
        } else {
          if (e.cancelable) e.preventDefault();
          return;
        }
      }

      if (touchLockedModeRef.current === "pull") {
        if (e.cancelable) e.preventDefault();
        const damped = Math.min(92, Math.max(0, dy * 0.55));
        pullYRef.current = damped;
        setPullY(damped);
        return;
      }

      if (touchLockedModeRef.current === "flip") {
        if (e.cancelable) e.preventDefault();
        const idx = currentIndexRef.current;
        const len = deckLengthRef.current;
        const dir: "next" | "prev" = dy < 0 ? "next" : "prev";
        if (dir === "next" && idx >= len - 1) return;
        if (dir === "prev" && idx <= 0) return;

        // Instant auto-complete on a single small swipe — never stops mid-fold!
        if (Math.abs(dy) >= 22) {
          touchStartYRef.current = null;
          touchStartXRef.current = null;
          touchLockedModeRef.current = null;
          dragProgressRef.current = null;
          commitFlipRef.current(dir, 0);
          return;
        }
      }
    };

    const onTouchEnd = () => {
      if (touchLockedModeRef.current === "pull") {
        if (pullYRef.current >= PULL_THRESHOLD_PX) {
          refreshLatestRef.current();
        } else {
          setPullY(0);
          pullYRef.current = 0;
        }
      } else if (touchLockedModeRef.current === "flip" && dragProgressRef.current) {
        const { dir, progress, fromScrollTop } = dragProgressRef.current;
        const elapsed = Math.max(1, Date.now() - touchStartTimeRef.current);
        const foldDistance = Math.max(180, stageHeightRef.current * 0.36);
        const dragPx = progress * foldDistance;
        const screenFraction = dragPx / Math.max(1, stageHeightRef.current);
        const velocity = dragPx / elapsed;
        const shouldCommit =
          screenFraction >= 0.14 || dragPx >= FLIP_COMMIT_PX || velocity > 0.18;

        if (shouldCommit) {
          commitFlipRef.current(dir, progress, fromScrollTop);
        } else {
          snapBackRef.current(dir, progress, fromScrollTop);
        }
      }
      touchStartYRef.current = null;
      touchStartXRef.current = null;
      touchLockedModeRef.current = null;
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  // Desktop mouse wheel support (1 wheel gesture = 1 instant flip)
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (animatingRef.current || filterOpen || readMorePost || wheelLockRef.current) return;
    if (Math.abs(e.deltaY) < 28) return;

    if (e.deltaY > 0) {
      if (currentIndex < deckItems.length - 1) {
        wheelLockRef.current = true;
        commitFlip("next");
        window.setTimeout(() => {
          wheelLockRef.current = false;
        }, FLIP_DURATION_MS + 100);
      }
    } else if (e.deltaY < 0) {
      if (currentIndex > 0) {
        wheelLockRef.current = true;
        commitFlip("prev");
        window.setTimeout(() => {
          wheelLockRef.current = false;
        }, FLIP_DURATION_MS + 100);
      }
    }
  };

  // === Paper-Cutting Poster Share Generator (preserved 1:1) ===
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
      const targetFont = (post.fontFamily || "").trim() || "Mandali";
      const canvasFontFamily = `"${targetFont}", "Mandali", "Noto Sans Telugu", sans-serif`;

      // Explicitly load the target font (and Mandali fallback) before measuring/drawing on Canvas.
      // Mandali on Google Fonts ships weight 400 only, so we explicitly load weight 400 before canvas draw.
      if (typeof document !== "undefined" && document.fonts?.load) {
        await Promise.allSettled([
          document.fonts.load(`400 40px "${targetFont}"`),
          document.fonts.load('400 40px "Mandali"'),
          document.fonts.load('400 30px "Mandali"'),
        ]);
      }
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

      mCtx.font = `700 40px ${canvasFontFamily}`;
      const headLines = wrapCanvasLines(mCtx, post.headline, boxW).slice(0, 3);
      mCtx.font = `700 28px ${canvasFontFamily}`;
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
      mCtx.font = `400 30px ${canvasFontFamily}`;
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
      ctx.font = `600 21px ${canvasFontFamily}`;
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
      ctx.font = `700 40px ${canvasFontFamily}`;
      ctx.textAlign = "center";
      for (const line of headLines) {
        ctx.fillText(line, W / 2, by + 34);
        by += 48;
      }
      if (subLines.length > 0) {
        by += 4;
        ctx.fillStyle = "#b91c1c";
        ctx.font = `700 28px ${canvasFontFamily}`;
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
      ctx.font = `400 30px ${canvasFontFamily}`;
      for (const line of bodyLines) {
        ctx.fillText(line, pad + boxPad, by + 28);
        by += 42;
      }

      y += boxH + 18;
      ctx.fillStyle = "#d1d5db";
      ctx.fillRect(pad, y, innerW, 2);
      ctx.fillStyle = "#111827";
      ctx.font = `700 23px ${canvasFontFamily}`;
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
    const shortCode = post.postId.slice(0, 8);
    const shareUrl = `${window.location.origin}/n/${shortCode}`;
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

  async function buildAdShareFile(ad: WebAd, imageUrl: string): Promise<File | null> {
    try {
      const adSrc = imageUrl
        ? imageUrl.startsWith(window.location.origin) ||
          imageUrl.startsWith("/") ||
          imageUrl.startsWith("data:")
          ? imageUrl
          : `/api/media/proxy?url=${encodeURIComponent(imageUrl)}`
        : "";
      const [adImg, logoImg] = await Promise.all([
        adSrc ? loadCanvasImg(adSrc) : Promise.resolve(null),
        loadCanvasImg("/images/navanidhi_wordmark.png"),
      ]);
      if (!adImg || adImg.width <= 0 || adImg.height <= 0) return null;

      const maxW = 840;
      const maxH = 1600;
      const scale = Math.min(maxW / adImg.width, maxH / adImg.height);
      const drawW = Math.round(adImg.width * scale);
      const drawH = Math.round(adImg.height * scale);
      const W = drawW;
      const footerH = 72;
      const padX = Math.max(16, Math.round(W * 0.03));
      const H = drawH + footerH;

      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;

      ctx.fillStyle = "#fffaf0";
      ctx.fillRect(0, 0, W, H);

      // Draw poster edge-to-edge with zero white side bars
      ctx.drawImage(adImg, 0, 0, drawW, drawH);

      const fy = drawH;
      ctx.fillStyle = "#e7e2d8";
      ctx.fillRect(0, fy, W, 2);

      if (logoImg && logoImg.height > 0) {
        const lh = Math.min(44, Math.round(W * 0.075));
        const lw = Math.round((logoImg.width * lh) / logoImg.height);
        ctx.drawImage(logoImg, padX, fy + Math.round((footerH - lh) / 2), lw, lh);
      }
      ctx.fillStyle = "#57534e";
      const fontSize = Math.max(16, Math.min(20, Math.round(W * 0.028)));
      ctx.font = `700 ${fontSize}px "Noto Sans Telugu", "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = "right";
      ctx.fillText("news.navanidhi.org", W - padX, fy + Math.round(footerH / 2 + fontSize * 0.35));

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) return null;
      return new File([blob], `navanidhi_ad_${ad.adId.slice(0, 8)}.png`, {
        type: "image/png",
      });
    } catch {
      return null;
    }
  }

  async function shareAdOnWhatsApp(ad: WebAd, imageUrl: string) {
    const title = ad.title?.trim() || "ప్రకటన • నవనిధి లోకల్ న్యూస్";
    const lines = [title];
    if (ad.clickUrl?.trim()) {
      lines.push(`వివరాలు: ${ad.clickUrl.trim()}`);
    }
    lines.push(`\nమరిన్ని స్థానిక వార్తలకు:\n${window.location.origin}`);
    const text = lines.join("\n");

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      setSharingAdId(ad.adId);
      try {
        const file = await buildAdShareFile(ad, imageUrl);
        if (
          file &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] })
        ) {
          await navigator.share({ files: [file], text });
          return;
        }
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
      } finally {
        setSharingAdId(null);
      }
    }

    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  const activeItem = deckItems[currentIndex] || null;
  const targetItem = flipState ? deckItems[flipState.toIndex] || null : null;
  const isFlipping = Boolean(flipState && activeItem && targetItem);
  const flipDir = flipState?.dir ?? "next";
  const flipP = flipState?.progress ?? 0; // 0..1
  const foldShadowStrength = Math.sin(flipP * Math.PI); // 0 -> 1 -> 0 at midpoint (90deg)

  const renderNewsCard = (
    post: WebNewsPost,
    isActive: boolean,
    isHighlighted?: boolean,
    scrollOffset = 0
  ) => {
    const postDateStr = new Date(post.createdAt).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const canPrev = currentIndex > 0;
    const canNext = currentIndex < deckItems.length - 1;
    const dateline = `${post.mandal || post.district}, ${postDateStr} (నవనిధి): `;

    return (
      <article className="h-full w-full flex flex-col bg-white rounded-2xl border border-[#cbd5e1] shadow-2xl overflow-hidden">
        {/* Non-scrolling crisp paper-cut card (Read More opens full article sheet) */}
        <div
          ref={isActive ? activeScrollRef : undefined}
          className="flex-1 min-h-0 overflow-hidden p-3 sm:p-4 flex flex-col gap-2"
        >
          {/* Newspaper Masthead matching Mobile App & Shared Poster */}
          <div className="flex items-center justify-between gap-2 shrink-0">
            <img
              src="/images/navanidhi_wordmark.png"
              alt="నవనిధి"
              className="h-8 sm:h-9 w-auto object-contain shrink-0"
            />
            <div className="flex flex-col items-end gap-0.5 text-right">
              {isHighlighted && (
                <span className="px-2 py-0.5 rounded-full bg-[#c62828] text-white text-[9px] font-bold">
                  షేర్ చేసిన వార్త
                </span>
              )}
              <span className="text-[11px] font-semibold text-[#4b5563]">
                {post.mandal}, {post.district} • {postDateStr}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-[2px] shrink-0">
            <div className="h-[2px] bg-[#111827]" />
            <div className="h-[1px] bg-black/50" />
          </div>

          {/* Ice-Blue News Content Box with Mandali Font */}
          <div
            className="flex-1 min-h-0 rounded-xl bg-[#f8fafe] p-3 flex flex-col gap-2 overflow-hidden"
            style={{ fontFamily: '"Mandali", "Noto Sans Telugu", sans-serif' }}
          >
            <h1 className="text-center text-[18px] sm:text-[21px] font-bold leading-snug text-[#111827] line-clamp-2 shrink-0">
              {post.headline}
            </h1>
            {post.subHeading && (
              <h2 className="text-center text-[13px] sm:text-[14px] font-bold leading-snug text-[#b91c1c] line-clamp-1 shrink-0">
                {post.subHeading}
              </h2>
            )}

            {post.imageUrl && (
              <div className="w-full border border-black/40 bg-white overflow-hidden rounded-sm shrink-0">
                <img
                  src={post.imageUrl}
                  alt={post.headline}
                  className="w-full h-auto max-h-[30dvh] object-contain mx-auto"
                />
              </div>
            )}

            {/* Dynamic News Body Preview — fills all available card height */}
            <CardBodyPreview
              dateline={dateline}
              bodyText={post.bodyText || ""}
              onReadMore={() => setReadMorePost(post)}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#6b7280] px-1 shrink-0">
            <div className="flex items-center gap-2">
              <span className="font-mono">👁 {post.viewsCount}</span>
              <span className="px-1.5 py-0.5 rounded bg-[#f1f5f9] text-[#475569] font-mono text-[10px] font-bold">
                {currentIndex + 1}/{deckItems.length}
              </span>
            </div>
            {canNext && (
              <span className="text-[#9ca3af] font-semibold">
                పైకి స్వైప్ చేయండి ↑
              </span>
            )}
          </div>
        </div>

        {/* Fixed Bottom Bar: Reporter + Mandal Filter + Paper-Cut Share + Arrows */}
        <div className="px-3 py-2.5 border-t border-black/15 bg-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {post.reporterPhotoUrl ? (
              <img
                src={post.reporterPhotoUrl}
                alt={post.reporterName}
                className="w-8 h-8 rounded-full object-cover border border-[#1e293b]/25 shrink-0"
              />
            ) : (
              <span className="w-8 h-8 rounded-full bg-[#1e293b] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {(post.reporterName || "R").slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-[#111827] truncate">
                {post.reporterName} News
              </div>
              <button
                type="button"
                onClick={() => setFilterOpen(true)}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-[#c62828] hover:underline truncate max-w-[130px]"
              >
                <span>📍</span>
                <span className="truncate">
                  {selectedMandal === "All" ? "అన్ని మండలాలు ▾" : `${selectedMandal} ▾`}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={sharingPostId === post.postId}
              onClick={() => shareOnWhatsApp(post)}
              aria-label="Share on WhatsApp"
              title="WhatsApp లో షేర్ చేయండి"
              className="h-8 px-2.5 rounded-full bg-[#16a34a] disabled:opacity-60 text-white text-[11px] font-bold hover:opacity-95 shadow-xs inline-flex items-center justify-center gap-1"
            >
              {sharingPostId === post.postId ? (
                "..."
              ) : (
                <WhatsAppIcon className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              disabled={!canPrev}
              onClick={() => commitFlip("prev")}
              aria-label="Previous news"
              className="w-7 h-7 rounded-full border border-[#d6d3d1] bg-[#f8fafc] text-[#141413] text-xs font-bold disabled:opacity-30 flex items-center justify-center"
            >
              ↑
            </button>
            <button
              type="button"
              disabled={!canNext}
              onClick={() => commitFlip("next")}
              aria-label="Next news"
              className="w-7 h-7 rounded-full border border-[#d6d3d1] bg-[#f8fafc] text-[#141413] text-xs font-bold disabled:opacity-30 flex items-center justify-center"
            >
              ↓
            </button>
          </div>
        </div>
      </article>
    );
  };

  const renderDeckItem = (item: DeckItem, isActive: boolean, scrollOffset = 0) => {
    if (item.kind === "ad") {
      return (
        <FullScreenAdCard
          ad={item.ad}
          isActive={isActive}
          selectedMandal={selectedMandal}
          onOpenFilter={() => setFilterOpen(true)}
          onShare={shareAdOnWhatsApp}
          sharing={sharingAdId === item.ad.adId}
          pageLabel={`${currentIndex + 1}/${deckItems.length}`}
          canPrev={currentIndex > 0}
          canNext={currentIndex < deckItems.length - 1}
          onPrev={() => commitFlip("prev")}
          onNext={() => commitFlip("next")}
        />
      );
    }
    return renderNewsCard(item.post, isActive, item.isHighlighted, scrollOffset);
  };

  const tickerItems = posts.slice(0, 10);

  return (
    <div className="navanidhi-reader-lock fixed inset-0 w-full overflow-hidden bg-[#18181b] text-[#141413] flex flex-col select-none">
      {/* Editorial Crimson Masthead with Breaking News Scrolling Ticker */}
      <header className="relative z-40 bg-[#c62828] text-white border-b border-[#a61d1d] shrink-0">
        <div className="max-w-lg mx-auto px-3 py-2 flex items-center relative overflow-hidden">
          <Link
            href="/"
            onClick={() => {
              if (selectedMandal !== "All") {
                changeMandal("All");
              } else {
                setCurrentIndex(0);
              }
            }}
            className="relative z-10 flex items-center bg-[#c62828] pr-3 shrink-0 shadow-[6px_0_12px_-2px_#c62828]"
          >
            <img
              src="/images/navanidhi_wordmark.png"
              alt="నవనిధి"
              className="h-8 w-auto object-contain shrink-0"
            />
          </Link>

          <div className="ticker-wrap flex-1 min-w-0 overflow-hidden">
            <div className="ticker-track items-center gap-6 text-xs font-semibold text-[#fef3c7]">
              {tickerItems.length > 0 ? (
                [...tickerItems, ...tickerItems].map((p, i) => (
                  <button
                    key={`${p.postId}-${i}`}
                    type="button"
                    onClick={() => {
                      const idx = deckItems.findIndex(
                        (d) => d.kind === "news" && d.post.postId === p.postId
                      );
                      if (idx >= 0) {
                        setCurrentIndex(idx);
                        if (activeScrollRef.current) {
                          activeScrollRef.current.scrollTop = 0;
                        }
                      }
                    }}
                    className="inline-flex items-center gap-2 whitespace-nowrap hover:text-white transition-colors"
                  >
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#991b1b] text-white font-bold">
                      {p.mandal}
                    </span>
                    <span>{p.headline}</span>
                    <span className="text-[#fca5a5]">•</span>
                  </button>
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

      {/* Mobile-App Style Bottom Sheet for Mandal Filter & Legal Links */}
      {filterOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50"
            onClick={() => setFilterOpen(false)}
          />
          <div className="fixed left-0 right-0 bottom-0 z-50 flex justify-center">
            <div className="w-full max-w-lg rounded-t-3xl bg-[#faf8f4] text-[#141413] border-t border-[#e7e2d8] shadow-2xl px-5 pt-3 pb-6 flex flex-col gap-3.5">
              <div className="w-10 h-1 rounded-full bg-[#d6d3d1] mx-auto" />
              <div className="flex items-center justify-between">
                <span className="text-sm font-extrabold text-[#141413]">
                  📍 మండలం ఎంచుకోండి
                </span>
                <button
                  type="button"
                  onClick={() => setFilterOpen(false)}
                  className="px-2.5 py-1 rounded-full bg-[#f4efe6] text-xs font-bold text-[#c62828]"
                >
                  మూసివేయండి ✕
                </button>
              </div>
              <div className="flex flex-wrap gap-2 max-h-[42dvh] overflow-y-auto">
                {["All", ...mandals].map((m) => {
                  const active = selectedMandal === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => changeMandal(m)}
                      className={`px-3.5 py-2 rounded-full text-xs font-bold border transition-colors ${
                        active
                          ? "bg-[#c62828] text-white border-[#c62828]"
                          : "bg-white text-[#141413] border-[#e7e2d8] hover:bg-[#f4efe6]"
                      }`}
                    >
                      {m === "All" ? "అన్నీ (All)" : m}
                    </button>
                  );
                })}
              </div>
              <div className="pt-2.5 border-t border-[#e7e2d8] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-bold text-[#c62828]">
                <Link href="/privacy" className="hover:underline">
                  Privacy Policy
                </Link>
                <span className="text-[#d6d3d1]">•</span>
                <Link href="/terms" className="hover:underline">
                  Terms &amp; Conditions
                </Link>
                <span className="text-[#d6d3d1]">•</span>
                <Link href="/grievance" className="hover:underline">
                  Grievance &amp; Contact
                </Link>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Inline Full Article View inside the SAME card stage (no popup close needed!) */}
      {/* Full-Screen Vertical Paper-Fold Deck */}
      <main
        ref={stageRef}
        onWheel={handleWheel}
        className="paper-deck-stage relative flex-1 min-h-0 w-full max-w-lg mx-auto p-2 sm:p-3 overflow-hidden"
      >
        {readMorePost ? (() => {
          const rmDateStr = new Date(readMorePost.createdAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          });
          const canPrevRm = currentIndex > 0;
          const canNextRm = currentIndex < deckItems.length - 1;
          return (
            <article className="h-full w-full flex flex-col bg-white rounded-2xl border border-[#cbd5e1] shadow-2xl overflow-hidden">
              {/* Same Paper-Cut Scrollable Reading Area */}
              <div
                ref={readMoreScrollRef}
                style={{ touchAction: "pan-y" }}
                className="flex-1 min-h-0 overflow-y-auto overscroll-none no-scrollbar p-3 sm:p-4 flex flex-col gap-2.5"
              >
                {/* Exact Same Newspaper Masthead */}
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <img
                    src="/images/navanidhi_wordmark.png"
                    alt="నవనిధి"
                    className="h-8 sm:h-9 w-auto object-contain shrink-0"
                  />
                  <span className="text-[11px] font-semibold text-[#4b5563] text-right">
                    {readMorePost.mandal}, {readMorePost.district} • {rmDateStr}
                  </span>
                </div>

                <div className="flex flex-col gap-[2px] shrink-0">
                  <div className="h-[2px] bg-[#111827]" />
                  <div className="h-[1px] bg-black/50" />
                </div>

                {/* Exact Same Ice-Blue News Content Box with Mandali Font */}
                <div
                  className="rounded-xl bg-[#f8fafe] p-3 sm:p-3.5 flex flex-col gap-2.5"
                  style={{ fontFamily: '"Mandali", "Noto Sans Telugu", sans-serif' }}
                >
                  <h1 className="text-center text-[18px] sm:text-[21px] font-bold leading-snug text-[#111827]">
                    {readMorePost.headline}
                  </h1>
                  {readMorePost.subHeading && (
                    <h2 className="text-center text-[13px] sm:text-[14px] font-bold text-[#b91c1c]">
                      {readMorePost.subHeading}
                    </h2>
                  )}
                  {readMorePost.imageUrl && (
                    <div className="w-full border border-black/40 bg-white overflow-hidden rounded-sm">
                      <img
                        src={readMorePost.imageUrl}
                        alt={readMorePost.headline}
                        className="w-full h-auto max-h-[38dvh] object-contain mx-auto"
                      />
                    </div>
                  )}
                  <div className="relative pt-1 pb-2">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                    >
                      <img
                        src="/images/navanidhi_wordmark.png"
                        alt=""
                        className="w-56 opacity-[0.09] select-none object-contain"
                      />
                    </div>
                    <p className="relative z-10 text-[15.5px] sm:text-[16.5px] leading-[1.68] text-[#111827] whitespace-pre-line">
                      <strong className="font-bold">
                        {readMorePost.mandal || readMorePost.district}, {rmDateStr} (నవనిధి):{" "}
                      </strong>
                      {readMorePost.bodyText}
                    </p>
                  </div>
                </div>

                {/* End-of-article prompt + direct Next News action */}
                <div className="pt-1 pb-2 flex items-center justify-between gap-2 text-[11px] text-[#6b7280] shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono">👁 {readMorePost.viewsCount}</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#f1f5f9] text-[#475569] font-mono text-[10px] font-bold">
                      {currentIndex + 1}/{deckItems.length}
                    </span>
                  </div>
                  {canNextRm && (
                    <button
                      type="button"
                      onClick={handleReadMoreNext}
                      className="px-3 py-1 rounded-full bg-[#fee2e2] text-[#991b1b] font-bold border border-[#c62828]/25"
                    >
                      తదుపరి వార్త ↑
                    </button>
                  )}
                </div>
              </div>

              {/* Exact Same Fixed Bottom Bar */}
              <div className="px-3 py-2.5 border-t border-black/15 bg-white flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  {readMorePost.reporterPhotoUrl ? (
                    <img
                      src={readMorePost.reporterPhotoUrl}
                      alt={readMorePost.reporterName}
                      className="w-8 h-8 rounded-full object-cover border border-[#1e293b]/25 shrink-0"
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-full bg-[#1e293b] text-white text-xs font-bold flex items-center justify-center shrink-0">
                      {(readMorePost.reporterName || "R").slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#111827] truncate">
                      {readMorePost.reporterName} News
                    </div>
                    <button
                      type="button"
                      onClick={() => setFilterOpen(true)}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-[#c62828] hover:underline truncate max-w-[130px]"
                    >
                      <span>📍</span>
                      <span className="truncate">
                        {selectedMandal === "All" ? "అన్ని మండలాలు ▾" : `${selectedMandal} ▾`}
                      </span>
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={sharingPostId === readMorePost.postId}
                    onClick={() => shareOnWhatsApp(readMorePost)}
                    aria-label="Share on WhatsApp"
                    title="WhatsApp లో షేర్ చేయండి"
                    className="h-8 px-2.5 rounded-full bg-[#16a34a] disabled:opacity-60 text-white text-[11px] font-bold hover:opacity-95 shadow-xs inline-flex items-center justify-center gap-1"
                  >
                    {sharingPostId === readMorePost.postId ? (
                      "..."
                    ) : (
                      <WhatsAppIcon className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={!canPrevRm}
                    onClick={handleReadMorePrev}
                    aria-label="Previous news"
                    className="w-7 h-7 rounded-full border border-[#d6d3d1] bg-[#f8fafc] text-[#141413] text-xs font-bold disabled:opacity-30 flex items-center justify-center"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={!canNextRm}
                    onClick={handleReadMoreNext}
                    aria-label="Next news"
                    className="w-7 h-7 rounded-full border border-[#d6d3d1] bg-[#f8fafc] text-[#141413] text-xs font-bold disabled:opacity-30 flex items-center justify-center"
                  >
                    ↓
                  </button>
                </div>
              </div>
            </article>
          );
        })() : (
        <>
        {/* Pull-to-Refresh indicator (Page 1) */}
        {(pullY > 0 || refreshing) && (
          <div
            className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 rounded-full bg-white text-[#141413] shadow-lg border border-[#e7e2d8] flex items-center gap-2 text-xs font-bold"
            style={{
              opacity: refreshing ? 1 : Math.min(1, pullY / PULL_THRESHOLD_PX),
              transform: `translate(-50%, ${Math.max(0, pullY - 36)}px)`,
            }}
          >
            {refreshing ? (
              <>
                <span className="w-3.5 h-3.5 rounded-full border-2 border-[#c62828]/30 border-t-[#c62828] animate-spin" />
                <span>కొత్త వార్తలు లోడ్ అవుతున్నాయి...</span>
              </>
            ) : pullY >= PULL_THRESHOLD_PX ? (
              <span className="text-[#c62828]">↻ వదిలితే కొత్త వార్తలు వస్తాయి</span>
            ) : (
              <span>↓ కొత్త వార్తల కోసం కిందికి లాగండి</span>
            )}
          </div>
        )}
        {loading ? (
          <div className="h-full w-full flex flex-col items-center justify-center text-white/80 text-sm font-semibold gap-2">
            <div className="w-7 h-7 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            <span>వార్తలు లోడ్ అవుతున్నాయి...</span>
          </div>
        ) : !activeItem ? (
          <div className="h-full w-full flex items-center justify-center bg-white rounded-2xl p-6 text-center text-sm text-[#57534e]">
            ఈ మండలంలో ప్రస్తుతం వార్తలు లేవు.
          </div>
        ) : (
          <div className="relative h-full w-full paper-deck-stage">
            {!isFlipping || !targetItem ? (
              /* Rest State: Single crisp scrollable active page */
              <div
                key={`active-${activeItem.key}`}
                className="paper-card-sheet absolute inset-0"
              >
                {renderDeckItem(activeItem, true)}
              </div>
            ) : flipDir === "next" ? (
              /* NEXT (Swipe Up): Bottom half of current folds UP from center crease,
                 then top half of next falls DOWN to complete the page turn */
              <div className="relative h-full w-full paper-deck-stage">
                {/* Static Top Half: Current page (gets shadowed as next top half lands) */}
                <div className="paper-half-top" style={{ zIndex: 10 }}>
                  <div className="paper-half-inner-top">
                    {renderDeckItem(activeItem, false, flipState?.fromScrollTop ?? 0)}
                  </div>
                  {flipP > 0.5 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/20 to-transparent"
                      style={{ opacity: (flipP - 0.5) * 1.8 }}
                    />
                  )}
                </div>

                {/* Static Bottom Half: Next page (revealed as current bottom half lifts up) */}
                <div className="paper-half-bottom" style={{ zIndex: 10 }}>
                  <div className="paper-half-inner-bottom">
                    {renderDeckItem(targetItem, false)}
                  </div>
                  {flipP < 0.5 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-black/20 to-transparent"
                      style={{ opacity: (0.5 - flipP) * 1.8 }}
                    />
                  )}
                </div>

                {/* First Half Flap (0 -> 0.5): Current Bottom Half folds UP around center */}
                {flipP <= 0.5 && (
                  <div
                    className="paper-half-bottom"
                    style={{
                      zIndex: 25,
                      transform: `rotateX(${flipP * 2 * 90}deg)`,
                    }}
                  >
                    <div className="paper-half-inner-bottom">
                      {renderDeckItem(activeItem, false, flipState?.fromScrollTop ?? 0)}
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/55"
                      style={{ opacity: flipP * 2 * 0.7 }}
                    />
                  </div>
                )}

                {/* Second Half Flap (0.5 -> 1): Next Top Half falls DOWN around center */}
                {flipP > 0.5 && (
                  <div
                    className="paper-half-top"
                    style={{
                      zIndex: 25,
                      transform: `rotateX(${-(1 - (flipP - 0.5) * 2) * 90}deg)`,
                    }}
                  >
                    <div className="paper-half-inner-top">
                      {renderDeckItem(targetItem, false)}
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-black/15 to-black/50"
                      style={{ opacity: (1 - (flipP - 0.5) * 2) * 0.65 }}
                    />
                  </div>
                )}

                {/* Center Fold Crease Line */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[3px] z-30 bg-gradient-to-r from-transparent via-black/55 to-transparent"
                  style={{ opacity: Math.min(1, foldShadowStrength * 1.15) }}
                />
              </div>
            ) : (
              /* PREV (Swipe Down): Top half of current folds DOWN from center crease,
                 then bottom half of previous falls DOWN to cover bottom */
              <div className="relative h-full w-full paper-deck-stage">
                {/* Static Top Half: Previous page (revealed as current top half folds down) */}
                <div className="paper-half-top" style={{ zIndex: 10 }}>
                  <div className="paper-half-inner-top">
                    {renderDeckItem(targetItem, false)}
                  </div>
                  {flipP < 0.5 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-black/20 to-transparent"
                      style={{ opacity: (0.5 - flipP) * 1.8 }}
                    />
                  )}
                </div>

                {/* Static Bottom Half: Current page (gets covered as prev bottom half lands) */}
                <div className="paper-half-bottom" style={{ zIndex: 10 }}>
                  <div className="paper-half-inner-bottom">
                    {renderDeckItem(activeItem, false, flipState?.fromScrollTop ?? 0)}
                  </div>
                  {flipP > 0.5 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-transparent"
                      style={{ opacity: (flipP - 0.5) * 1.8 }}
                    />
                  )}
                </div>

                {/* First Half Flap (0 -> 0.5): Current Top Half folds DOWN around center */}
                {flipP <= 0.5 && (
                  <div
                    className="paper-half-top"
                    style={{
                      zIndex: 25,
                      transform: `rotateX(${-flipP * 2 * 90}deg)`,
                    }}
                  >
                    <div className="paper-half-inner-top">
                      {renderDeckItem(activeItem, false, flipState?.fromScrollTop ?? 0)}
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-black/15 to-black/55"
                      style={{ opacity: flipP * 2 * 0.7 }}
                    />
                  </div>
                )}

                {/* Second Half Flap (0.5 -> 1): Previous Bottom Half falls DOWN around center */}
                {flipP > 0.5 && (
                  <div
                    className="paper-half-bottom"
                    style={{
                      zIndex: 25,
                      transform: `rotateX(${(1 - (flipP - 0.5) * 2) * 90}deg)`,
                    }}
                  >
                    <div className="paper-half-inner-bottom">
                      {renderDeckItem(targetItem, false)}
                    </div>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/50"
                      style={{ opacity: (1 - (flipP - 0.5) * 2) * 0.65 }}
                    />
                  </div>
                )}

                {/* Center Fold Crease Line */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[3px] z-30 bg-gradient-to-r from-transparent via-black/55 to-transparent"
                  style={{ opacity: Math.min(1, foldShadowStrength * 1.15) }}
                />
              </div>
            )}

            {/* Subtle loading indicator when fetching next batch */}
            {loadingMore && (
              <div className="pointer-events-none absolute bottom-16 left-1/2 -translate-x-1/2 z-40 px-3 py-1 rounded-full bg-black/70 text-white text-[10px] font-bold">
                మరిన్ని వార్తలు లోడ్ అవుతున్నాయి...
              </div>
            )}
          </div>
        )}
        </>
        )}
      </main>

      <InstallAppPrompt />

      {activePopupAd && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActivePopupAd(null)}
        >
          <div
            className="relative max-w-md w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActivePopupAd(null)}
              aria-label="Close popup"
              className="absolute -top-3 -right-2 z-10 w-10 h-10 rounded-full bg-white text-[#111827] shadow-xl border border-neutral-200 flex items-center justify-center text-lg font-extrabold hover:bg-neutral-100 cursor-pointer"
            >
              ✕
            </button>

            {activePopupAd.clickUrl ? (
              <a
                href={activePopupAd.clickUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setActivePopupAd(null)}
                className="block w-full flex justify-center"
              >
                <img
                  src={activePopupAd.imageUrl}
                  alt={activePopupAd.title || "Special Banner"}
                  className="max-h-[80dvh] w-auto max-w-full rounded-2xl object-contain shadow-2xl border border-white/15"
                />
              </a>
            ) : (
              <img
                src={activePopupAd.imageUrl}
                alt={activePopupAd.title || "Special Banner"}
                className="max-h-[80dvh] w-auto max-w-full rounded-2xl object-contain shadow-2xl border border-white/15"
              />
            )}

            <button
              type="button"
              onClick={() => setActivePopupAd(null)}
              className="px-6 py-2 rounded-full bg-white/95 text-[#111827] text-xs font-bold shadow-lg hover:bg-white cursor-pointer"
            >
              వార్త చదవండి →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
