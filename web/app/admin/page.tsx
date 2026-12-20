"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Tab = "dashboard" | "reporters" | "ads" | "locations" | "news";

interface ReporterItem {
  uid: string;
  email: string;
  name: string;
  designation: string;
  phone: string;
  photoUrl: string;
  district: string;
  mandal: string;
  isSubscribed: boolean;
  aadharFrontUrl: string;
  aadharBackUrl: string;
  paymentProofUrl: string;
  paymentPlan: string;
  approvalStatus: string;
  createdAt: string | null;
  termsAcceptedAt: string | null;
  termsVersion: string;
  accountType: string;
  customBrandName: string;
}

interface AdItem {
  adId: string;
  imageUrl: string;
  title: string;
  clickUrl: string;
  targetMandal: string;
  adType: string;
  showAfterNews: number;
  extraImages: string[];
  isActive: boolean;
}

interface LocationItem {
  id: string;
  district: string;
  mandal: string;
}

interface NewsItem {
  postId: string;
  headline: string;
  imageUrl: string;
  district: string;
  mandal: string;
  reporterName: string;
  viewsCount: number;
}

interface StatsData {
  totalReporters: number;
  activeSubscriptions: number;
  activeNews: number;
  activeAds: number;
  totalDistricts: number;
  totalMandals: number;
  recentReporters: {
    uid: string;
    name: string;
    email: string;
    phone: string;
    district: string;
    mandal: string;
    is_subscribed: boolean;
  }[];
}

export default function AdminDashboardPage() {
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("dashboard");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginMsg, setLoginMsg] = useState("");

  const [stats, setStats] = useState<StatsData | null>(null);
  const [reporters, setReporters] = useState<ReporterItem[]>([]);
  const [ads, setAds] = useState<AdItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [newsList, setNewsList] = useState<NewsItem[]>([]);

  // Plan prices
  const [monthlyPrice, setMonthlyPrice] = useState(99);
  const [yearlyPrice, setYearlyPrice] = useState(999);
  const [posterMonthlyPrice, setPosterMonthlyPrice] = useState(99);
  const [posterYearlyPrice, setPosterYearlyPrice] = useState(999);
  const [planMsg, setPlanMsg] = useState("");
  const [cashfreeEnv, setCashfreeEnv] = useState<"sandbox" | "production">("sandbox");
  const [cfMsg, setCfMsg] = useState("");

  // Ad form
  const [adFile, setAdFile] = useState<File | null>(null);
  const [adImageUrl, setAdImageUrl] = useState("");
  const [adTitle, setAdTitle] = useState("");
  const [adUrl, setAdUrl] = useState("");
  const [adMandal, setAdMandal] = useState("All");
  const [adType, setAdType] = useState("standard");
  const [adAfterNews, setAdAfterNews] = useState(4);
  const [adActive, setAdActive] = useState(true);
  const [extraFiles, setExtraFiles] = useState<(File | null)[]>([null, null, null]);
  const [extraUrls, setExtraUrls] = useState<string[]>(["", "", ""]);
  const [adMsg, setAdMsg] = useState("");

  // Location form
  const [distSelect, setDistSelect] = useState("");
  const [newDist, setNewDist] = useState("");
  const [mandalInput, setMandalInput] = useState("");
  const [locMsg, setLocMsg] = useState("");

  const api = useCallback(
    async (path: string, opts: RequestInit = {}, overrideToken?: string) => {
      const jwt = overrideToken ?? token;
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...((opts.headers as Record<string, string>) || {}),
      };
      if (jwt) headers.Authorization = `Bearer ${jwt}`;
      const res = await fetch(`/api${path}`, { ...opts, headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      return data;
    },
    [token]
  );

  const loadAll = useCallback(
    async (jwt: string) => {
      const [s, p, r, a, l, n, cf] = await Promise.all([
        api("/admin/stats", {}, jwt),
        api("/settings/plans", {}, jwt),
        api("/admin/reporters", {}, jwt),
        api("/admin/ads", {}, jwt),
        api("/locations", {}, jwt),
        api("/news?limit=50", {}, jwt),
        api("/admin/settings/cashfree", {}, jwt),
      ]);
      setStats(s);
      setMonthlyPrice(p.monthlyPrice || 99);
      setYearlyPrice(p.yearlyPrice || 999);
      setPosterMonthlyPrice(p.posterMonthlyPrice || 99);
      setPosterYearlyPrice(p.posterYearlyPrice || 999);
      setCashfreeEnv(cf.env === "production" ? "production" : "sandbox");
      setReporters(r.reporters || []);
      setAds(a.ads || []);
      const locs = (l.locations || []) as LocationItem[];
      setLocations(locs);
      if (locs.length > 0) {
        setDistSelect((prev) => prev || locs[0].district);
      } else {
        setDistSelect("__NEW__");
      }
      setNewsList(n.posts || []);
    },
    [api]
  );

  useEffect(() => {
    const saved = localStorage.getItem("admin_jwt") || "";
    if (!saved) {
      setReady(true);
      return;
    }
    api("/auth/me", {}, saved)
      .then((me) => {
        if (me.user?.role !== "admin") throw new Error("Not admin");
        setToken(saved);
        return loadAll(saved);
      })
      .catch(() => {
        localStorage.removeItem("admin_jwt");
        setToken("");
      })
      .finally(() => setReady(true));
  }, [api, loadAll]);

  const districts = useMemo(
    () => Array.from(new Set(locations.map((l) => l.district))),
    [locations]
  );
  const mandals = useMemo(
    () => Array.from(new Set(locations.map((l) => l.mandal))),
    [locations]
  );
  const groupedLocations = useMemo(() => {
    const map = new Map<string, LocationItem[]>();
    for (const loc of locations) {
      const list = map.get(loc.district) || [];
      list.push(loc);
      map.set(loc.district, list);
    }
    return Array.from(map.entries());
  }, [locations]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginMsg("");
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (data.user?.role !== "admin") {
        setLoginMsg("ఈ అకౌంట్‌కు Admin అనుమతి లేదు.");
        return;
      }
      localStorage.setItem("admin_jwt", data.token);
      setToken(data.token);
      await loadAll(data.token);
    } catch (err) {
      setLoginMsg(err instanceof Error ? err.message : "Login failed");
    }
  }

  function logout() {
    localStorage.removeItem("admin_jwt");
    setToken("");
  }

  async function savePlanPrices() {
    setPlanMsg("");
    try {
      await api("/admin/settings/plans", {
        method: "PUT",
        body: JSON.stringify({
          monthlyPrice,
          yearlyPrice,
          posterMonthlyPrice,
          posterYearlyPrice,
        }),
      });
      setPlanMsg(
        `Saved! Reporter: ₹${monthlyPrice}/₹${yearlyPrice} | Poster Maker: ₹${posterMonthlyPrice}/₹${posterYearlyPrice}`
      );
    } catch (err) {
      setPlanMsg(err instanceof Error ? err.message : "Error");
    }
  }

  async function toggleCashfreeEnv(nextEnv: "sandbox" | "production") {
    setCfMsg("");
    try {
      const res = await api("/admin/settings/cashfree", {
        method: "PUT",
        body: JSON.stringify({ env: nextEnv }),
      });
      setCashfreeEnv(res.env === "production" ? "production" : "sandbox");
      setCfMsg(`Switched Cashfree Gateway to ${res.env.toUpperCase()} mode.`);
    } catch (err) {
      setCfMsg(err instanceof Error ? err.message : "Error switching Cashfree mode");
    }
  }

  async function setApproval(uid: string, approvalStatus: "approved" | "rejected") {
    await api(`/admin/reporters/${uid}/approval`, {
      method: "PATCH",
      body: JSON.stringify({ approvalStatus }),
    });
    await loadAll(token);
  }

  function printReporterDossier(r: ReporterItem) {
    const w = window.open("", "_blank");
    if (!w) {
      alert("Please allow popups to download/print the proof PDF.");
      return;
    }
    const consentTime = r.termsAcceptedAt
      ? new Date(r.termsAcceptedAt).toLocaleString()
      : r.createdAt
      ? new Date(r.createdAt).toLocaleString()
      : "Recorded";
    const esc = (s: string) =>
      String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    w.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>KYC & Consent Proof - ${esc(r.name)}</title>` +
        `<style>body{font-family:sans-serif;padding:24px;color:#111;max-width:820px;margin:auto}h1{color:#b91c1c;margin-bottom:4px}table{width:100%;border-collapse:collapse;margin:14px 0}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left;font-size:13px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:12px}.box{border:1px solid #cbd5e1;padding:10px;border-radius:6px}.box img{max-width:100%;max-height:240px;object-fit:contain;margin-top:6px}.legal{background:#f8fafc;border:1px solid #94a3b8;padding:12px;border-radius:6px;margin-top:16px;font-size:12.5px;line-height:1.5}@media print{.noprint{display:none}}</style></head><body>` +
        `<div class="noprint" style="margin-bottom:16px;"><button onclick="window.print()" style="padding:10px 18px;background:#b91c1c;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold;">Save as PDF / Print</button></div>` +
        `<h1>నవనిధి లోకల్ న్యూస్ — Official Reporter Verification & Consent Proof</h1>` +
        `<p style="color:#475569;font-size:13px;">Generated on: ${new Date().toLocaleString()}</p>` +
        `<table>` +
        `<tr><th>Reporter UID</th><td>${esc(r.uid)}</td><th>Approval Status</th><td>${esc((r.approvalStatus || "pending").toUpperCase())}</td></tr>` +
        `<tr><th>Full Name</th><td>${esc(r.name)}</td><th>Account Type</th><td>${esc(r.accountType === "poster_maker" ? `Poster Maker (${r.customBrandName || ""})` : "Public Reporter")}</td></tr>` +
        `<tr><th>Phone</th><td>${esc(r.phone)}</td><th>Email</th><td>${esc(r.email)}</td></tr>` +
        `<tr><th>District / Mandal</th><td>${esc(r.district)} / ${esc(r.mandal)}</td><th>Registered At</th><td>${esc(r.createdAt ? new Date(r.createdAt).toLocaleString() : "-")}</td></tr>` +
        `</table>` +
        `<div class="legal"><strong>Digital Consent & Legal Liability Record:</strong><br>` +
        `The reporter explicitly accepted the <strong>Terms & Conditions (${esc(r.termsVersion || "v1.0")})</strong> and <strong>Privacy Policy</strong> at <strong>${esc(consentTime)}</strong>.<br>` +
        `Under IT Act 2000 Sec. 79 (Intermediary Safe Harbor) and the accepted Reporter Agreement, the reporter bears 100% sole legal, civil, and criminal responsibility for all news, photos, and content published under their account.</div>` +
        `<div class="grid">` +
        (r.photoUrl ? `<div class="box"><strong>Live Photo</strong><br><img src="${r.photoUrl}"/></div>` : "") +
        (r.aadharFrontUrl ? `<div class="box"><strong>Aadhaar Front</strong><br><img src="${r.aadharFrontUrl}"/></div>` : "") +
        (r.aadharBackUrl ? `<div class="box"><strong>Aadhaar Back</strong><br><img src="${r.aadharBackUrl}"/></div>` : "") +
        (r.paymentProofUrl ? `<div class="box"><strong>Payment Proof</strong><br><img src="${r.paymentProofUrl}"/></div>` : "") +
        `</div></body></html>`
    );
    w.document.close();
  }

  async function uploadAdImage(file: File): Promise<string> {
    const contentType =
      file.type && file.type.startsWith("image/") ? file.type : "image/jpeg";
    try {
      const presign = await api("/media/presign", {
        method: "POST",
        body: JSON.stringify({ scope: "ad", contentType }),
      });
      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
      });
      if (putRes.ok && presign.publicUrl) return presign.publicUrl;
    } catch {}

    const res = await fetch("/api/media/upload?scope=ad", {
      method: "POST",
      headers: {
        "Content-Type": contentType,
        Authorization: `Bearer ${token}`,
      },
      body: file,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Ad upload failed");
    return data.publicUrl;
  }

  async function publishAd() {
    setAdMsg("");
    if (!adFile && !adImageUrl.trim()) {
      setAdMsg("Please choose a banner image or paste an image URL");
      return;
    }
    try {
      const imageUrl = adFile ? await uploadAdImage(adFile) : adImageUrl.trim();
      const extraImages: string[] = [];
      if (adType === "slider" || adType === "detail") {
        for (let i = 0; i < 3; i++) {
          if (extraFiles[i]) {
            extraImages.push(await uploadAdImage(extraFiles[i]!));
          } else if (extraUrls[i]?.trim()) {
            extraImages.push(extraUrls[i].trim());
          }
        }
      }
      await api("/admin/ads", {
        method: "POST",
        body: JSON.stringify({
          imageUrl,
          title: adTitle,
          clickUrl: adUrl,
          targetMandal: adMandal,
          adType,
          showAfterNews: adAfterNews,
          extraImages,
          isActive: adActive,
        }),
      });
      setAdFile(null);
      setAdImageUrl("");
      setAdTitle("");
      setAdUrl("");
      setExtraFiles([null, null, null]);
      setExtraUrls(["", "", ""]);
      setAdMsg("Ad published!");
      await loadAll(token);
    } catch (err) {
      setAdMsg(err instanceof Error ? err.message : "Failed to publish ad");
    }
  }

  async function addLocation() {
    setLocMsg("");
    const district = distSelect === "__NEW__" ? newDist.trim() : distSelect;
    const mandal = mandalInput.trim();
    if (!district || !mandal) {
      setLocMsg("District and mandal are required");
      return;
    }
    try {
      await api("/admin/locations", {
        method: "POST",
        body: JSON.stringify({ district, mandal }),
      });
      setNewDist("");
      setMandalInput("");
      setLocMsg(`Added: ${mandal} (${district})`);
      await loadAll(token);
    } catch (err) {
      setLocMsg(err instanceof Error ? err.message : "Error");
    }
  }

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#0b1220] text-white flex items-center justify-center">
        Loading Admin...
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#0b1220] text-slate-100 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-xl bg-[#162032] border border-[#24324a] p-6 flex flex-col gap-4"
        >
          <div>
            <h1 className="text-lg font-extrabold text-[#facc15]">
              నవనిధి లోకల్ న్యూస్ • Admin Login
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              కేవలం Admin అకౌంట్ మాత్రమే వెబ్‌లో లాగిన్ అవ్వగలదు.
            </p>
          </div>
          <div>
            <label className="text-xs text-slate-300 block mb-1">Admin Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="psdgandepalli@gmail.com"
              className="w-full px-3 py-2.5 rounded-lg bg-[#0f172a] border border-slate-700 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-slate-300 block mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full px-3 py-2.5 rounded-lg bg-[#0f172a] border border-slate-700 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#dc2626] text-white font-bold text-sm hover:bg-red-700"
          >
            Login as Admin
          </button>
          {loginMsg && <p className="text-xs text-red-400">{loginMsg}</p>}
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1220] text-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-[#080d17] border-b md:border-b-0 md:border-r border-slate-800 p-4 flex flex-col gap-1.5">
        <div className="pb-3 mb-2 border-b border-slate-800">
          <div className="text-lg font-extrabold text-[#facc15]">నవనిధి లోకల్ న్యూస్</div>
          <div className="text-xs text-slate-400">Admin Web Panel (Next.js)</div>
        </div>
        {(
          [
            ["dashboard", "📊 Dashboard"],
            ["reporters", "👥 Reporters Approval"],
            ["ads", "📢 Manage Ads"],
            ["locations", "📍 Districts & Mandals"],
            ["news", "📰 News Feed (15 Days)"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`text-left px-3 py-2.5 rounded-lg text-sm font-semibold ${
              tab === id
                ? "bg-[#dc2626] text-white"
                : "text-slate-300 hover:bg-[#162032]"
            }`}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          onClick={logout}
          className="mt-auto text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-red-400 hover:bg-[#162032]"
        >
          🚪 Logout
        </button>
      </aside>

      {/* Main */}
      <main className="flex-1 p-5 max-w-5xl">
        {tab === "dashboard" && stats && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                ["Total Reporters", stats.totalReporters],
                ["Active Subs", stats.activeSubscriptions],
                ["Active News", stats.activeNews],
                ["Active Ads", stats.activeAds],
                ["Districts / Mandals", `${stats.totalDistricts} / ${stats.totalMandals}`],
              ].map(([label, val]) => (
                <div
                  key={String(label)}
                  className="rounded-xl bg-[#162032] border border-[#24324a] p-4"
                >
                  <div className="text-xs text-slate-400">{label}</div>
                  <div className="text-2xl font-extrabold text-[#facc15] mt-1">{val}</div>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[#162032] border border-[#24324a] p-5">
              <h2 className="text-base font-bold text-[#facc15] mb-3">
                Subscription Plan Prices (₹)
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Reporter Monthly (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={monthlyPrice}
                    onChange={(e) => setMonthlyPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Reporter Yearly (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={yearlyPrice}
                    onChange={(e) => setYearlyPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Poster Maker Monthly (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={posterMonthlyPrice}
                    onChange={(e) => setPosterMonthlyPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Poster Maker Yearly (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={posterYearlyPrice}
                    onChange={(e) => setPosterYearlyPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={savePlanPrices}
                className="mt-3 px-4 py-2 rounded-lg bg-[#dc2626] text-white text-sm font-bold"
              >
                Save Plan Prices
              </button>
              {planMsg && <p className="text-xs text-green-400 mt-2">{planMsg}</p>}
            </div>

            <div className="rounded-xl bg-[#162032] border border-[#24324a] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#facc15]">
                  Cashfree Payment Gateway Mode
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Toggle between Sandbox (test keys) and Production (live keys) configured in .env
                </p>
                {cfMsg && <p className="text-xs text-green-400 mt-1">{cfMsg}</p>}
              </div>
              <div className="inline-flex rounded-lg bg-[#0f172a] border border-slate-700 p-1">
                <button
                  type="button"
                  onClick={() => toggleCashfreeEnv("sandbox")}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold ${
                    cashfreeEnv === "sandbox"
                      ? "bg-[#b45309] text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sandbox (Test)
                </button>
                <button
                  type="button"
                  onClick={() => toggleCashfreeEnv("production")}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold ${
                    cashfreeEnv === "production"
                      ? "bg-[#16a34a] text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Production (Live)
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-[#162032] border border-[#24324a] p-5">
              <h2 className="text-base font-bold text-[#facc15] mb-3">Recent Reporters</h2>
              {stats.recentReporters.map((r) => (
                <div
                  key={r.uid}
                  className="py-2.5 border-b border-slate-800 flex justify-between items-center text-sm"
                >
                  <div>
                    <strong>{r.name}</strong> ({r.email})
                    <div className="text-xs text-slate-400">
                      {r.mandal} • {r.district} • {r.phone}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      r.is_subscribed ? "text-green-400" : "text-yellow-400"
                    }`}
                  >
                    {r.is_subscribed ? "Subscribed" : "Free"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "reporters" && (
          <div className="rounded-xl bg-[#162032] border border-[#24324a] p-5 flex flex-col gap-3">
            <h2 className="text-base font-bold text-[#facc15]">
              Reporter KYC &amp; Payment Approvals
            </h2>
            {reporters.map((r) => (
              <div
                key={r.uid}
                className="rounded-xl bg-[#0b1220] border border-slate-800 p-4 flex flex-col gap-3"
              >
                <div className="flex justify-between items-start flex-wrap gap-2">
                  <div>
                    <div className="font-bold">
                      {r.name} <span className="text-slate-400 text-xs">({r.email})</span>{" "}
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-sky-400">
                        {r.accountType === "poster_maker"
                          ? `POSTER MAKER (${r.customBrandName || "Custom"})`
                          : "PUBLIC REPORTER"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {r.mandal} • {r.district} • 📞 {r.phone} • Plan:{" "}
                      {(r.paymentPlan || "monthly").toUpperCase()}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">
                      Terms &amp; Privacy ({r.termsVersion || "v1.0"}) Accepted:{" "}
                      {r.termsAcceptedAt
                        ? new Date(r.termsAcceptedAt).toLocaleString()
                        : r.createdAt
                        ? new Date(r.createdAt).toLocaleString()
                        : "Recorded"}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      r.approvalStatus === "approved"
                        ? "text-green-400"
                        : r.approvalStatus === "rejected"
                        ? "text-red-400"
                        : "text-yellow-400"
                    }`}
                  >
                    {(r.approvalStatus || "pending").toUpperCase()}
                  </span>
                </div>

                <div className="flex flex-wrap gap-3">
                  {[
                    ["Live Photo", r.photoUrl],
                    ["Aadhaar Front", r.aadharFrontUrl],
                    ["Aadhaar Back", r.aadharBackUrl],
                    ["Payment Proof", r.paymentProofUrl],
                  ]
                    .filter(([, url]) => Boolean(url))
                    .map(([label, url]) => (
                      <div key={label} className="text-xs">
                        <div className="mb-1">
                          {label} (
                          <a
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sky-400 underline"
                          >
                            Open
                          </a>
                          )
                        </div>
                        <img
                          src={url}
                          alt={label}
                          className="w-28 h-20 object-cover rounded-lg border border-slate-700"
                        />
                      </div>
                    ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setApproval(r.uid, "approved")}
                    className="px-3 py-1.5 rounded-lg bg-green-600 text-white text-xs font-bold"
                  >
                    ✓ Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setApproval(r.uid, "rejected")}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold"
                  >
                    ✕ Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => printReporterDossier(r)}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold"
                  >
                    📄 Print / Download KYC &amp; Terms Proof (PDF)
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "ads" && (
          <div className="flex flex-col gap-5">
            <div className="rounded-xl bg-[#162032] border border-[#24324a] p-5 flex flex-col gap-3">
              <h2 className="text-base font-bold text-[#facc15]">
                Add Advertisement (యాడ్ జోడించండి)
              </h2>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setAdFile(e.target.files?.[0] || null)}
                className="text-xs"
              />
              <input
                type="url"
                value={adImageUrl}
                onChange={(e) => setAdImageUrl(e.target.value)}
                placeholder="OR Banner Image URL (Optional)"
                className="px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
              />
              <input
                type="text"
                value={adTitle}
                onChange={(e) => setAdTitle(e.target.value)}
                placeholder="Title / Business Name (Optional)"
                className="px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
              />
              <input
                type="url"
                value={adUrl}
                onChange={(e) => setAdUrl(e.target.value)}
                placeholder="Click Action Link (https://wa.me/...)"
                className="px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={adMandal}
                  onChange={(e) => setAdMandal(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
                >
                  <option value="All">All Mandals</option>
                  {mandals.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={adType}
                  onChange={(e) => setAdType(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
                >
                  <option value="standard">Standard Ad (సింగిల్ బ్యానర్)</option>
                  <option value="slider">Slider Ad (4 ఇమేజ్‌ల వరకు)</option>
                  <option value="fullpage">Full-Page Vertical Ad (నిలువు యాడ్)</option>
                  <option value="detail">News Detail Ad (వార్త పేజీ స్క్రోల్ యాడ్ - 4 వరకు)</option>
                </select>
              </div>
              {adType !== "detail" && (
                <div>
                  <label className="text-xs text-slate-300 block mb-1">
                    Show After How Many News Posts
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={adAfterNews}
                    onChange={(e) => setAdAfterNews(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
                  />
                </div>
              )}
              {(adType === "slider" || adType === "detail") && (
                <div className="p-3 rounded-lg border border-dashed border-slate-600 flex flex-col gap-2">
                  <div className="text-xs font-bold text-[#facc15]">
                    Extra Images (Image 2, 3, 4 - Optional)
                  </div>
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const next = [...extraFiles];
                          next[i] = e.target.files?.[0] || null;
                          setExtraFiles(next);
                        }}
                        className="text-xs"
                      />
                      <input
                        type="url"
                        value={extraUrls[i]}
                        onChange={(e) => {
                          const next = [...extraUrls];
                          next[i] = e.target.value;
                          setExtraUrls(next);
                        }}
                        placeholder={`Image ${i + 2} URL`}
                        className="px-3 py-1.5 rounded-lg bg-[#0f172a] border border-slate-700 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={adActive}
                  onChange={(e) => setAdActive(e.target.checked)}
                />
                Active
              </label>
              <button
                type="button"
                onClick={publishAd}
                className="px-4 py-2 rounded-lg bg-[#dc2626] text-white text-sm font-bold w-fit"
              >
                Publish Ad
              </button>
              {adMsg && <p className="text-xs text-green-400">{adMsg}</p>}
            </div>

            <div className="rounded-xl bg-[#162032] border border-[#24324a] p-5">
              <h2 className="text-base font-bold text-[#facc15] mb-3">
                Existing Advertisements
              </h2>
              {ads.map((a) => (
                <div
                  key={a.adId}
                  className="py-3 border-b border-slate-800 flex justify-between items-center gap-3"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={a.imageUrl}
                      alt={a.title}
                      className="w-20 h-12 object-cover rounded-md"
                    />
                    <div className="text-sm">
                      <strong>{a.title || "Untitled Ad"}</strong> ({a.isActive ? "Active" : "Off"})
                      <div className="text-xs text-slate-400">
                        Type: {a.adType} • Mandal: {a.targetMandal}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/admin/ads/${a.adId}`, {
                          method: "PATCH",
                          body: JSON.stringify({ isActive: !a.isActive }),
                        });
                        await loadAll(token);
                      }}
                      className="px-3 py-1 rounded bg-sky-600 text-xs font-bold"
                    >
                      {a.isActive ? "Turn Off" : "Turn On"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api(`/admin/ads/${a.adId}`, { method: "DELETE" });
                        await loadAll(token);
                      }}
                      className="px-3 py-1 rounded bg-red-600 text-xs font-bold"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "locations" && (
          <div className="flex flex-col gap-5">
            <div className="rounded-xl bg-[#162032] border border-[#24324a] p-5 flex flex-col gap-3">
              <h2 className="text-base font-bold text-[#facc15]">
                Manage Districts &amp; Mandals
              </h2>
              <select
                value={distSelect}
                onChange={(e) => setDistSelect(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
              >
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="__NEW__">+ Add New District</option>
              </select>
              {distSelect === "__NEW__" && (
                <input
                  type="text"
                  value={newDist}
                  onChange={(e) => setNewDist(e.target.value)}
                  placeholder="కొత్త జిల్లా పేరు"
                  className="px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
                />
              )}
              <input
                type="text"
                value={mandalInput}
                onChange={(e) => setMandalInput(e.target.value)}
                placeholder="మండలం పేరు"
                className="px-3 py-2 rounded-lg bg-[#0f172a] border border-slate-700 text-sm"
              />
              <button
                type="button"
                onClick={addLocation}
                className="px-4 py-2 rounded-lg bg-[#dc2626] text-white text-sm font-bold w-fit"
              >
                Add Mandal
              </button>
              {locMsg && <p className="text-xs text-green-400">{locMsg}</p>}
            </div>

            <div className="rounded-xl bg-[#162032] border border-[#24324a] p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#facc15]">
                  Districts &amp; Mandals Hierarchy ({groupedLocations.length} Districts •{" "}
                  {locations.length} Mandals)
                </h2>
                <span className="text-xs text-slate-400">
                  1 Public Reporter / Mandal • Unlimited Poster Makers
                </span>
              </div>

              {groupedLocations.map(([districtName, mandalItems]) => {
                const assignedCount = mandalItems.filter((l) =>
                  reporters.some(
                    (r) =>
                      r.district === l.district &&
                      r.mandal === l.mandal &&
                      r.accountType !== "poster_maker" &&
                      r.approvalStatus !== "rejected"
                  )
                ).length;

                return (
                  <details
                    key={districtName}
                    className="rounded-lg bg-[#0f172a] border border-slate-800 overflow-hidden"
                  >
                    <summary className="px-4 py-3 cursor-pointer flex flex-wrap items-center justify-between gap-2 hover:bg-[#1e293b]/50 select-none">
                      <span className="font-bold text-sm text-white">
                        {districtName}
                      </span>
                      <span className="flex items-center gap-2 text-xs">
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                          {mandalItems.length} Mandals
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-amber-900/50 text-amber-300">
                          {assignedCount} Assigned
                        </span>
                      </span>
                    </summary>

                    <div className="border-t border-slate-800 divide-y divide-slate-800/70">
                      {mandalItems.map((l) => {
                        const assignedReporter = reporters.find(
                          (r) =>
                            r.district === l.district &&
                            r.mandal === l.mandal &&
                            r.accountType !== "poster_maker" &&
                            r.approvalStatus !== "rejected"
                        );
                        const posterMakerCount = reporters.filter(
                          (r) =>
                            r.district === l.district &&
                            r.mandal === l.mandal &&
                            r.accountType === "poster_maker"
                        ).length;

                        return (
                          <div
                            key={l.id}
                            className="px-4 py-2.5 flex flex-wrap justify-between items-center gap-2 text-sm"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <strong className="text-slate-100">{l.mandal}</strong>
                              {assignedReporter ? (
                                <span className="px-2 py-0.5 rounded-full bg-amber-900/60 text-amber-200 text-[11px] font-semibold">
                                  Reporter: {assignedReporter.name} (
                                  {assignedReporter.approvalStatus})
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-900/50 text-emerald-300 text-[11px] font-semibold">
                                  Open for Reporter
                                </span>
                              )}
                              {posterMakerCount > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-sky-900/50 text-sky-300 text-[11px]">
                                  {posterMakerCount} Poster Maker
                                  {posterMakerCount > 1 ? "s" : ""}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await api(`/admin/locations/${l.id}`, {
                                  method: "DELETE",
                                });
                                await loadAll(token);
                              }}
                              className="px-3 py-1 rounded bg-red-600/90 hover:bg-red-600 text-xs font-bold"
                            >
                              Delete
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        )}

        {tab === "news" && (
          <div className="rounded-xl bg-[#162032] border border-[#24324a] p-5">
            <h2 className="text-base font-bold text-[#facc15] mb-3">
              Active News Posts (Last 15 Days)
            </h2>
            {newsList.map((p) => (
              <div
                key={p.postId}
                className="py-3 border-b border-slate-800 flex justify-between items-center gap-3"
              >
                <div className="flex items-center gap-3">
                  {p.imageUrl && (
                    <img
                      src={p.imageUrl}
                      alt={p.headline}
                      className="w-20 h-12 object-cover rounded-md"
                    />
                  )}
                  <div className="text-sm">
                    <strong>{p.headline}</strong>
                    <div className="text-xs text-slate-400">
                      {p.mandal} • {p.district} • By {p.reporterName} • 👁 {p.viewsCount} views
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await api(`/admin/news/${p.postId}`, { method: "DELETE" });
                    await loadAll(token);
                  }}
                  className="px-3 py-1 rounded bg-red-600 text-xs font-bold"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
