"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

interface LocationItem {
  id: string;
  district: string;
  mandal: string;
}

interface AuthUser {
  uid: string;
  name?: string;
  email?: string;
  phone?: string;
  role?: string;
}

interface PublishedPost {
  postId: string;
  shortCode?: string;
  headline: string;
  mandal: string;
  district: string;
}

const APP_LOGO_URL = "https://news.navanidhi.org/images/app_logo.jpg";

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("ఇమేజ్ లోడ్ చేయడంలో సమస్య వచ్చింది."));
    img.src = src;
  });
}

interface PhotoAdjust {
  x: number; // -100 (left) to 100 (right)
  y: number; // -100 (top) to 100 (bottom)
  zoom: number; // 1.0 to 2.5
}

const DEFAULT_PHOTO_ADJUST: PhotoAdjust = { x: 0, y: 0, zoom: 1 };

function drawCoverHalf(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  adjust: PhotoAdjust = DEFAULT_PHOTO_ADJUST
) {
  const baseScale = Math.max(dw / img.naturalWidth, dh / img.naturalHeight);
  const scale = baseScale * Math.max(1, adjust.zoom);
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const maxOffsetX = Math.max(0, (drawW - dw) / 2);
  const maxOffsetY = Math.max(0, (drawH - dh) / 2);
  const offsetX = (Math.max(-100, Math.min(100, adjust.x)) / 100) * maxOffsetX;
  const offsetY = (Math.max(-100, Math.min(100, adjust.y)) / 100) * maxOffsetY;
  const drawX = dx + (dw - drawW) / 2 + offsetX;
  const drawY = dy + (dh - drawH) / 2 + offsetY;

  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
  ctx.restore();
}

async function mergeTwoPhotosToJpeg(
  file1: File,
  file2: File,
  layout: "horizontal" | "vertical",
  adjust1: PhotoAdjust = DEFAULT_PHOTO_ADJUST,
  adjust2: PhotoAdjust = DEFAULT_PHOTO_ADJUST
): Promise<File> {
  const url1 = URL.createObjectURL(file1);
  const url2 = URL.createObjectURL(file2);
  try {
    const [img1, img2] = await Promise.all([
      loadHtmlImage(url1),
      loadHtmlImage(url2),
    ]);
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not supported");

    const gap = 6;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (layout === "vertical") {
      const halfH = (canvas.height - gap) / 2;
      drawCoverHalf(ctx, img1, 0, 0, canvas.width, halfH, adjust1);
      drawCoverHalf(ctx, img2, 0, halfH + gap, canvas.width, halfH, adjust2);
    } else {
      const halfW = (canvas.width - gap) / 2;
      drawCoverHalf(ctx, img1, 0, 0, halfW, canvas.height, adjust1);
      drawCoverHalf(ctx, img2, halfW + gap, 0, halfW, canvas.height, adjust2);
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.9)
    );
    if (!blob) throw new Error("రెండు ఫోటోలను కలపడంలో సమస్య వచ్చింది.");
    return new File([blob], "collage.jpg", { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url1);
    URL.revokeObjectURL(url2);
  }
}

export default function AdminPostNewsPage() {
  const [token, setToken] = useState("");
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);

  // Login form state (when not signed in)
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");

  // News scope: local (default) or national (జాతీయం)
  const [newsScope, setNewsScope] = useState<"local" | "national">("local");

  // Locations
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [district, setDistrict] = useState("");
  const [mandal, setMandal] = useState("");

  // News form state
  const [headline, setHeadline] = useState("");
  const [subHeading, setSubHeading] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [reporterName, setReporterName] = useState("నవనిధి బ్యూరో");
  const [reporterPhone, setReporterPhone] = useState("");
  const [photoMode, setPhotoMode] = useState<"single" | "two" | "logo">("single");
  const [collageLayout, setCollageLayout] = useState<"horizontal" | "vertical">("horizontal");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [secondFile, setSecondFile] = useState<File | null>(null);
  const [photo1Adjust, setPhoto1Adjust] = useState<PhotoAdjust>(DEFAULT_PHOTO_ADJUST);
  const [photo2Adjust, setPhoto2Adjust] = useState<PhotoAdjust>(DEFAULT_PHOTO_ADJUST);
  const [previewUrl, setPreviewUrl] = useState("");
  const [secondPreviewUrl, setSecondPreviewUrl] = useState("");
  const [mergedPreviewUrl, setMergedPreviewUrl] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const secondFileInputRef = useRef<HTMLInputElement | null>(null);

  // Preview & Submit state
  const [showPreview, setShowPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [published, setPublished] = useState<PublishedPost | null>(null);

  const districts = useMemo(
    () => Array.from(new Set(locations.map((l) => l.district))),
    [locations]
  );

  const mandalsForDistrict = useMemo(
    () => locations.filter((l) => l.district === district).map((l) => l.mandal),
    [locations, district]
  );

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const locRes = await fetch("/api/locations");
        if (locRes.ok) {
          const data = await locRes.json();
          const locs = (data.locations || []) as LocationItem[];
          if (active && locs.length > 0) {
            setLocations(locs);
            setDistrict(locs[0].district);
            setMandal(locs[0].mandal);
          }
        }
      } catch {
        // Handled cleanly when submitting
      }

      const saved =
        typeof window !== "undefined"
          ? window.localStorage.getItem("admin_jwt") || ""
          : "";
      if (!saved) {
        if (active) setCheckingAuth(false);
        return;
      }

      try {
        const meRes = await fetch("/api/auth/me", {
          headers: { Authorization: `Bearer ${saved}` },
        });
        const meData = await meRes.json().catch(() => ({}));
        if (meRes.ok && meData.user?.role === "admin") {
          if (active) {
            setToken(saved);
            setUser(meData.user as AuthUser);
            if (meData.user?.name) {
              setReporterName(String(meData.user.name));
            }
            if (meData.user?.phone) {
              setReporterPhone(String(meData.user.phone));
            }
          }
        } else {
          window.localStorage.removeItem("admin_jwt");
        }
      } catch {
        window.localStorage.removeItem("admin_jwt");
      } finally {
        if (active) setCheckingAuth(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl("");
      return;
    }
    const objUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objUrl);
    return () => URL.revokeObjectURL(objUrl);
  }, [selectedFile]);

  useEffect(() => {
    if (!secondFile) {
      setSecondPreviewUrl("");
      return;
    }
    const objUrl = URL.createObjectURL(secondFile);
    setSecondPreviewUrl(objUrl);
    return () => URL.revokeObjectURL(objUrl);
  }, [secondFile]);

  useEffect(() => {
    if (photoMode !== "two" || !selectedFile || !secondFile) {
      setMergedPreviewUrl("");
      return;
    }
    let cancelled = false;
    let objUrl = "";
    mergeTwoPhotosToJpeg(selectedFile, secondFile, collageLayout, photo1Adjust, photo2Adjust)
      .then((merged) => {
        if (cancelled) return;
        objUrl = URL.createObjectURL(merged);
        setMergedPreviewUrl(objUrl);
      })
      .catch(() => {
        if (!cancelled) setMergedPreviewUrl("");
      });
    return () => {
      cancelled = true;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [photoMode, selectedFile, secondFile, collageLayout, photo1Adjust, photo2Adjust]);

  function handleDistrictChange(nextDistrict: string) {
    setDistrict(nextDistrict);
    const firstMandal =
      locations.find((l) => l.district === nextDistrict)?.mandal || "";
    setMandal(firstMandal);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }
      if (data.user?.role !== "admin") {
        throw new Error("Admin account required to access this page.");
      }
      window.localStorage.setItem("admin_jwt", data.token);
      setToken(data.token);
      setUser(data.user as AuthUser);
      if (data.user?.name) setReporterName(String(data.user.name));
      if (data.user?.phone) setReporterPhone(String(data.user.phone));
      setPassword("");
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoginBusy(false);
    }
  }

  function handleLogout() {
    window.localStorage.removeItem("admin_jwt");
    setToken("");
    setUser(null);
    setPublished(null);
  }

  async function uploadNewsImage(file: File): Promise<string> {
    const res = await fetch("/api/media/upload?scope=news", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": file.type || "image/jpeg",
      },
      body: await file.arrayBuffer(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Image upload failed (${res.status})`);
    }
    return String(data.publicUrl || data.storedRef || "");
  }

  function clearImage() {
    setSelectedFile(null);
    setSecondFile(null);
    setPhoto1Adjust(DEFAULT_PHOTO_ADJUST);
    setPhoto2Adjust(DEFAULT_PHOTO_ADJUST);
    setImageUrl("");
    setMergedPreviewUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (secondFileInputRef.current) secondFileInputRef.current.value = "";
  }

  function validateForm(): boolean {
    const targetDistrict = newsScope === "national" ? "భారతదేశం" : district.trim();
    const targetMandal = newsScope === "national" ? "జాతీయం" : mandal.trim();

    if (!headline.trim()) {
      setErrorMsg("హెడ్‌లైన్ తప్పనిసరిగా నమోదు చేయండి.");
      return false;
    }
    if (!targetDistrict || !targetMandal) {
      setErrorMsg("దయచేసి జిల్లా మరియు మండలం ఎంచుకోండి.");
      return false;
    }
    if (!reporterName.trim()) {
      setErrorMsg("బ్యూరో / రిపోర్టర్ పేరు నమోదు చేయండి.");
      return false;
    }
    if (photoMode === "two" && (!selectedFile || !secondFile)) {
      setErrorMsg("దయచేసి రెండు ఫోటోలను సెలెక్ట్ చేయండి (లేదా '1 ఫోటో' ఆప్షన్ ఎంచుకోండి).");
      return false;
    }
    return true;
  }

  function handleOpenPreview(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setPublished(null);
    if (!validateForm()) return;
    setShowPreview(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function handleConfirmPublish() {
    setErrorMsg("");
    if (!validateForm()) {
      setShowPreview(false);
      return;
    }

    const targetDistrict = newsScope === "national" ? "భారతదేశం" : district.trim();
    const targetMandal = newsScope === "national" ? "జాతీయం" : mandal.trim();

    setSubmitting(true);
    try {
      let finalImageUrl = "";
      if (photoMode === "logo") {
        finalImageUrl = APP_LOGO_URL;
      } else if (photoMode === "two" && selectedFile && secondFile) {
        const mergedFile = await mergeTwoPhotosToJpeg(
          selectedFile,
          secondFile,
          collageLayout,
          photo1Adjust,
          photo2Adjust
        );
        finalImageUrl = await uploadNewsImage(mergedFile);
      } else {
        finalImageUrl = selectedFile
          ? await uploadNewsImage(selectedFile)
          : imageUrl.trim();
      }

      const res = await fetch("/api/news", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          headline: headline.trim(),
          subHeading: subHeading.trim() || undefined,
          bodyText: bodyText.trim() || undefined,
          imageUrl: finalImageUrl || undefined,
          district: targetDistrict,
          mandal: targetMandal,
          reporterName: reporterName.trim(),
          reporterPhone: reporterPhone.trim() || undefined,
          template: "paperCut",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "వార్త పబ్లిష్ చేయడం విఫలమైంది.");
      }

      const post = data.post as PublishedPost;
      setPublished(post);
      setShowPreview(false);
      setHeadline("");
      setSubHeading("");
      setBodyText("");
      clearImage();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "వార్త పబ్లిష్ చేయడం విఫలమైంది."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#121212] text-neutral-300 flex items-center justify-center p-6">
        <div className="text-sm">Loading...</div>
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#121212] text-neutral-100 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-4"
        >
          <div>
            <h1 className="text-xl font-bold text-white">Bureau News Desk</h1>
            <p className="text-xs text-neutral-400 mt-1">
              Sign in with your Admin account to publish mandal bureau news.
            </p>
          </div>
          {loginError && (
            <div className="rounded-lg bg-red-950/60 border border-red-800 px-3 py-2 text-xs text-red-200">
              {loginError}
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-neutral-400">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@navanidhi.org"
              className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#DC2626]"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-neutral-400">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#DC2626]"
            />
          </div>
          <button
            type="submit"
            disabled={loginBusy}
            className="rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 py-2.5 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            {loginBusy ? "Signing in..." : "Sign In"}
          </button>
          <Link
            href="/admin"
            className="text-center text-xs text-neutral-400 hover:text-white transition-colors"
          >
            ← Back to Admin Dashboard
          </Link>
        </form>
      </div>
    );
  }

  const activePreview =
    photoMode === "logo"
      ? APP_LOGO_URL
      : photoMode === "two"
        ? mergedPreviewUrl
        : previewUrl || imageUrl.trim();

  return (
    <div className="min-h-screen bg-[#121212] text-neutral-100">
      <header className="sticky top-0 z-20 bg-[#181818]/95 backdrop-blur border-b border-[#272727]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/admin"
              className="px-3 py-1.5 rounded-lg bg-[#242424] hover:bg-[#2F2F2F] text-xs font-semibold text-neutral-200 transition-colors shrink-0"
            >
              ← Admin
            </Link>
            <div className="min-w-0">
              <h1 className="text-base font-bold text-white truncate">
                Post Bureau News
              </h1>
              <p className="text-[11px] text-neutral-400 truncate">
                మండల బ్యూరో వార్తను నేరుగా పబ్లిష్ చేయండి
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user?.email && (
              <span className="hidden sm:inline text-xs text-neutral-400">
                {user.email}
              </span>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg bg-[#242424] hover:bg-[#2F2F2F] text-xs text-neutral-300 hover:text-white transition-colors cursor-pointer"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        {published && (
          <div className="mb-5 rounded-2xl bg-emerald-950/60 border border-emerald-700/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-emerald-300">
                వార్త విజయవంతంగా పబ్లిష్ అయింది!
              </div>
              <div className="text-xs text-emerald-100/90 mt-0.5 truncate">
                {published.headline} • {published.mandal}, {published.district}
              </div>
            </div>
            <Link
              href={
                published.shortCode
                  ? `/n/${published.shortCode}`
                  : `/news/${published.postId}`
              }
              target="_blank"
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white text-center shrink-0"
            >
              View Live Post →
            </Link>
          </div>
        )}

        {errorMsg && (
          <div className="mb-5 rounded-xl bg-red-950/60 border border-red-800 px-4 py-3 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        {showPreview ? (
          <div className="rounded-2xl bg-[#181818] border border-[#272727] p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-white">
                  వార్త ప్రివ్యూ (News Preview)
                </h2>
                <p className="text-xs text-neutral-400">
                  అన్నీ సరిగ్గా ఉన్నాయో చూసుకుని, అప్పుడు Publish చేయండి.
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowPreview(false)}
                className="px-3.5 py-1.5 rounded-lg bg-[#242424] hover:bg-[#2F2F2F] text-xs font-semibold text-neutral-200 transition-colors cursor-pointer shrink-0"
              >
                ← మార్చుకోండి
              </button>
            </div>

            {/* Exact Published News Feed Card Preview */}
            {(() => {
              const pDistrict =
                newsScope === "national" ? "భారతదేశం" : district;
              const pMandal = newsScope === "national" ? "జాతీయం" : mandal;
              const pDateStr = new Date().toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              });
              const pDateline = `${pMandal || pDistrict}, ${pDateStr} (నవనిధి): `;
              return (
                <article className="mx-auto w-full max-w-md flex flex-col bg-white rounded-2xl border border-[#cbd5e1] shadow-2xl overflow-hidden text-[#111827]">
                  <div className="p-3 sm:p-4 flex flex-col gap-2">
                    {/* Newspaper Masthead */}
                    <div className="flex items-center justify-between gap-2">
                      <img
                        src="/images/navanidhi_wordmark.png"
                        alt="నవనిధి"
                        className="h-8 sm:h-9 w-auto object-contain shrink-0"
                      />
                      <span className="text-[11px] font-semibold text-[#4b5563] text-right">
                        {pMandal}, {pDistrict} • {pDateStr}
                      </span>
                    </div>

                    <div className="flex flex-col gap-[2px]">
                      <div className="h-[2px] bg-[#111827]" />
                      <div className="h-[1px] bg-black/50" />
                    </div>

                    {/* Ice-Blue News Content Box with Mandali Font */}
                    <div
                      className="rounded-xl bg-[#f8fafe] p-3 flex flex-col gap-2"
                      style={{
                        fontFamily: '"Mandali", "Noto Sans Telugu", sans-serif',
                      }}
                    >
                      <h1 className="text-center text-[18px] sm:text-[21px] font-bold leading-snug text-[#111827]">
                        {headline}
                      </h1>
                      {subHeading.trim() && (
                        <h2 className="text-center text-[13px] sm:text-[14px] font-bold leading-snug text-[#b91c1c]">
                          {subHeading.trim()}
                        </h2>
                      )}

                      {activePreview && (
                        <div className="w-full border border-black/40 bg-white overflow-hidden rounded-sm">
                          <img
                            src={activePreview}
                            alt={headline}
                            className="w-full h-auto max-h-72 object-contain mx-auto"
                          />
                        </div>
                      )}

                      <div className="relative py-1">
                        <div
                          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                          aria-hidden="true"
                        >
                          <img
                            src="/images/navanidhi_wordmark.png"
                            alt=""
                            className="w-52 sm:w-60 opacity-[0.09] select-none object-contain"
                          />
                        </div>
                        <p className="relative z-10 text-[15px] sm:text-[16px] leading-[1.62] text-[#111827] whitespace-pre-line">
                          <strong className="font-bold">{pDateline}</strong>
                          {bodyText.trim()}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#6b7280] px-1">
                      <span className="font-mono">👁 0</span>
                      <span className="text-[#9ca3af] font-semibold">
                        పైకి స్వైప్ చేయండి ↑
                      </span>
                    </div>
                  </div>

                  {/* Bottom Reporter Bar */}
                  <div className="border-t border-[#e2e8f0] bg-white px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src="/images/app_logo.jpg"
                        alt="Navanidhi"
                        className="w-7 h-7 rounded-full object-cover border border-[#cbd5e1] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#111827] truncate">
                          {reporterName.trim()} News
                        </div>
                        <div className="text-[10px] text-[#b91c1c] font-semibold truncate">
                          📍 {pMandal}
                        </div>
                      </div>
                    </div>
                    <span className="w-7 h-7 rounded-full bg-[#22c55e] text-white text-xs flex items-center justify-center shrink-0">
                      ↗
                    </span>
                  </div>
                </article>
              );
            })()}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowPreview(false)}
                className="flex-1 rounded-xl bg-[#262626] hover:bg-[#333333] disabled:opacity-50 py-3 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                ← మార్చుకోండి (Edit)
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmPublish}
                className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 py-3 text-sm font-bold text-white transition-colors cursor-pointer"
              >
                {submitting
                  ? "పబ్లిష్ అవుతోంది..."
                  : "పబ్లిష్ చేయండి (Confirm & Publish)"}
              </button>
            </div>
          </div>
        ) : (
        <form
          onSubmit={handleOpenPreview}
          className="rounded-2xl bg-[#181818] border border-[#272727] p-5 sm:p-6 flex flex-col gap-5"
        >
          {/* News Scope Toggle */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-neutral-300">
              వార్త రకం
            </label>
            <div className="inline-flex w-full sm:w-auto rounded-xl bg-[#121212] border border-[#2B2B2B] p-1 gap-1">
              <button
                type="button"
                onClick={() => setNewsScope("local")}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  newsScope === "local"
                    ? "bg-[#DC2626] text-white"
                    : "text-neutral-300 hover:text-white"
                }`}
              >
                లోకల్ వార్త
              </button>
              <button
                type="button"
                onClick={() => setNewsScope("national")}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  newsScope === "national"
                    ? "bg-[#DC2626] text-white"
                    : "text-neutral-300 hover:text-white"
                }`}
              >
                జాతీయం
              </button>
            </div>
          </div>

          {/* Location */}
          {newsScope === "local" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-neutral-300">
                  జిల్లా (District) *
                </label>
                <select
                  value={district}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  required
                  className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#DC2626]"
                >
                  {districts.length === 0 && (
                    <option value="">No districts found</option>
                  )}
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-neutral-300">
                  మండలం (Mandal) *
                </label>
                <select
                  value={mandal}
                  onChange={(e) => setMandal(e.target.value)}
                  required
                  className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#DC2626]"
                >
                  {mandalsForDistrict.length === 0 && (
                    <option value="">Select district first</option>
                  )}
                  {mandalsForDistrict.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-2.5 text-xs text-neutral-300">
              ఈ వార్త ఆటోమేటిక్‌గా <span className="font-semibold text-white">జాతీయం • భారతదేశం</span> గా సేవ్ అవుతుంది.
            </div>
          )}

          {/* Headline */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-300">
                హెడ్‌లైన్ (Headline) *
              </label>
              <span className="text-[11px] font-mono text-neutral-500">
                {headline.length}/240
              </span>
            </div>
            <input
              type="text"
              required
              maxLength={240}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="ముఖ్య వార్తా శీర్షిక రాయండి..."
              className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-2.5 text-base text-white outline-none focus:border-[#DC2626]"
            />
          </div>

          {/* Sub-heading */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-300">
                సబ్-హెడ్డింగ్ (Optional)
              </label>
              <span className="text-[11px] font-mono text-neutral-500">
                {subHeading.length}/240
              </span>
            </div>
            <input
              type="text"
              maxLength={240}
              value={subHeading}
              onChange={(e) => setSubHeading(e.target.value)}
              placeholder="చిన్న ఉపశీర్షిక..."
              className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#DC2626]"
            />
          </div>

          {/* Body */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-neutral-300">
                పూర్తి వార్త (News Body)
              </label>
              <span className="text-[11px] font-mono text-neutral-500">
                {bodyText.length}/5000
              </span>
            </div>
            <textarea
              rows={8}
              maxLength={5000}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder="వార్త పూర్తి వివరాలను ఇక్కడ రాయండి..."
              className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-3 text-sm leading-relaxed text-white outline-none focus:border-[#DC2626] resize-y"
            />
          </div>

          {/* Image Upload */}
          <div className="flex flex-col gap-3">
            <label className="text-xs font-semibold text-neutral-300">
              వార్త ఫోటో (Optional • max 5 MB)
            </label>

            <div className="inline-flex w-full sm:w-auto rounded-xl bg-[#121212] border border-[#2B2B2B] p-1 gap-1">
              <button
                type="button"
                onClick={() => setPhotoMode("single")}
                className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  photoMode === "single"
                    ? "bg-[#DC2626] text-white"
                    : "text-neutral-300 hover:text-white"
                }`}
              >
                1 ఫోటో
              </button>
              <button
                type="button"
                onClick={() => setPhotoMode("two")}
                className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  photoMode === "two"
                    ? "bg-[#DC2626] text-white"
                    : "text-neutral-300 hover:text-white"
                }`}
              >
                2 ఫోటోలు
              </button>
              <button
                type="button"
                onClick={() => setPhotoMode("logo")}
                className={`flex-1 sm:flex-none px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  photoMode === "logo"
                    ? "bg-[#DC2626] text-white"
                    : "text-neutral-300 hover:text-white"
                }`}
              >
                మన లోగో
              </button>
            </div>

            {photoMode === "single" && (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setSelectedFile(file);
                      if (file) setImageUrl("");
                    }}
                    className="text-xs text-neutral-300 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#DC2626] file:text-white hover:file:bg-[#B91C1C] file:cursor-pointer"
                  />
                  {activePreview && (
                    <button
                      type="button"
                      onClick={clearImage}
                      className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      Remove photo
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    if (e.target.value.trim()) {
                      setSelectedFile(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }
                  }}
                  placeholder="లేదా డైరెక్ట్ ఇమేజ్ URL పేస్ట్ చేయండి (https://...)"
                  className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-2 text-xs text-white outline-none focus:border-[#DC2626]"
                />
              </>
            )}

            {photoMode === "two" && (
              <div className="flex flex-col gap-3">
                <div className="inline-flex w-full sm:w-auto self-start rounded-xl bg-[#121212] border border-[#2B2B2B] p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setCollageLayout("horizontal")}
                    className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      collageLayout === "horizontal"
                        ? "bg-amber-600 text-white"
                        : "text-neutral-300 hover:text-white"
                    }`}
                  >
                    అడ్డంగా (పక్కపక్కనే)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCollageLayout("vertical")}
                    className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      collageLayout === "vertical"
                        ? "bg-amber-600 text-white"
                        : "text-neutral-300 hover:text-white"
                    }`}
                  >
                    నిలువుగా (పైకి కిందికి)
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#1F1F1F] border border-[#313131] p-3 flex flex-col gap-2">
                    <span className="text-[11px] font-semibold text-neutral-300">
                      {collageLayout === "vertical"
                        ? "ఫోటో 1 (పైభాగం)"
                        : "ఫోటో 1 (ఎడమవైపు)"}
                    </span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="text-xs text-neutral-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#DC2626] file:text-white hover:file:bg-[#B91C1C] file:cursor-pointer"
                    />
                    {previewUrl && (
                      <>
                        <img
                          src={previewUrl}
                          alt="Photo 1"
                          className="h-24 w-full object-cover rounded-lg border border-[#313131]"
                        />
                        <div className="flex flex-col gap-1.5 pt-1 border-t border-[#2D2D2D]">
                          <div className="flex items-center justify-between text-[10px] text-neutral-400">
                            <span>ఎడమ ↔ కుడి</span>
                            <button
                              type="button"
                              onClick={() => setPhoto1Adjust(DEFAULT_PHOTO_ADJUST)}
                              className="text-amber-400 hover:text-amber-300 cursor-pointer"
                            >
                              Reset
                            </button>
                          </div>
                          <input
                            type="range"
                            min={-100}
                            max={100}
                            value={photo1Adjust.x}
                            onChange={(e) =>
                              setPhoto1Adjust((a) => ({ ...a, x: Number(e.target.value) }))
                            }
                            className="w-full accent-[#DC2626] h-1.5 cursor-pointer"
                          />
                          <div className="flex items-center justify-between text-[10px] text-neutral-400">
                            <span>పైకి ↔ కిందికి</span>
                            <span>{photo1Adjust.y}</span>
                          </div>
                          <input
                            type="range"
                            min={-100}
                            max={100}
                            value={photo1Adjust.y}
                            onChange={(e) =>
                              setPhoto1Adjust((a) => ({ ...a, y: Number(e.target.value) }))
                            }
                            className="w-full accent-[#DC2626] h-1.5 cursor-pointer"
                          />
                          <div className="flex items-center justify-between text-[10px] text-neutral-400">
                            <span>జూమ్</span>
                            <span>{photo1Adjust.zoom.toFixed(1)}×</span>
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={2.5}
                            step={0.05}
                            value={photo1Adjust.zoom}
                            onChange={(e) =>
                              setPhoto1Adjust((a) => ({ ...a, zoom: Number(e.target.value) }))
                            }
                            className="w-full accent-[#DC2626] h-1.5 cursor-pointer"
                          />
                        </div>
                      </>
                    )}
                  </div>
                  <div className="rounded-xl bg-[#1F1F1F] border border-[#313131] p-3 flex flex-col gap-2">
                    <span className="text-[11px] font-semibold text-neutral-300">
                      {collageLayout === "vertical"
                        ? "ఫోటో 2 (కిందిభాగం)"
                        : "ఫోటో 2 (కుడివైపు)"}
                    </span>
                    <input
                      ref={secondFileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => setSecondFile(e.target.files?.[0] || null)}
                      className="text-xs text-neutral-300 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#DC2626] file:text-white hover:file:bg-[#B91C1C] file:cursor-pointer"
                    />
                    {secondPreviewUrl && (
                      <>
                        <img
                          src={secondPreviewUrl}
                          alt="Photo 2"
                          className="h-24 w-full object-cover rounded-lg border border-[#313131]"
                        />
                        <div className="flex flex-col gap-1.5 pt-1 border-t border-[#2D2D2D]">
                          <div className="flex items-center justify-between text-[10px] text-neutral-400">
                            <span>ఎడమ ↔ కుడి</span>
                            <button
                              type="button"
                              onClick={() => setPhoto2Adjust(DEFAULT_PHOTO_ADJUST)}
                              className="text-amber-400 hover:text-amber-300 cursor-pointer"
                            >
                              Reset
                            </button>
                          </div>
                          <input
                            type="range"
                            min={-100}
                            max={100}
                            value={photo2Adjust.x}
                            onChange={(e) =>
                              setPhoto2Adjust((a) => ({ ...a, x: Number(e.target.value) }))
                            }
                            className="w-full accent-[#DC2626] h-1.5 cursor-pointer"
                          />
                          <div className="flex items-center justify-between text-[10px] text-neutral-400">
                            <span>పైకి ↔ కిందికి</span>
                            <span>{photo2Adjust.y}</span>
                          </div>
                          <input
                            type="range"
                            min={-100}
                            max={100}
                            value={photo2Adjust.y}
                            onChange={(e) =>
                              setPhoto2Adjust((a) => ({ ...a, y: Number(e.target.value) }))
                            }
                            className="w-full accent-[#DC2626] h-1.5 cursor-pointer"
                          />
                          <div className="flex items-center justify-between text-[10px] text-neutral-400">
                            <span>జూమ్</span>
                            <span>{photo2Adjust.zoom.toFixed(1)}×</span>
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={2.5}
                            step={0.05}
                            value={photo2Adjust.zoom}
                            onChange={(e) =>
                              setPhoto2Adjust((a) => ({ ...a, zoom: Number(e.target.value) }))
                            }
                            className="w-full accent-[#DC2626] h-1.5 cursor-pointer"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
                {(selectedFile || secondFile) && (
                  <button
                    type="button"
                    onClick={clearImage}
                    className="text-xs text-red-400 hover:text-red-300 text-left cursor-pointer"
                  >
                    Remove both photos
                  </button>
                )}
              </div>
            )}

            {photoMode === "logo" && (
              <div className="text-xs text-neutral-400">
                ఈ వార్తకు <span className="font-semibold text-white">నవనిధి లోగో</span> ఆటోమేటిక్‌గా సెట్ అవుతుంది.
              </div>
            )}

            {activePreview && (
              <div className="mt-1 rounded-xl overflow-hidden border border-[#313131] bg-[#121212] max-h-64 flex items-center justify-center">
                <img
                  src={activePreview}
                  alt="Preview"
                  className="max-h-64 w-auto object-contain"
                />
              </div>
            )}
          </div>

          {/* Reporter / Bureau Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-[#272727]">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-neutral-300">
                బ్యూరో / రిపోర్టర్ పేరు *
              </label>
              <input
                type="text"
                required
                maxLength={80}
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="నవనిధి బ్యూరో"
                className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#DC2626]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-neutral-300">
                ఫోన్ నంబర్ (Optional)
              </label>
              <input
                type="tel"
                maxLength={20}
                value={reporterPhone}
                onChange={(e) => setReporterPhone(e.target.value)}
                placeholder="9876543210"
                className="rounded-xl bg-[#1F1F1F] border border-[#313131] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#DC2626]"
              />
            </div>
          </div>

          {/* Preview Trigger */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-60 py-3 text-sm font-bold text-white transition-colors cursor-pointer"
          >
            ప్రివ్యూ చూడండి (Preview News)
          </button>
        </form>
        )}
      </main>
    </div>
  );
}
