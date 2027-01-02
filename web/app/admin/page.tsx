"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import AdminTechniciansTab from "@/components/AdminTechniciansTab";
import AdminDirectoryTab from "@/components/AdminDirectoryTab";
import AdminJobsTab from "@/components/AdminJobsTab";
import AdminRentalsTab from "@/components/AdminRentalsTab";

type Tab = "dashboard" | "reporters" | "ads" | "technicians" | "services" | "jobs" | "rentals" | "locations" | "news" | "health";
type ReporterFilter = "all" | "pending" | "approved" | "rejected";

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
  subscriptionExpiry?: string | null;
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
  extraLinks?: string[];
  isActive: boolean;
  expireAt?: string | null;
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
  createdAt?: string | null;
  expireAt?: string | null;
}

function formatNewsExpiry(expireAt?: string | null): {
  label: string;
  urgent: boolean;
} | null {
  if (!expireAt) return null;
  const expMs = new Date(expireAt).getTime();
  if (Number.isNaN(expMs)) return null;
  const daysLeft = Math.max(0, Math.ceil((expMs - Date.now()) / 86400000));
  const dateStr = new Date(expMs).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return {
    label:
      daysLeft === 0
        ? `Expires today (${dateStr})`
        : `Expires ${dateStr} (${daysLeft}d left)`,
    urgent: daysLeft <= 2,
  };
}

interface SystemHealthData {
  database: {
    usedBytes: number;
    limitBytes: number;
    connections: number;
    latencyMs: number;
    tables: { name: string; bytes: number; rows: number }[];
  };
  storage: {
    configured: boolean;
    publicBytes: number;
    publicObjects: number;
    privateBytes: number;
    privateObjects: number;
    totalBytes: number;
    totalObjects: number;
    truncated: boolean;
    limitBytes: number;
    latencyMs: number | null;
    checkedAt?: string;
  };
  redis: {
    configured: boolean;
    latencyMs: number | null;
  };
  activity: {
    posts24h: number;
    totalViews: number;
    pendingApprovals: number;
    paidOrders24h: number;
  };
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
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

/* Phosphor-style crisp stroke icons */
function Icon({
  name,
  className = "w-4 h-4",
}: {
  name:
    | "grid"
    | "users"
    | "megaphone"
    | "mapPin"
    | "newspaper"
    | "signOut"
    | "check"
    | "x"
    | "fileText"
    | "refresh"
    | "shield"
    | "trash"
    | "eye"
    | "search"
    | "receipt";
  className?: string;
}) {
  const props = {
    viewBox: "0 0 256 256",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 18,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true,
  };
  switch (name) {
    case "grid":
      return (
        <svg {...props}>
          <rect x="44" y="44" width="68" height="68" rx="8" />
          <rect x="144" y="44" width="68" height="68" rx="8" />
          <rect x="44" y="144" width="68" height="68" rx="8" />
          <rect x="144" y="144" width="68" height="68" rx="8" />
        </svg>
      );
    case "users":
      return (
        <svg {...props}>
          <circle cx="96" cy="108" r="40" />
          <path d="M24 200c14-32 42-48 72-48s58 16 72 48" />
          <path d="M168 68a36 36 0 0 1 0 72" />
          <path d="M188 156c24 6 40 22 48 44" />
        </svg>
      );
    case "megaphone":
      return (
        <svg {...props}>
          <path d="M152 80v96l64 24V56l-64 24Z" />
          <path d="M40 96h112v64H40a16 16 0 0 1-16-16v-32a16 16 0 0 1 16-16Z" />
          <path d="M72 160v40a12 12 0 0 0 12 12h16" />
        </svg>
      );
    case "mapPin":
      return (
        <svg {...props}>
          <path d="M128 24a72 72 0 0 0-72 72c0 56 72 136 72 136s72-80 72-136a72 72 0 0 0-72-72Z" />
          <circle cx="128" cy="96" r="24" />
        </svg>
      );
    case "newspaper":
      return (
        <svg {...props}>
          <path d="M48 56h152a8 8 0 0 1 8 8v120a16 16 0 0 1-16 16H40a16 16 0 0 1-16-16V96" />
          <path d="M88 104h80M88 136h80M88 168h48" />
        </svg>
      );
    case "signOut":
      return (
        <svg {...props}>
          <path d="M104 40H56a8 8 0 0 0-8 8v160a8 8 0 0 0 8 8h48" />
          <path d="M168 88l40 40-40 40M208 128H104" />
        </svg>
      );
    case "check":
      return (
        <svg {...props}>
          <path d="M48 136l56 56L216 80" />
        </svg>
      );
    case "x":
      return (
        <svg {...props}>
          <path d="M192 64L64 192M64 64l128 128" />
        </svg>
      );
    case "fileText":
      return (
        <svg {...props}>
          <path d="M200 224H56a8 8 0 0 1-8-8V40a8 8 0 0 1 8-8h96l56 56v128a8 8 0 0 1-8 8Z" />
          <path d="M152 32v56h56M96 136h64M96 168h64" />
        </svg>
      );
    case "refresh":
      return (
        <svg {...props}>
          <path d="M192 80a80 80 0 1 0 16 76" />
          <path d="M168 80h32V48" />
        </svg>
      );
    case "shield":
      return (
        <svg {...props}>
          <path d="M40 56h176v56c0 88-88 120-88 120S40 200 40 112V56Z" />
          <path d="M96 128l24 24 48-48" />
        </svg>
      );
    case "trash":
      return (
        <svg {...props}>
          <path d="M40 64h176M104 64V40h48v24M64 64v144a8 8 0 0 0 8 8h112a8 8 0 0 0 8-8V64" />
        </svg>
      );
    case "eye":
      return (
        <svg {...props}>
          <path d="M16 128s44-72 112-72 112 72 112 72-44 72-112 72S16 128 16 128Z" />
          <circle cx="128" cy="128" r="28" />
        </svg>
      );
    case "search":
      return (
        <svg {...props}>
          <circle cx="112" cy="112" r="72" />
          <path d="M164 164l52 52" />
        </svg>
      );
    case "receipt":
      return (
        <svg {...props}>
          <path d="M40 48h176v168l-28-16-30 16-30-16-30 16-30-16-28 16V48Z" />
          <path d="M88 104h80M88 144h56" />
        </svg>
      );
  }
}

export default function AdminDashboardPage() {
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("dashboard");
  const [refreshing, setRefreshing] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginMsg, setLoginMsg] = useState("");

  const [stats, setStats] = useState<StatsData | null>(null);
  const [systemHealth, setSystemHealth] = useState<SystemHealthData | null>(null);
  const [healthBusy, setHealthBusy] = useState(false);
  const [reporters, setReporters] = useState<ReporterItem[]>([]);
  const [approvingUid, setApprovingUid] = useState<string | null>(null);
  const [reporterFilter, setReporterFilter] = useState<ReporterFilter>("all");
  const [reporterDistrictFilter, setReporterDistrictFilter] = useState("All");
  const [reporterMandalFilter, setReporterMandalFilter] = useState("All");
  const [reporterQuery, setReporterQuery] = useState("");
  const [selectedReporterUid, setSelectedReporterUid] = useState<string | null>(null);
  const [idCardReporter, setIdCardReporter] = useState<ReporterItem | null>(null);
  const [subBusyUid, setSubBusyUid] = useState<string | null>(null);
  const [photoBusyUid, setPhotoBusyUid] = useState<string | null>(null);
  const [editProfileState, setEditProfileState] = useState<{
    uid: string;
    name: string;
    email: string;
    phone: string;
    designation: string;
    district: string;
    mandal: string;
    accountType: "public_reporter" | "poster_maker";
    customBrandName: string;
    busy: boolean;
    error: string;
  } | null>(null);
  const [cropState, setCropState] = useState<{
    uid: string;
    objectUrl: string;
    natW: number;
    natH: number;
    zoom: number;
    offsetX: number;
    offsetY: number;
    dragging: boolean;
    lastX: number;
    lastY: number;
  } | null>(null);
  const [customSubDays, setCustomSubDays] = useState("30");
  const [subFeedback, setSubFeedback] = useState("");
  const [subFeedbackIsError, setSubFeedbackIsError] = useState(false);
  const [showAddReporter, setShowAddReporter] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPassword, setAddPassword] = useState("");
  const [addPhone, setAddPhone] = useState("");
  const [addAccountType, setAddAccountType] = useState<"reporter" | "poster_maker">("reporter");
  const [addBrandName, setAddBrandName] = useState("");
  const [addDistrict, setAddDistrict] = useState("");
  const [addMandal, setAddMandal] = useState("");
  const [addPlan, setAddPlan] = useState<"monthly" | "yearly" | "custom">("monthly");
  const [addDays, setAddDays] = useState("30");
  const [addReporterBusy, setAddReporterBusy] = useState(false);
  const [addReporterError, setAddReporterError] = useState("");
  const [ads, setAds] = useState<AdItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [locationQuery, setLocationQuery] = useState("");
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
  const [adType, setAdType] = useState("fullpage");
  const [adAfterNews, setAdAfterNews] = useState(4);
  const [adDurationMode, setAdDurationMode] = useState<"none" | "days" | "date">("none");
  const [adDurationDays, setAdDurationDays] = useState(30);
  const [adEndDate, setAdEndDate] = useState("");
  const [adActive, setAdActive] = useState(true);
  const [editingAdId, setEditingAdId] = useState<string | null>(null);
  const [extraSlotCount, setExtraSlotCount] = useState(0);
  const [extraFiles, setExtraFiles] = useState<(File | null)[]>(() => Array(9).fill(null));
  const [extraUrls, setExtraUrls] = useState<string[]>(() => Array(9).fill(""));
  const [extraLinks, setExtraLinks] = useState<string[]>(() => Array(9).fill(""));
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
      setRefreshing(true);
      try {
        const [s, p, r, a, l, n, cf, sh] = await Promise.all([
          api("/admin/stats", {}, jwt),
          api("/settings/plans", {}, jwt),
          api("/admin/reporters", {}, jwt),
          api("/admin/ads", {}, jwt),
          api("/locations", {}, jwt),
          api("/news?limit=50", {}, jwt),
          api("/admin/settings/cashfree", {}, jwt),
          api("/admin/system-health", {}, jwt).catch(() => null),
        ]);
        setStats(s);
        if (sh) setSystemHealth(sh);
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
      } finally {
        setRefreshing(false);
      }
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

  const pendingCount = useMemo(
    () => reporters.filter((r) => (r.approvalStatus || "pending") === "pending").length,
    [reporters]
  );

  const reporterMandalOptions = useMemo(() => {
    const filtered =
      reporterDistrictFilter === "All"
        ? locations
        : locations.filter((l) => l.district === reporterDistrictFilter);
    return Array.from(new Set(filtered.map((l) => l.mandal)));
  }, [locations, reporterDistrictFilter]);

  const filteredReporters = useMemo(() => {
    const q = reporterQuery.trim().toLowerCase();
    return reporters.filter((r) => {
      const status = (r.approvalStatus || "pending").toLowerCase();
      if (reporterFilter !== "all" && status !== reporterFilter) return false;
      if (reporterDistrictFilter !== "All" && r.district !== reporterDistrictFilter) {
        return false;
      }
      if (reporterMandalFilter !== "All" && r.mandal !== reporterMandalFilter) {
        return false;
      }
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.district.toLowerCase().includes(q) ||
        r.mandal.toLowerCase().includes(q)
      );
    });
  }, [
    reporters,
    reporterFilter,
    reporterDistrictFilter,
    reporterMandalFilter,
    reporterQuery,
  ]);

  const selectedReporter = useMemo(
    () => reporters.find((r) => r.uid === selectedReporterUid) || null,
    [reporters, selectedReporterUid]
  );

  const groupedLocations = useMemo(() => {
    const q = locationQuery.trim().toLowerCase();
    const map = new Map<string, LocationItem[]>();
    for (const loc of locations) {
      if (
        q &&
        !loc.district.toLowerCase().includes(q) &&
        !loc.mandal.toLowerCase().includes(q)
      ) {
        continue;
      }
      const list = map.get(loc.district) || [];
      list.push(loc);
      map.set(loc.district, list);
    }
    return Array.from(map.entries());
  }, [locations, locationQuery]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginMsg("");
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (data.user?.role !== "admin") {
        setLoginMsg("Admin access is required for this panel.");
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
        `Saved prices. Reporter ₹${monthlyPrice}/₹${yearlyPrice}, Poster Maker ₹${posterMonthlyPrice}/₹${posterYearlyPrice}.`
      );
    } catch (err) {
      setPlanMsg(err instanceof Error ? err.message : "Error saving prices");
    }
  }

  async function refreshSystemHealth() {
    setHealthBusy(true);
    try {
      const sh = await api("/admin/system-health?refresh=1");
      setSystemHealth(sh);
    } finally {
      setHealthBusy(false);
    }
  }

  async function toggleCashfreeEnv(nextEnv: "sandbox" | "production") {
    if (nextEnv === cashfreeEnv) return;
    if (
      nextEnv === "sandbox" &&
      !window.confirm(
        "WARNING: Switching Cashfree to SANDBOX (Test) mode will stop real live payments in the app! Are you sure you want to switch to Sandbox?"
      )
    ) {
      return;
    }
    setCfMsg("");
    try {
      const res = await api("/admin/settings/cashfree", {
        method: "PUT",
        body: JSON.stringify({ env: nextEnv }),
      });
      setCashfreeEnv(res.env === "production" ? "production" : "sandbox");
      setCfMsg(`Cashfree gateway switched to ${res.env.toUpperCase()} mode.`);
    } catch (err) {
      setCfMsg(err instanceof Error ? err.message : "Error switching Cashfree mode");
    }
  }

  async function setApproval(uid: string, approvalStatus: "approved" | "rejected") {
    setApprovingUid(uid);
    try {
      await api(`/admin/reporters/${uid}/approval`, {
        method: "PATCH",
        body: JSON.stringify({ approvalStatus }),
      });
      setReporters((prev) =>
        prev.map((item) =>
          item.uid === uid ? { ...item, approvalStatus } : item
        )
      );
      await loadAll(token);
    } finally {
      setApprovingUid(null);
    }
  }

  async function updateReporterSubscription(
    uid: string,
    payload: { action: "extend" | "deactivate"; plan?: "monthly" | "yearly" | "custom"; days?: number }
  ) {
    setSubBusyUid(uid);
    setSubFeedback("");
    try {
      const res = await api(`/admin/reporters/${uid}/subscription`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      if (res?.reporter) {
        setReporters((prev) =>
          prev.map((item) => (item.uid === uid ? res.reporter : item))
        );
      }
      setSubFeedback(
        payload.action === "deactivate"
          ? "Subscription deactivated."
          : "Subscription updated successfully."
      );
      await loadAll(token);
    } catch (err: unknown) {
      setSubFeedback(err instanceof Error ? err.message : "Failed to update subscription");
    } finally {
      setSubBusyUid(null);
    }
  }

  async function createManualReporter(e: React.FormEvent) {
    e.preventDefault();
    setAddReporterBusy(true);
    setAddReporterError("");
    try {
      const days =
        addPlan === "yearly"
          ? 365
          : addPlan === "custom"
            ? Math.max(1, Number(addDays) || 30)
            : 30;
      await api("/admin/reporters", {
        method: "POST",
        body: JSON.stringify({
          name: addName.trim(),
          email: addEmail.trim(),
          password: addPassword,
          phone: addPhone.trim(),
          district: addDistrict || districts[0] || "",
          mandal: addMandal,
          accountType: addAccountType,
          customBrandName: addBrandName.trim(),
          paymentPlan: addPlan === "yearly" ? "yearly" : "monthly",
          durationDays: days,
        }),
      });
      setShowAddReporter(false);
      setAddName("");
      setAddEmail("");
      setAddPassword("");
      setAddPhone("");
      setAddBrandName("");
      setAddPlan("monthly");
      setAddDays("30");
      await loadAll(token);
    } catch (err: unknown) {
      setAddReporterError(err instanceof Error ? err.message : "Failed to add reporter");
    } finally {
      setAddReporterBusy(false);
    }
  }

  function printReporterDossier(r: ReporterItem) {
    const w = window.open("", "_blank");
    if (!w) {
      alert("Please allow popups to download or print the proof PDF.");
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
    const isCashfreeRef = (r.paymentProofUrl || "").startsWith("cashfree:");
    const cashfreeOrderId = isCashfreeRef
      ? r.paymentProofUrl.replace("cashfree:", "")
      : "";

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
        `<tr><th>District / Mandal</th><td>${esc(r.district)} / ${esc(r.mandal)}</td><th>Registered At</th><td>${esc(r.createdAt ? new Date(r.createdAt).toLocaleString() : "Recorded")}</td></tr>` +
        `<tr><th>Payment Verification</th><td colspan="3">${isCashfreeRef ? `Verified Cashfree Order (${esc(cashfreeOrderId)})` : esc(r.paymentProofUrl || "Recorded")}</td></tr>` +
        `</table>` +
        `<div class="legal"><strong>Digital Consent & Legal Liability Record:</strong><br>` +
        `The reporter explicitly accepted the <strong>Terms & Conditions (${esc(r.termsVersion || "v1.0")})</strong> and <strong>Privacy Policy</strong> at <strong>${esc(consentTime)}</strong>.<br>` +
        `Under IT Act 2000 Sec. 79 (Intermediary Safe Harbor) and the accepted Reporter Agreement, the reporter bears 100% sole legal, civil, and criminal responsibility for all news, photos, and content published under their account.</div>` +
        `<div class="grid">` +
        (r.photoUrl ? `<div class="box"><strong>Live Photo</strong><br><img src="${r.photoUrl}"/></div>` : "") +
        (r.aadharFrontUrl ? `<div class="box"><strong>Aadhaar Front</strong><br><img src="${r.aadharFrontUrl}"/></div>` : "") +
        (r.aadharBackUrl ? `<div class="box"><strong>Aadhaar Back</strong><br><img src="${r.aadharBackUrl}"/></div>` : "") +
        (!isCashfreeRef && r.paymentProofUrl && r.paymentProofUrl.startsWith("http")
          ? `<div class="box"><strong>Payment Proof</strong><br><img src="${r.paymentProofUrl}"/></div>`
          : "") +
        `</div></body></html>`
    );
    w.document.close();
  }

  async function uploadMediaBlob(
    payload: Blob,
    scope: "ad" | "kyc" = "ad"
  ): Promise<string> {
    const contentType =
      payload.type && payload.type.startsWith("image/") ? payload.type : "image/jpeg";
    try {
      const presign = await api("/media/presign", {
        method: "POST",
        body: JSON.stringify({ scope, contentType }),
      });
      const putRes = await fetch(presign.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: payload,
      });
      const refUrl = presign.storedRef || presign.publicUrl;
      if (putRes.ok && refUrl) return refUrl;
    } catch {}

    const res = await fetch(`/api/media/upload?scope=${scope}`, {
      method: "POST",
      headers: {
        "Content-Type": contentType,
        Authorization: `Bearer ${token}`,
      },
      body: payload,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Upload failed");
    return data.storedRef || data.publicUrl;
  }

  async function uploadAdImage(file: File): Promise<string> {
    return uploadMediaBlob(file, "ad");
  }

  function clampCropOffsets(
    offsetX: number,
    offsetY: number,
    natW: number,
    natH: number,
    zoom: number
  ) {
    const previewSize = 240;
    const baseScale = Math.max(previewSize / natW, previewSize / natH);
    const maxX = Math.max(0, (natW * baseScale * zoom - previewSize) / 2);
    const maxY = Math.max(0, (natH * baseScale * zoom - previewSize) / 2);
    return {
      offsetX: Math.max(-maxX, Math.min(maxX, offsetX)),
      offsetY: Math.max(-maxY, Math.min(maxY, offsetY)),
    };
  }

  function openEditProfile(r: ReporterItem) {
    setEditProfileState({
      uid: r.uid,
      name: r.name,
      email: r.email,
      phone: r.phone,
      designation: r.designation || "News Reporter",
      district: r.district,
      mandal: r.mandal,
      accountType:
        r.accountType === "poster_maker" ? "poster_maker" : "public_reporter",
      customBrandName: r.customBrandName || "",
      busy: false,
      error: "",
    });
  }

  async function saveEditProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!editProfileState) return;
    setEditProfileState((prev) => (prev ? { ...prev, busy: true, error: "" } : prev));
    try {
      const res = await api(`/admin/reporters/${editProfileState.uid}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editProfileState.name,
          email: editProfileState.email,
          phone: editProfileState.phone,
          designation: editProfileState.designation,
          district: editProfileState.district,
          mandal: editProfileState.mandal,
          accountType: editProfileState.accountType,
          customBrandName: editProfileState.customBrandName,
        }),
      });
      if (res?.reporter) {
        setReporters((prev) =>
          prev.map((item) =>
            item.uid === editProfileState.uid ? res.reporter : item
          )
        );
      }
      setEditProfileState(null);
      setSubFeedback("Reporter profile updated successfully.");
      setSubFeedbackIsError(false);
      await loadAll(token);
    } catch (err: unknown) {
      setEditProfileState((prev) =>
        prev
          ? {
              ...prev,
              busy: false,
              error: err instanceof Error ? err.message : "Failed to update profile",
            }
          : prev
      );
    }
  }

  function openPhotoCropper(uid: string, file: File) {
    const objectUrl = URL.createObjectURL(file);
    setCropState({
      uid,
      objectUrl,
      natW: 240,
      natH: 240,
      zoom: 1,
      offsetX: 0,
      offsetY: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
    });
  }

  async function saveCroppedProfilePhoto() {
    if (!cropState) return;
    const { uid, objectUrl, zoom, offsetX, offsetY } = cropState;
    setPhotoBusyUid(uid);
    setSubFeedback("");
    setSubFeedbackIsError(false);
    try {
      const croppedBlob = await new Promise<Blob>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const outSize = 512;
          const previewSize = 240;
          const canvas = document.createElement("canvas");
          canvas.width = outSize;
          canvas.height = outSize;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            reject(new Error("Canvas not supported"));
            return;
          }
          ctx.fillStyle = "#111111";
          ctx.fillRect(0, 0, outSize, outSize);

          const baseScale = Math.max(outSize / img.width, outSize / img.height);
          const scale = baseScale * zoom;
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          const ratio = outSize / previewSize;
          const dx = (outSize - drawW) / 2 + offsetX * ratio;
          const dy = (outSize - drawH) / 2 + offsetY * ratio;
          ctx.drawImage(img, dx, dy, drawW, drawH);

          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob);
              else reject(new Error("Failed to export cropped image"));
            },
            "image/jpeg",
            0.9
          );
        };
        img.onerror = () => reject(new Error("Failed to load selected image"));
        img.src = objectUrl;
      });

      const uploadedUrl = await uploadMediaBlob(croppedBlob, "kyc");
      const res = await api(`/admin/reporters/${uid}/photo`, {
        method: "PATCH",
        body: JSON.stringify({ photoUrl: uploadedUrl }),
      });
      if (res?.reporter) {
        setReporters((prev) =>
          prev.map((item) => (item.uid === uid ? res.reporter : item))
        );
      }
      URL.revokeObjectURL(objectUrl);
      setCropState(null);
      setSubFeedback("Profile photo updated successfully.");
      setSubFeedbackIsError(false);
      await loadAll(token);
    } catch (err: unknown) {
      setSubFeedback(err instanceof Error ? err.message : "Failed to update photo");
      setSubFeedbackIsError(true);
    } finally {
      setPhotoBusyUid(null);
    }
  }

  function resetAdForm() {
    setEditingAdId(null);
    setAdFile(null);
    setAdImageUrl("");
    setAdTitle("");
    setAdUrl("");
    setAdMandal("All");
    setAdType("fullpage");
    setAdAfterNews(4);
    setAdDurationMode("none");
    setAdDurationDays(30);
    setAdEndDate("");
    setAdActive(true);
    setExtraSlotCount(0);
    setExtraFiles(Array(9).fill(null));
    setExtraUrls(Array(9).fill(""));
    setExtraLinks(Array(9).fill(""));
  }

  function startEditAd(a: AdItem) {
    setEditingAdId(a.adId);
    setAdFile(null);
    setAdImageUrl(a.imageUrl || "");
    setAdTitle(a.title || "");
    setAdUrl(a.clickUrl || "");
    setAdMandal(a.targetMandal || "All");
    setAdType(a.adType || "fullpage");
    setAdAfterNews(a.showAfterNews ?? 4);
    setAdActive(Boolean(a.isActive));
    if (a.expireAt) {
      const dt = new Date(a.expireAt);
      if (!Number.isNaN(dt.getTime())) {
        setAdDurationMode("date");
        setAdEndDate(dt.toISOString().slice(0, 10));
      } else {
        setAdDurationMode("none");
        setAdEndDate("");
      }
    } else {
      setAdDurationMode("none");
      setAdEndDate("");
    }
    const existingExtras = (a.extraImages || []).slice(0, 9);
    const existingLinks = (a.extraLinks || []).slice(0, 9);
    const paddedUrls = Array(9).fill("");
    const paddedLinks = Array(9).fill("");
    existingExtras.forEach((u, idx) => {
      paddedUrls[idx] = u;
    });
    existingLinks.forEach((l, idx) => {
      paddedLinks[idx] = l;
    });
    setExtraFiles(Array(9).fill(null));
    setExtraUrls(paddedUrls);
    setExtraLinks(paddedLinks);
    setExtraSlotCount(existingExtras.length);
    setAdMsg("");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  async function publishAd() {
    setAdMsg("");
    if (!adFile && !adImageUrl.trim()) {
      setAdMsg("Select a banner image or paste an image URL.");
      return;
    }
    try {
      const imageUrl = adFile ? await uploadAdImage(adFile) : adImageUrl.trim();
      const extraImages: string[] = [];
      const nextExtraLinks: string[] = [];
      for (let i = 0; i < extraSlotCount; i++) {
        if (extraFiles[i]) {
          extraImages.push(await uploadAdImage(extraFiles[i]!));
          nextExtraLinks.push((extraLinks[i] || "").trim());
        } else if (extraUrls[i]?.trim()) {
          extraImages.push(extraUrls[i].trim());
          nextExtraLinks.push((extraLinks[i] || "").trim());
        }
      }
      if (adDurationMode === "date" && !adEndDate) {
        setAdMsg("Please select an end date for the advertisement.");
        return;
      }
      const payload = {
        imageUrl,
        title: adTitle,
        clickUrl: adUrl,
        targetMandal: adMandal,
        adType,
        showAfterNews: adAfterNews,
        extraImages,
        extraLinks: nextExtraLinks,
        isActive: adActive,
        durationDays: adDurationMode === "days" ? adDurationDays : null,
        expireAt: adDurationMode === "date" ? adEndDate : null,
      };
      if (editingAdId) {
        await api(`/admin/ads/${editingAdId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        resetAdForm();
        setAdMsg("Advertisement updated.");
      } else {
        await api("/admin/ads", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        resetAdForm();
        setAdMsg("Advertisement published.");
      }
      await loadAll(token);
    } catch (err) {
      setAdMsg(err instanceof Error ? err.message : "Failed to publish ad.");
    }
  }

  async function addLocation() {
    setLocMsg("");
    const district = distSelect === "__NEW__" ? newDist.trim() : distSelect;
    const mandal = mandalInput.trim();
    if (!district || !mandal) {
      setLocMsg("District and mandal are required.");
      return;
    }
    try {
      await api("/admin/locations", {
        method: "POST",
        body: JSON.stringify({ district, mandal }),
      });
      setNewDist("");
      setMandalInput("");
      setLocMsg(`Added ${mandal} (${district}).`);
      await loadAll(token);
    } catch (err) {
      setLocMsg(err instanceof Error ? err.message : "Error adding location");
    }
  }

  const inputClass =
    "w-full px-3 py-2 rounded-lg bg-[#1F1F1F] border border-[#313131] text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-neutral-400 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]";

  if (!ready) {
    return (
      <div className="min-h-screen bg-[#000000] text-neutral-300 flex items-center justify-center text-sm font-medium">
        Loading newsroom console...
      </div>
    );
  }

  if (!token) {
    return (
      <div className="min-h-screen bg-[#000000] text-neutral-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-[#181818] border border-[#272727] p-8 flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <img
              src="/images/app_logo.jpg"
              alt="Navanidhi News"
              className="w-10 h-10 rounded-full object-cover border border-[#313131]"
            />
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-white">
                నవనిధి లోకల్ న్యూస్
              </h1>
              <p className="text-xs text-neutral-400">Editorial Admin Console</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-300 block mb-2">
                Admin Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter admin email"
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-neutral-300 block mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className={inputClass}
                required
              />
            </div>
            <button
              type="submit"
              className="w-full px-3 py-2.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white font-semibold text-sm transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
            >
              Sign in to Admin Console
            </button>
            {loginMsg && (
              <p className="text-xs text-red-400 bg-[#1F1F1F] border border-red-900/60 rounded-lg px-3 py-2">
                {loginMsg}
              </p>
            )}
          </form>
        </div>
      </div>
    );
  }

  const navItems: { id: Tab; label: string; icon: "grid" | "users" | "megaphone" | "mapPin" | "newspaper" | "shield"; badge?: number }[] = [
    { id: "dashboard", label: "Overview", icon: "grid" },
    { id: "reporters", label: "Reporters & KYC", icon: "users", badge: pendingCount },
    { id: "ads", label: "Advertisements", icon: "megaphone" },
    { id: "technicians", label: "Technicians", icon: "users" },
    { id: "services", label: "Local Services", icon: "mapPin" },
    { id: "jobs", label: "Local Jobs", icon: "newspaper" },
    { id: "rentals", label: "Rentals", icon: "mapPin" },
    { id: "locations", label: "Districts & Mandals", icon: "mapPin" },
    { id: "news", label: "Active News", icon: "newspaper" },
    { id: "health", label: "System Health", icon: "shield" },
  ];

  const activeTitle = navItems.find((i) => i.id === tab)?.label || "Overview";

  return (
    <div className="min-h-screen bg-[#000000] text-neutral-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 lg:min-h-screen bg-[#181818] border-b lg:border-b-0 lg:border-r border-[#272727] p-4 flex flex-col gap-4 shrink-0">
        <div className="flex items-center gap-3 px-2 py-2">
          <img
            src="/images/app_logo.jpg"
            alt="Navanidhi News"
            className="w-9 h-9 rounded-full object-cover border border-[#313131]"
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-white truncate">
              నవనిధి లోకల్ న్యూస్
            </div>
            <div className="text-xs text-neutral-400">Editorial Console</div>
          </div>
        </div>

        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer border ${
                  active
                    ? "bg-[#DC2626] text-white border-[#DC2626]"
                    : "bg-transparent text-neutral-300 border-transparent hover:bg-[#1F1F1F] hover:border-[#272727]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon name={item.icon} className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      active
                        ? "bg-white text-[#DC2626]"
                        : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block mt-auto rounded-xl bg-[#1F1F1F] border border-[#272727] p-3 text-xs text-neutral-400">
          <div className="font-medium text-neutral-200 mb-1">Gateway Mode</div>
          <div className="flex items-center justify-between">
            <span>Cashfree</span>
            <span
              className={`px-2 py-0.5 rounded-full font-semibold ${
                cashfreeEnv === "production"
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
              }`}
            >
              {cashfreeEnv === "production" ? "Live" : "Sandbox"}
            </span>
          </div>
        </div>
      </aside>

      {/* Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Floating Translucent Top Bar */}
        <header className="sticky top-0 z-20 px-4 sm:px-6 pt-4 pb-2 bg-[#000000]/80 backdrop-blur-md">
          <div className="max-w-7xl mx-auto rounded-2xl bg-[#181818]/90 border border-[#272727] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-semibold text-white tracking-tight">
                {activeTitle}
              </h1>
              <p className="text-xs text-neutral-400">
                Real time management for reporters, ads, locations, and newsroom pricing
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadAll(token)}
                disabled={refreshing}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-[#313131] text-xs font-semibold text-neutral-200 transition-colors duration-300 cursor-pointer disabled:opacity-50"
              >
                <Icon name="refresh" className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#1F1F1F] hover:bg-red-950/60 border border-[#313131] hover:border-red-800 text-xs font-semibold text-red-400 transition-colors duration-300 cursor-pointer"
              >
                <Icon name="signOut" className="w-4 h-4" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-4 max-w-7xl w-full mx-auto">
          {cashfreeEnv === "sandbox" && (
            <div className="mb-4 rounded-xl bg-amber-950/80 border border-amber-500/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-amber-200 text-xs sm:text-sm font-semibold">
                <Icon name="shield" className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Cashfree is currently in SANDBOX (Test) Mode — live payments will not work!
                </span>
              </div>
              <button
                type="button"
                onClick={() => toggleCashfreeEnv("production")}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                Switch to Production
              </button>
            </div>
          )}
          {tab === "dashboard" && stats && (
            <div className="flex flex-col gap-6">
              {/* Bento KPI Row */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
                {[
                  ["Total Reporters", stats.totalReporters, "Registered accounts"],
                  ["Active Subscriptions", stats.activeSubscriptions, "Paid & valid"],
                  ["Active News", stats.activeNews, "Within 15 day window"],
                  ["Active Ads", stats.activeAds, "Serving in feeds"],
                  [
                    "Districts & Mandals",
                    `${stats.totalDistricts} / ${stats.totalMandals}`,
                    "Coverage map",
                  ],
                ].map(([label, val, sub]) => (
                  <div
                    key={String(label)}
                    className="rounded-2xl bg-[#181818] border border-[#272727] p-4 flex flex-col justify-between gap-2"
                  >
                    <span className="text-xs font-medium text-neutral-400">{label}</span>
                    <span className="text-2xl font-semibold text-white font-mono tracking-tight">
                      {val}
                    </span>
                    <span className="text-xs text-neutral-500">{sub}</span>
                  </div>
                ))}
              </div>

              {/* Bento Middle Row: Pricing + Cashfree Gateway */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                <div className="xl:col-span-8 rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      Subscription Plan Pricing
                    </h2>
                    <p className="text-xs text-neutral-400 mt-1">
                      Set separate monthly and yearly prices in INR for Public Reporters and Poster Makers.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="text-xs font-medium text-neutral-300 block mb-2">
                        Reporter Monthly (₹)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={monthlyPrice}
                        onChange={(e) => setMonthlyPrice(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-neutral-300 block mb-2">
                        Reporter Yearly (₹)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={yearlyPrice}
                        onChange={(e) => setYearlyPrice(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-neutral-300 block mb-2">
                        Poster Monthly (₹)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={posterMonthlyPrice}
                        onChange={(e) => setPosterMonthlyPrice(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-neutral-300 block mb-2">
                        Poster Yearly (₹)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={posterYearlyPrice}
                        onChange={(e) => setPosterYearlyPrice(Number(e.target.value))}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={savePlanPrices}
                      className="px-3 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold transition-colors duration-300 cursor-pointer"
                    >
                      Save Plan Prices
                    </button>
                    {planMsg && <span className="text-xs text-emerald-400">{planMsg}</span>}
                  </div>
                </div>

                <div className="xl:col-span-4 rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-amber-400 mb-2">
                      <Icon name="shield" className="w-4 h-4" />
                      <span className="text-xs font-semibold uppercase tracking-wider">
                        Payment Gateway
                      </span>
                    </div>
                    <h2 className="text-base font-semibold text-white">
                      Cashfree Environment
                    </h2>
                    <p className="text-xs text-neutral-400 mt-1">
                      Switch between Sandbox test keys and Production live keys from environment variables.
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#1F1F1F] border border-[#272727]">
                      <button
                        type="button"
                        onClick={() => toggleCashfreeEnv("sandbox")}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors duration-300 cursor-pointer ${
                          cashfreeEnv === "sandbox"
                            ? "bg-amber-600 text-white"
                            : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        Sandbox
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCashfreeEnv("production")}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors duration-300 cursor-pointer ${
                          cashfreeEnv === "production"
                            ? "bg-emerald-600 text-white"
                            : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        Production
                      </button>
                    </div>
                    {cfMsg && <p className="text-xs text-emerald-400">{cfMsg}</p>}
                  </div>
                </div>
              </div>

              {/* Recent Reporters */}
              <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-white">Recent Reporters</h2>
                  <button
                    type="button"
                    onClick={() => setTab("reporters")}
                    className="text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                  >
                    Manage all
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {stats.recentReporters.map((r) => (
                    <div
                      key={r.uid}
                      className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {r.name}
                        </div>
                        <div className="text-xs text-neutral-400 truncate">
                          {r.mandal} • {r.district} • {r.phone}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                          r.is_subscribed
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {r.is_subscribed ? "Subscribed" : "Pending"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "reporters" && (
            <div className="flex flex-col gap-4">
              {/* Filter & Search Toolbar */}
              <div className="rounded-2xl bg-[#181818] border border-[#272727] p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {(["all", "pending", "approved", "rejected"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setReporterFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors duration-300 cursor-pointer border ${
                          reporterFilter === f
                            ? "bg-[#DC2626] text-white border-[#DC2626]"
                            : "bg-[#1F1F1F] text-neutral-300 border-[#313131] hover:bg-[#272727]"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs font-mono text-neutral-400">
                      Showing {filteredReporters.length} of {reporters.length} users
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const firstDist = districts[0] || "";
                        const firstMandal =
                          locations.find((l) => l.district === firstDist)?.mandal || "";
                        setAddDistrict(firstDist);
                        setAddMandal(firstMandal);
                        setAddReporterError("");
                        setShowAddReporter(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold transition-colors duration-300 cursor-pointer"
                    >
                      <span>+ Add Reporter / Sub</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={reporterDistrictFilter}
                    onChange={(e) => {
                      setReporterDistrictFilter(e.target.value);
                      setReporterMandalFilter("All");
                    }}
                    className={inputClass}
                  >
                    <option value="All">All Districts</option>
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>

                  <select
                    value={reporterMandalFilter}
                    onChange={(e) => setReporterMandalFilter(e.target.value)}
                    className={inputClass}
                  >
                    <option value="All">All Mandals</option>
                    {reporterMandalOptions.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Icon
                      name="search"
                      className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type="text"
                      value={reporterQuery}
                      onChange={(e) => setReporterQuery(e.target.value)}
                      placeholder="Search name, phone, email..."
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>
              </div>

              {filteredReporters.length === 0 ? (
                <div className="rounded-2xl bg-[#181818] border border-[#272727] p-8 text-center text-sm text-neutral-400">
                  No matching reporters found.
                </div>
              ) : (
                <div className="rounded-2xl bg-[#181818] border border-[#272727] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#272727] bg-[#1F1F1F] text-xs font-semibold text-neutral-400 uppercase tracking-wider">
                          <th className="py-3 px-4">Reporter</th>
                          <th className="py-3 px-4">Role</th>
                          <th className="py-3 px-4">District / Mandal</th>
                          <th className="py-3 px-4">Plan &amp; Payment</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#272727] text-sm">
                        {filteredReporters.map((r) => {
                          const isCashfree = (r.paymentProofUrl || "").startsWith("cashfree:");
                          return (
                            <tr
                              key={r.uid}
                              onClick={() => setSelectedReporterUid(r.uid)}
                              className="hover:bg-[#1F1F1F]/70 transition-colors duration-200 cursor-pointer"
                            >
                              <td className="py-3 px-4">
                                <div className="font-semibold text-white">{r.name}</div>
                                <div className="text-xs text-neutral-400">
                                  {r.phone} • {r.email}
                                </div>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#1F1F1F] border border-[#313131] text-sky-300">
                                  {r.accountType === "poster_maker"
                                    ? `Poster Maker`
                                    : "Public Reporter"}
                                </span>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="text-neutral-200">{r.mandal}</div>
                                <div className="text-xs text-neutral-500">{r.district}</div>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="text-xs font-mono uppercase text-neutral-200">
                                  {r.paymentPlan || "monthly"} •{" "}
                                  <span className={r.isSubscribed ? "text-emerald-400" : "text-red-400"}>
                                    {r.isSubscribed ? "ACTIVE" : "INACTIVE"}
                                  </span>
                                </div>
                                <div className="text-xs text-neutral-400">
                                  {isCashfree
                                    ? "Cashfree Paid"
                                    : r.paymentProofUrl === "admin_manual"
                                    ? "Admin Manual"
                                    : "Proof Uploaded"}
                                  {r.subscriptionExpiry
                                    ? ` • Exp ${new Date(r.subscriptionExpiry).toLocaleDateString()}`
                                    : ""}
                                </div>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase border ${
                                    r.approvalStatus === "approved"
                                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                      : r.approvalStatus === "rejected"
                                      ? "bg-red-500/15 text-red-300 border-red-500/30"
                                      : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                                  }`}
                                >
                                  {r.approvalStatus || "pending"}
                                </span>
                              </td>
                              <td
                                className="py-3 px-4 text-right whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedReporterUid(r.uid)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-[#313131] text-xs font-semibold text-neutral-200 cursor-pointer"
                                  >
                                    <Icon name="eye" className="w-3.5 h-3.5" />
                                    <span>View KYC</span>
                                  </button>
                                  {r.approvalStatus === "approved" && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSubFeedback("");
                                        setSelectedReporterUid(r.uid);
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#323232] border border-emerald-700/50 text-xs font-semibold text-emerald-300 cursor-pointer"
                                    >
                                      <span>Extend Sub</span>
                                    </button>
                                  )}
                                  {r.approvalStatus === "pending" && (
                                    <button
                                      type="button"
                                      disabled={approvingUid === r.uid}
                                      onClick={() => setApproval(r.uid, "approved")}
                                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                                    >
                                      <Icon name="check" className="w-3.5 h-3.5" />
                                      <span>Approve</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Detail Modal (Loads KYC images only when clicked) */}
              {selectedReporter && (() => {
                const r = selectedReporter;
                const isCashfree = (r.paymentProofUrl || "").startsWith("cashfree:");
                const cfOrderId = isCashfree
                  ? r.paymentProofUrl.replace("cashfree:", "")
                  : "";
                const kycImages = [
                  ["Live Photo", r.photoUrl],
                  ["Aadhaar Front", r.aadharFrontUrl],
                  ["Aadhaar Back", r.aadharBackUrl],
                  ...(!isCashfree &&
                  r.paymentProofUrl &&
                  r.paymentProofUrl.startsWith("http")
                    ? [["Payment Proof", r.paymentProofUrl]]
                    : []),
                ].filter(([, url]) => Boolean(url));

                return (
                  <div
                    className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => setSelectedReporterUid(null)}
                  >
                    <div
                      className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#181818] border border-[#313131] p-6 flex flex-col gap-5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex justify-between items-start gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-semibold text-white">
                              {r.name}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[#1F1F1F] border border-[#313131] text-sky-300">
                              {r.accountType === "poster_maker"
                                ? `Poster Maker (${r.customBrandName || "Custom"})`
                                : "Public Reporter"}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase border ${
                                r.approvalStatus === "approved"
                                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                  : r.approvalStatus === "rejected"
                                  ? "bg-red-500/15 text-red-300 border-red-500/30"
                                  : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                              }`}
                            >
                              {r.approvalStatus || "pending"}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-400 mt-1">
                            {r.email} • {r.phone} • {r.mandal}, {r.district}
                          </p>
                          <p className="text-xs text-neutral-500 mt-1">
                            Consent ({r.termsVersion || "v1.0"}):{" "}
                            {r.termsAcceptedAt
                              ? new Date(r.termsAcceptedAt).toLocaleString()
                              : r.createdAt
                              ? new Date(r.createdAt).toLocaleString()
                              : "Recorded"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedReporterUid(null)}
                          className="p-2 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-[#313131] text-neutral-300 cursor-pointer"
                          aria-label="Close details"
                        >
                          <Icon name="x" className="w-4 h-4" />
                        </button>
                      </div>

                      {isCashfree && (
                        <div className="rounded-xl bg-[#1F1F1F] border border-emerald-900/50 px-3 py-2.5 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
                            <Icon name="receipt" className="w-4 h-4" />
                            <span>Cashfree Payment Verified ({(r.paymentPlan || "monthly").toUpperCase()})</span>
                          </span>
                          <span className="text-xs font-mono text-neutral-400 truncate">
                            {cfOrderId}
                          </span>
                        </div>
                      )}

                      <div className="rounded-xl bg-[#1F1F1F] border border-[#2A2A2A] p-3.5 flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-neutral-200">
                              Manual Subscription
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                                r.isSubscribed
                                  ? "bg-emerald-950/60 text-emerald-300 border-emerald-800/60"
                                  : "bg-red-950/60 text-red-300 border-red-800/60"
                              }`}
                            >
                              {r.isSubscribed ? "ACTIVE" : "INACTIVE"}
                            </span>
                          </div>
                          <span className="text-xs font-mono text-neutral-400">
                            Expiry:{" "}
                            {r.subscriptionExpiry
                              ? new Date(r.subscriptionExpiry).toLocaleDateString()
                              : "Not set"}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={subBusyUid === r.uid}
                            onClick={() =>
                              updateReporterSubscription(r.uid, {
                                action: "extend",
                                plan: "monthly",
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#323232] border border-[#3A3A3A] text-neutral-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            +30 Days (Monthly)
                          </button>
                          <button
                            type="button"
                            disabled={subBusyUid === r.uid}
                            onClick={() =>
                              updateReporterSubscription(r.uid, {
                                action: "extend",
                                plan: "yearly",
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#323232] border border-[#3A3A3A] text-neutral-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            +1 Year (Yearly)
                          </button>
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="number"
                              min={1}
                              max={3650}
                              value={customSubDays}
                              onChange={(e) => setCustomSubDays(e.target.value)}
                              className="w-20 rounded-lg bg-[#141414] border border-[#313131] px-2.5 py-1 text-xs text-white focus:outline-none focus:border-[#DC2626]"
                              placeholder="Days"
                            />
                            <button
                              type="button"
                              disabled={subBusyUid === r.uid}
                              onClick={() =>
                                updateReporterSubscription(r.uid, {
                                  action: "extend",
                                  plan: "custom",
                                  days: Math.max(1, Number(customSubDays) || 30),
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              Add Days
                            </button>
                          </div>
                          {r.isSubscribed && (
                            <button
                              type="button"
                              disabled={subBusyUid === r.uid}
                              onClick={() =>
                                updateReporterSubscription(r.uid, {
                                  action: "deactivate",
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-red-950/70 hover:bg-red-900/70 border border-red-800/60 text-red-200 text-xs font-semibold cursor-pointer disabled:opacity-50"
                            >
                              Deactivate
                            </button>
                          )}
                        </div>
                        {subFeedback && (
                          <p
                            className={`text-xs ${
                              subFeedbackIsError ? "text-red-300" : "text-emerald-300"
                            }`}
                          >
                            {subFeedback}
                          </p>
                        )}
                      </div>

                      {kycImages.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          {kycImages.map(([label, url]) => (
                            <a
                              key={label}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-2.5 flex flex-col gap-2 hover:border-neutral-500 transition-colors duration-300"
                            >
                              <span className="text-xs font-medium text-neutral-300">
                                {label}
                              </span>
                              <img
                                src={url}
                                alt={label}
                                className="w-full h-36 object-cover object-top rounded-lg border border-[#313131]"
                              />
                            </a>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-4 text-xs text-neutral-400">
                          No KYC images attached for this account.
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-2 border-t border-[#272727]">
                        {r.approvalStatus !== "approved" && (
                          <button
                            type="button"
                            disabled={approvingUid === r.uid}
                            onClick={() => setApproval(r.uid, "approved")}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold transition-colors duration-300 cursor-pointer"
                          >
                            <Icon name="check" className="w-3.5 h-3.5" />
                            <span>
                              {r.approvalStatus === "rejected" ? "Re-Approve" : "Approve"}
                            </span>
                          </button>
                        )}
                        {r.approvalStatus !== "rejected" && (
                          <button
                            type="button"
                            disabled={approvingUid === r.uid}
                            onClick={() => setApproval(r.uid, "rejected")}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-white text-xs font-semibold transition-colors duration-300 cursor-pointer"
                          >
                            <Icon name="x" className="w-3.5 h-3.5" />
                            <span>
                              {r.approvalStatus === "approved" ? "Revoke Access" : "Reject"}
                            </span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => printReporterDossier(r)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-[#313131] text-neutral-200 text-xs font-semibold transition-colors duration-300 cursor-pointer"
                        >
                          <Icon name="fileText" className="w-3.5 h-3.5" />
                          <span>KYC &amp; Terms PDF</span>
                        </button>
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-sky-700/50 text-sky-300 text-xs font-semibold transition-colors duration-300 cursor-pointer">
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            disabled={photoBusyUid === r.uid}
                            className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (file) openPhotoCropper(r.uid, file);
                              }}
                          />
                          <span>
                            {photoBusyUid === r.uid
                              ? "Uploading Photo..."
                              : "Change Profile Photo"}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => openEditProfile(r)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-amber-600/50 text-amber-300 text-xs font-semibold transition-colors duration-300 cursor-pointer"
                        >
                          <span>Edit Profile</span>
                        </button>
                        {r.accountType !== "poster_maker" && (
                          <button
                            type="button"
                            onClick={() => setIdCardReporter(r)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B3EA8] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors duration-300 cursor-pointer"
                          >
                            <span>Press ID Card</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {idCardReporter && (() => {
                const rr = idCardReporter;
                const year = rr.createdAt
                  ? new Date(rr.createdAt).getFullYear()
                  : new Date().getFullYear();
                const shortCode = rr.uid.replace(/-/g, "").slice(-5).toUpperCase();
                const idNo = `NVN-${year}-${shortCode}`;
                const verifyUrl = `https://news.navanidhi.org/verify/${rr.uid}`;
                const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(verifyUrl)}`;
                return (
                  <div
                    className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => setIdCardReporter(null)}
                  >
                    <div
                      className="w-full max-w-sm rounded-2xl bg-[#181818] border border-[#272727] p-5 flex flex-col gap-4 shadow-2xl max-h-[95vh] overflow-y-auto"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-semibold text-white">
                            Press ID Card — {rr.name}
                          </h4>
                          <p className="text-[11px] text-neutral-400">
                            Scan QR to verify live status (Active / Suspended)
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIdCardReporter(null)}
                          className="p-1.5 rounded-lg bg-[#1F1F1F] text-neutral-300 cursor-pointer"
                        >
                          <Icon name="x" className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="relative w-full aspect-[886/1506] rounded-xl overflow-hidden shadow-xl bg-white mx-auto">
                        <img
                          src="/images/id_card_template.jpg"
                          alt="ID Card Template"
                          className="w-full h-full object-fill"
                        />
                        {/* Photo */}
                        <div
                          className="absolute rounded-md overflow-hidden bg-white flex items-center justify-center"
                          style={{
                            left: "32.62%",
                            top: "39.71%",
                            width: "34.76%",
                            height: "20.45%",
                          }}
                        >
                          {rr.photoUrl ? (
                            <img
                              src={rr.photoUrl}
                              alt={rr.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-3xl font-bold text-slate-400">
                              {rr.name.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                        </div>
                        {/* Name */}
                        <div
                          className="absolute left-[6%] right-[6%] flex items-center justify-center text-center font-black text-[#0F2557] uppercase leading-none"
                          style={{
                            top: "61.2%",
                            height: "5.5%",
                            fontSize: "clamp(14px, 4.2vw, 20px)",
                          }}
                        >
                          {rr.name}
                        </div>
                        {/* QR Code */}
                        <div
                          className="absolute bg-white rounded-md border border-[#0F2557] p-1 overflow-hidden"
                          style={{
                            left: "2.93%",
                            top: "74.24%",
                            width: "25.73%",
                            height: "15.14%",
                          }}
                        >
                          <img
                            src={qrImgUrl}
                            alt="Verification QR"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        {/* Values */}
                        <div
                          className="absolute right-[3%] flex items-center font-extrabold text-[#0F2557] text-[12px] sm:text-[13.5px] truncate"
                          style={{ left: "57.1%", top: "75.5%", height: "2.4%" }}
                        >
                          {idNo}
                        </div>
                        <div
                          className="absolute right-[3%] flex items-center font-bold text-[#0F2557] text-[12.5px] sm:text-[14px] truncate"
                          style={{ left: "57.1%", top: "78.7%", height: "2.4%" }}
                        >
                          {rr.mandal}
                        </div>
                        <div
                          className="absolute right-[3%] flex items-center font-bold text-[#0F2557] text-[12.5px] sm:text-[14px] truncate"
                          style={{ left: "57.1%", top: "81.9%", height: "2.4%" }}
                        >
                          {rr.district}
                        </div>
                        <div
                          className="absolute right-[3%] flex items-center font-extrabold text-[#0F2557] text-[12px] sm:text-[13.5px] truncate"
                          style={{ left: "57.1%", top: "85.1%", height: "2.4%" }}
                        >
                          {rr.phone}
                        </div>
                        {/* Authorized Signature */}
                        <img
                          src="/images/authorized_signature.png"
                          alt="Authorized Signature"
                          className="absolute object-contain object-bottom pointer-events-none"
                          style={{
                            right: "7.5%",
                            top: "86.8%",
                            width: "21%",
                            height: "4.9%",
                          }}
                        />
                      </div>

                      <div className="flex gap-2 justify-end pt-1">
                        <a
                          href={verifyUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-2 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-[#313131] text-xs font-semibold text-emerald-400"
                        >
                          Test QR Link →
                        </a>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="px-3.5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white cursor-pointer"
                        >
                          Print
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {editProfileState && (
                <div
                  className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                  onClick={() => setEditProfileState(null)}
                >
                  <form
                    onSubmit={saveEditProfile}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-md rounded-2xl bg-[#181818] border border-[#272727] p-5 flex flex-col gap-3.5 shadow-2xl max-h-[90vh] overflow-y-auto"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-white">
                        Edit Reporter Profile
                      </h4>
                      <button
                        type="button"
                        onClick={() => setEditProfileState(null)}
                        className="p-1.5 rounded-lg bg-[#1F1F1F] text-neutral-300 cursor-pointer"
                      >
                        <Icon name="x" className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label className="text-xs text-neutral-400 block mb-1">
                          Full Name
                        </label>
                        <input
                          required
                          value={editProfileState.name}
                          onChange={(e) =>
                            setEditProfileState((prev) =>
                              prev ? { ...prev, name: e.target.value } : prev
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-neutral-400 block mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          required
                          value={editProfileState.email}
                          onChange={(e) =>
                            setEditProfileState((prev) =>
                              prev ? { ...prev, email: e.target.value } : prev
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-neutral-400 block mb-1">
                          Mobile (10 digits)
                        </label>
                        <input
                          required
                          value={editProfileState.phone}
                          onChange={(e) =>
                            setEditProfileState((prev) =>
                              prev ? { ...prev, phone: e.target.value } : prev
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-neutral-400 block mb-1">
                          Designation
                        </label>
                        <input
                          value={editProfileState.designation}
                          onChange={(e) =>
                            setEditProfileState((prev) =>
                              prev
                                ? { ...prev, designation: e.target.value }
                                : prev
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="text-xs text-neutral-400 block mb-1">
                          Account Type
                        </label>
                        <select
                          value={editProfileState.accountType}
                          onChange={(e) =>
                            setEditProfileState((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    accountType:
                                      e.target.value === "poster_maker"
                                        ? "poster_maker"
                                        : "public_reporter",
                                  }
                                : prev
                            )
                          }
                          className={inputClass}
                        >
                          <option value="public_reporter">Public Reporter</option>
                          <option value="poster_maker">Poster Maker</option>
                        </select>
                      </div>
                      {editProfileState.accountType === "poster_maker" && (
                        <div className="sm:col-span-2">
                          <label className="text-xs text-neutral-400 block mb-1">
                            Custom Brand Name
                          </label>
                          <input
                            value={editProfileState.customBrandName}
                            onChange={(e) =>
                              setEditProfileState((prev) =>
                                prev
                                  ? { ...prev, customBrandName: e.target.value }
                                  : prev
                              )
                            }
                            className={inputClass}
                          />
                        </div>
                      )}
                      <div>
                        <label className="text-xs text-neutral-400 block mb-1">
                          District
                        </label>
                        <select
                          value={editProfileState.district}
                          onChange={(e) => {
                            const d = e.target.value;
                            const firstMandal =
                              locations.find((l) => l.district === d)?.mandal ||
                              "";
                            setEditProfileState((prev) =>
                              prev
                                ? { ...prev, district: d, mandal: firstMandal }
                                : prev
                            );
                          }}
                          className={inputClass}
                        >
                          {Array.from(new Set(locations.map((l) => l.district))).map(
                            (d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-neutral-400 block mb-1">
                          Mandal
                        </label>
                        <select
                          value={editProfileState.mandal}
                          onChange={(e) =>
                            setEditProfileState((prev) =>
                              prev ? { ...prev, mandal: e.target.value } : prev
                            )
                          }
                          className={inputClass}
                        >
                          {locations
                            .filter((l) => l.district === editProfileState.district)
                            .map((l) => (
                              <option key={l.id} value={l.mandal}>
                                {l.mandal}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>

                    {editProfileState.error && (
                      <p className="text-xs text-red-400">
                        {editProfileState.error}
                      </p>
                    )}

                    <div className="flex justify-end gap-2 pt-2 border-t border-[#272727]">
                      <button
                        type="button"
                        onClick={() => setEditProfileState(null)}
                        className="px-3.5 py-2 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-[#313131] text-xs font-semibold text-neutral-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={editProfileState.busy}
                        className="px-3.5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                      >
                        {editProfileState.busy ? "Saving..." : "Save Changes"}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {cropState && (
                <div
                  className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                  onClick={() => {
                    URL.revokeObjectURL(cropState.objectUrl);
                    setCropState(null);
                  }}
                >
                  <div
                    className="w-full max-w-sm rounded-2xl bg-[#181818] border border-[#272727] p-5 flex flex-col gap-4 shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-semibold text-white">
                          Adjust Profile Photo
                        </h4>
                        <p className="text-xs text-neutral-400">
                          Drag image to center head, then zoom if needed
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(cropState.objectUrl);
                          setCropState(null);
                        }}
                        className="p-1.5 rounded-lg bg-[#1F1F1F] text-neutral-300 cursor-pointer"
                      >
                        <Icon name="x" className="w-4 h-4" />
                      </button>
                    </div>

                    <div
                      className="relative mx-auto w-[240px] h-[240px] rounded-full overflow-hidden border-2 border-amber-500/80 bg-[#111] cursor-grab active:cursor-grabbing select-none touch-none"
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setCropState((prev) =>
                          prev
                            ? {
                                ...prev,
                                dragging: true,
                                lastX: e.clientX,
                                lastY: e.clientY,
                              }
                            : prev
                        );
                      }}
                      onPointerMove={(e) => {
                        if (!cropState.dragging) return;
                        const dx = e.clientX - cropState.lastX;
                        const dy = e.clientY - cropState.lastY;
                        setCropState((prev) => {
                          if (!prev) return prev;
                          const clamped = clampCropOffsets(
                            prev.offsetX + dx,
                            prev.offsetY + dy,
                            prev.natW,
                            prev.natH,
                            prev.zoom
                          );
                          return {
                            ...prev,
                            offsetX: clamped.offsetX,
                            offsetY: clamped.offsetY,
                            lastX: e.clientX,
                            lastY: e.clientY,
                          };
                        });
                      }}
                      onPointerUp={() =>
                        setCropState((prev) =>
                          prev ? { ...prev, dragging: false } : prev
                        )
                      }
                    >
                      {(() => {
                        const baseScale = Math.max(
                          240 / cropState.natW,
                          240 / cropState.natH
                        );
                        const baseW = cropState.natW * baseScale;
                        const baseH = cropState.natH * baseScale;
                        return (
                          <img
                            src={cropState.objectUrl}
                            alt="Crop preview"
                            draggable={false}
                            onLoad={(e) => {
                              const img = e.currentTarget;
                              const natW = img.naturalWidth || 240;
                              const natH = img.naturalHeight || 240;
                              setCropState((prev) =>
                                prev ? { ...prev, natW, natH } : prev
                              );
                            }}
                            className="absolute max-w-none max-h-none pointer-events-none"
                            style={{
                              width: `${baseW}px`,
                              height: `${baseH}px`,
                              left: "50%",
                              top: "50%",
                              transform: `translate(calc(-50% + ${cropState.offsetX}px), calc(-50% + ${cropState.offsetY}px)) scale(${cropState.zoom})`,
                              transformOrigin: "center center",
                            }}
                          />
                        );
                      })()}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs text-neutral-400">Zoom</span>
                      <input
                        type="range"
                        min={1}
                        max={2.5}
                        step={0.05}
                        value={cropState.zoom}
                        onChange={(e) => {
                          const z = Number(e.target.value);
                          setCropState((prev) => {
                            if (!prev) return prev;
                            const clamped = clampCropOffsets(
                              prev.offsetX,
                              prev.offsetY,
                              prev.natW,
                              prev.natH,
                              z
                            );
                            return {
                              ...prev,
                              zoom: z,
                              offsetX: clamped.offsetX,
                              offsetY: clamped.offsetY,
                            };
                          });
                        }}
                        className="flex-1 accent-[#DC2626]"
                      />
                      <span className="text-xs font-mono text-neutral-300 w-10 text-right">
                        {cropState.zoom.toFixed(1)}x
                      </span>
                    </div>

                    <div className="flex justify-end gap-2 pt-2 border-t border-[#272727]">
                      <button
                        type="button"
                        onClick={() => {
                          URL.revokeObjectURL(cropState.objectUrl);
                          setCropState(null);
                        }}
                        className="px-3.5 py-2 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-[#313131] text-xs font-semibold text-neutral-200 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={photoBusyUid === cropState.uid}
                        onClick={saveCroppedProfilePhoto}
                        className="px-3.5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                      >
                        {photoBusyUid === cropState.uid
                          ? "Uploading..."
                          : "Save & Upload"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {showAddReporter && (
                <div
                  className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
                  onClick={() => setShowAddReporter(false)}
                >
                  <form
                    onSubmit={createManualReporter}
                    className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-4 shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between border-b border-[#272727] pb-3">
                      <div>
                        <h3 className="text-base font-semibold text-white">
                          Add Reporter / Manual Subscription
                        </h3>
                        <p className="text-xs text-neutral-400 mt-0.5">
                          Creates an approved account with active subscription without Cashfree
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAddReporter(false)}
                        className="p-2 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-[#313131] text-neutral-300 cursor-pointer"
                      >
                        <Icon name="x" className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">
                          Full Name
                        </label>
                        <input
                          required
                          value={addName}
                          onChange={(e) => setAddName(e.target.value)}
                          placeholder="Reporter Name"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">
                          Phone
                        </label>
                        <input
                          value={addPhone}
                          onChange={(e) => setAddPhone(e.target.value)}
                          placeholder="9848032145"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">
                          Email
                        </label>
                        <input
                          required
                          type="email"
                          value={addEmail}
                          onChange={(e) => setAddEmail(e.target.value)}
                          placeholder="reporter@navanidhinews.in"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">
                          Password (min 6 chars)
                        </label>
                        <input
                          required
                          minLength={6}
                          type="password"
                          value={addPassword}
                          onChange={(e) => setAddPassword(e.target.value)}
                          placeholder="••••••••"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">
                          Role
                        </label>
                        <select
                          value={addAccountType}
                          onChange={(e) =>
                            setAddAccountType(
                              e.target.value === "poster_maker"
                                ? "poster_maker"
                                : "reporter"
                            )
                          }
                          className={inputClass}
                        >
                          <option value="reporter">Public Reporter</option>
                          <option value="poster_maker">Poster Maker</option>
                        </select>
                      </div>
                      {addAccountType === "poster_maker" && (
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">
                            Custom Brand Name
                          </label>
                          <input
                            value={addBrandName}
                            onChange={(e) => setAddBrandName(e.target.value)}
                            placeholder="News Channel Name"
                            className={inputClass}
                          />
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">
                          District
                        </label>
                        <select
                          value={addDistrict}
                          onChange={(e) => {
                            const d = e.target.value;
                            setAddDistrict(d);
                            setAddMandal(
                              locations.find((l) => l.district === d)?.mandal || ""
                            );
                          }}
                          className={inputClass}
                        >
                          {districts.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">
                          Mandal
                        </label>
                        <select
                          value={addMandal}
                          onChange={(e) => setAddMandal(e.target.value)}
                          className={inputClass}
                        >
                          {locations
                            .filter((l) => l.district === addDistrict)
                            .map((l) => (
                              <option key={l.id} value={l.mandal}>
                                {l.mandal}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-neutral-300 mb-1">
                          Subscription Plan
                        </label>
                        <select
                          value={addPlan}
                          onChange={(e) =>
                            setAddPlan(
                              e.target.value as "monthly" | "yearly" | "custom"
                            )
                          }
                          className={inputClass}
                        >
                          <option value="monthly">Monthly (30 Days)</option>
                          <option value="yearly">Yearly (365 Days)</option>
                          <option value="custom">Custom Days</option>
                        </select>
                      </div>
                      {addPlan === "custom" && (
                        <div>
                          <label className="block text-xs font-medium text-neutral-300 mb-1">
                            Duration (Days)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={3650}
                            value={addDays}
                            onChange={(e) => setAddDays(e.target.value)}
                            className={inputClass}
                          />
                        </div>
                      )}
                    </div>

                    {addReporterError && (
                      <div className="rounded-lg bg-red-950/60 border border-red-800/60 px-3 py-2 text-xs text-red-200">
                        {addReporterError}
                      </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2 border-t border-[#272727]">
                      <button
                        type="button"
                        onClick={() => setShowAddReporter(false)}
                        className="px-4 py-2 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-[#313131] text-neutral-200 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={addReporterBusy}
                        className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                      >
                        {addReporterBusy ? "Saving..." : "Create & Activate"}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {tab === "ads" && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-5 rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-4 h-fit">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-white">
                    {editingAdId ? "Edit Advertisement" : "Create Advertisement"}
                  </h2>
                  {editingAdId && (
                    <button
                      type="button"
                      onClick={() => {
                        resetAdForm();
                        setAdMsg("");
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-neutral-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
                <div>
                  <label className="text-xs font-medium text-neutral-300 block mb-2">
                    Banner Image Upload
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setAdFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-neutral-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#313131] file:bg-[#1F1F1F] file:text-xs file:font-semibold file:text-white cursor-pointer"
                  />
                </div>
                <input
                  type="url"
                  value={adImageUrl}
                  onChange={(e) => setAdImageUrl(e.target.value)}
                  placeholder="Or paste R2 / HTTPS banner image URL"
                  className={inputClass}
                />
                <input
                  type="text"
                  value={adTitle}
                  onChange={(e) => setAdTitle(e.target.value)}
                  placeholder="Business name or ad title"
                  className={inputClass}
                />
                <input
                  type="url"
                  value={adUrl}
                  onChange={(e) => setAdUrl(e.target.value)}
                  placeholder="Click action URL (https://wa.me/...)"
                  className={inputClass}
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={adMandal}
                    onChange={(e) => setAdMandal(e.target.value)}
                    className={inputClass}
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
                    onChange={(e) => {
                      const next = e.target.value;
                      setAdType(next);
                      if (
                        next === "birthday" ||
                        next === "anniversary" ||
                        next === "condolence"
                      ) {
                        setAdDurationMode("days");
                        setAdDurationDays(1);
                        setAdEndDate("");
                      }
                    }}
                    className={inputClass}
                  >
                    <option value="fullpage">Full Page Ad (ప్రకటన)</option>
                    <option value="birthday">Birthday Wish (పుట్టినరోజు శుభాకాంక్షలు)</option>
                    <option value="anniversary">Anniversary Wish (పెళ్లి రోజు శుభాకాంక్షలు)</option>
                    <option value="condolence">Vardhanthi / Condolence (వర్ధంతి / సంతాపం)</option>
                    <option value="special">Special / Clean Image (లేబుల్ లేదు)</option>
                    <option value="popup_daily">Popup Banner (రోజుకి ఒకసారి)</option>
                    <option value="popup_always">Popup Banner (ప్రతిసారీ)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-neutral-300 block mb-2">
                    Insert After News Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={adAfterNews}
                    onChange={(e) => setAdAfterNews(Math.max(0, Number(e.target.value)))}
                    className={inputClass}
                  />
                  <p className="text-[11px] text-neutral-400 mt-1">
                    0 = First page (before news) • 1 = After 1st news
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#1F1F1F] border border-[#313131] flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-amber-400">
                      Side-Scroll Images ({1 + extraSlotCount} / 10)
                    </div>
                    {extraSlotCount < 9 && (
                      <button
                        type="button"
                        onClick={() => setExtraSlotCount((c) => Math.min(9, c + 1))}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[11px] font-semibold text-amber-300"
                      >
                        + Add Image
                      </button>
                    )}
                  </div>
                  {extraSlotCount === 0 && (
                    <div className="text-[11px] text-neutral-400">
                      Single vertical image now. Tap &ldquo;+ Add Image&rdquo; to add up to 10 side-scrolling images.
                    </div>
                  )}
                  {Array.from({ length: extraSlotCount }).map((_, i) => (
                    <div key={i} className="grid grid-cols-1 gap-2 pt-2 border-t border-[#313131]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {(extraUrls[i] || extraFiles[i]) && (
                            <img
                              src={
                                extraFiles[i]
                                  ? URL.createObjectURL(extraFiles[i]!)
                                  : extraUrls[i]
                              }
                              alt={`Image #${i + 2}`}
                              className="w-10 h-10 rounded-md object-cover border border-[#3b3b3b] shrink-0"
                            />
                          )}
                          <span className="text-[11px] font-medium text-neutral-300">
                            Image #{i + 2}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const nf = [...extraFiles];
                            const nu = [...extraUrls];
                            const nl = [...extraLinks];
                            nf.splice(i, 1);
                            nu.splice(i, 1);
                            nl.splice(i, 1);
                            nf.push(null);
                            nu.push("");
                            nl.push("");
                            setExtraFiles(nf);
                            setExtraUrls(nu);
                            setExtraLinks(nl);
                            setExtraSlotCount((c) => Math.max(0, c - 1));
                          }}
                          className="px-2 py-1 rounded bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-[10px] font-semibold text-red-400 cursor-pointer shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const next = [...extraFiles];
                          next[i] = e.target.files?.[0] || null;
                          setExtraFiles(next);
                        }}
                        className="w-full text-xs text-neutral-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[#3b3b3b] file:bg-[#2a2a2a] file:text-xs file:font-semibold file:text-white hover:file:bg-[#333333] cursor-pointer"
                      />
                      <input
                        type="url"
                        value={extraUrls[i] || ""}
                        onChange={(e) => {
                          const next = [...extraUrls];
                          next[i] = e.target.value;
                          setExtraUrls(next);
                        }}
                        placeholder={`Image ${i + 2} URL`}
                        className={inputClass}
                      />
                      <input
                        type="url"
                        value={extraLinks[i] || ""}
                        onChange={(e) => {
                          const next = [...extraLinks];
                          next[i] = e.target.value;
                          setExtraLinks(next);
                        }}
                        placeholder={`Image ${i + 2} Click Link (optional — e.g. https://news.navanidhi.org/jobs)`}
                        className={inputClass}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-semibold text-neutral-300">
                    Ad Validity / Auto-Close
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "No Expiry", mode: "none" as const, days: 0 },
                      { label: "1 Day", mode: "days" as const, days: 1 },
                      { label: "7 Days", mode: "days" as const, days: 7 },
                      { label: "15 Days", mode: "days" as const, days: 15 },
                      { label: "30 Days", mode: "days" as const, days: 30 },
                      { label: "Custom Days", mode: "days" as const, days: -1 },
                      { label: "End Date", mode: "date" as const, days: 0 },
                    ].map((opt) => {
                      const active =
                        opt.mode === adDurationMode &&
                        (opt.mode !== "days" ||
                          opt.days === adDurationDays ||
                          (opt.days === -1 && ![7, 15, 30].includes(adDurationDays)));
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => {
                            setAdDurationMode(opt.mode);
                            if (opt.mode === "days" && opt.days > 0) {
                              setAdDurationDays(opt.days);
                            }
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                            active
                              ? "bg-[#DC2626] border-[#DC2626] text-white"
                              : "bg-[#1F1F1F] border-[#313131] text-neutral-300 hover:bg-[#272727]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  {adDurationMode === "days" && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={3650}
                        value={adDurationDays}
                        onChange={(e) =>
                          setAdDurationDays(Math.max(1, Number(e.target.value) || 1))
                        }
                        className={`${inputClass} w-28`}
                      />
                      <span className="text-xs text-neutral-400">
                        days (auto-closes after {adDurationDays}d)
                      </span>
                    </div>
                  )}
                  {adDurationMode === "date" && (
                    <input
                      type="date"
                      value={adEndDate}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setAdEndDate(e.target.value)}
                      className={inputClass}
                    />
                  )}
                </div>
                <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adActive}
                    onChange={(e) => setAdActive(e.target.checked)}
                    className="rounded border-[#313131] bg-[#1F1F1F]"
                  />
                  <span>Activate immediately</span>
                </label>
                <button
                  type="button"
                  onClick={publishAd}
                  className="px-3 py-2.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold transition-colors duration-300 cursor-pointer"
                >
                  {editingAdId ? "Save Changes" : "Publish Advertisement"}
                </button>
                {adMsg && <p className="text-xs text-emerald-400">{adMsg}</p>}
              </div>

              <div className="xl:col-span-7 rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-4">
                <h2 className="text-base font-semibold text-white">
                  Active &amp; Paused Advertisements ({ads.length})
                </h2>
                {ads.length === 0 ? (
                  <p className="text-sm text-neutral-400">No advertisements created yet.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {ads.map((a) => (
                      <div
                        key={a.adId}
                        className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-3 flex flex-wrap justify-between items-center gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={a.imageUrl}
                            alt={a.title}
                            className="w-20 h-14 object-cover rounded-lg border border-[#313131] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {a.title || "Untitled Advertisement"}
                            </div>
                            <div className="text-xs text-neutral-400 flex flex-wrap items-center gap-x-1.5">
                              <span>
                                {a.adType} • {a.targetMandal} • #{a.showAfterNews ?? 4}
                                {(a.extraImages?.length || 0) > 0
                                  ? ` • ${1 + a.extraImages.length} imgs`
                                  : ""}{" "}
                                •
                              </span>
                              {(() => {
                                const expMs = a.expireAt
                                  ? new Date(a.expireAt).getTime()
                                  : null;
                                const isExpired =
                                  expMs !== null &&
                                  !Number.isNaN(expMs) &&
                                  expMs <= Date.now();
                                if (isExpired) {
                                  return (
                                    <span className="text-red-400 font-semibold">
                                      Expired
                                    </span>
                                  );
                                }
                                return (
                                  <span
                                    className={
                                      a.isActive
                                        ? "text-emerald-400"
                                        : "text-neutral-500"
                                    }
                                  >
                                    {a.isActive ? "Active" : "Paused"}
                                  </span>
                                );
                              })()}
                              {a.expireAt ? (
                                (() => {
                                  const expMs = new Date(a.expireAt).getTime();
                                  if (Number.isNaN(expMs)) return null;
                                  const daysLeft = Math.max(
                                    0,
                                    Math.ceil((expMs - Date.now()) / 86400000)
                                  );
                                  const dStr = new Date(expMs).toLocaleDateString(
                                    "en-IN",
                                    {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                    }
                                  );
                                  return (
                                    <span
                                      className={
                                        expMs <= Date.now()
                                          ? "text-red-400"
                                          : daysLeft <= 2
                                            ? "text-amber-400"
                                            : "text-neutral-400"
                                      }
                                    >
                                      • {expMs <= Date.now() ? `Ended ${dStr}` : `Expires ${dStr} (${daysLeft}d left)`}
                                    </span>
                                  );
                                })()
                              ) : (
                                <span className="text-neutral-500">• No Expiry</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => startEditAd(a)}
                            title="Edit advertisement"
                            className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-xs font-semibold text-sky-300 transition-colors duration-300 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api(`/admin/ads/${a.adId}`, {
                                method: "PATCH",
                                body: JSON.stringify({ extendDays: 7 }),
                              });
                              await loadAll(token);
                            }}
                            title="Extend ad by 7 days"
                            className="px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-amber-300 transition-colors duration-300 cursor-pointer"
                          >
                            +7d
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api(`/admin/ads/${a.adId}`, {
                                method: "PATCH",
                                body: JSON.stringify({ extendDays: 30 }),
                              });
                              await loadAll(token);
                            }}
                            title="Extend ad by 30 days"
                            className="px-2.5 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-amber-300 transition-colors duration-300 cursor-pointer"
                          >
                            +30d
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api(`/admin/ads/${a.adId}`, {
                                method: "PATCH",
                                body: JSON.stringify({ isActive: !a.isActive }),
                              });
                              await loadAll(token);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#272727] hover:bg-[#313131] border border-[#313131] text-xs font-semibold text-white transition-colors duration-300 cursor-pointer"
                          >
                            {a.isActive ? "Pause" : "Enable"}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api(`/admin/ads/${a.adId}`, { method: "DELETE" });
                              await loadAll(token);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white transition-colors duration-300 cursor-pointer"
                          >
                            <Icon name="trash" className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "technicians" && (
            <AdminTechniciansTab api={api} mandals={mandals} uploadImage={uploadAdImage} />
          )}

          {tab === "services" && (
            <AdminDirectoryTab api={api} mandals={mandals} uploadImage={uploadAdImage} />
          )}

          {tab === "jobs" && (
            <AdminJobsTab api={api} mandals={mandals} />
          )}

          {tab === "rentals" && (
            <AdminRentalsTab api={api} mandals={mandals} uploadImage={uploadAdImage} />
          )}

          {tab === "locations" && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
              <div className="xl:col-span-4 rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-4 h-fit">
                <h2 className="text-base font-semibold text-white">
                  Add District or Mandal
                </h2>
                <div>
                  <label className="text-xs font-medium text-neutral-300 block mb-2">
                    Select District
                  </label>
                  <select
                    value={distSelect}
                    onChange={(e) => setDistSelect(e.target.value)}
                    className={inputClass}
                  >
                    {districts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                    <option value="__NEW__">+ Add New District</option>
                  </select>
                </div>
                {distSelect === "__NEW__" && (
                  <input
                    type="text"
                    value={newDist}
                    onChange={(e) => setNewDist(e.target.value)}
                    placeholder="కొత్త జిల్లా పేరు"
                    className={inputClass}
                  />
                )}
                <div>
                  <label className="text-xs font-medium text-neutral-300 block mb-2">
                    Mandal Name
                  </label>
                  <input
                    type="text"
                    value={mandalInput}
                    onChange={(e) => setMandalInput(e.target.value)}
                    placeholder="మండలం పేరు"
                    className={inputClass}
                  />
                </div>
                <button
                  type="button"
                  onClick={addLocation}
                  className="px-3 py-2.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold transition-colors duration-300 cursor-pointer"
                >
                  Add Mandal
                </button>
                {locMsg && <p className="text-xs text-emerald-400">{locMsg}</p>}
              </div>

              <div className="xl:col-span-8 rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      Districts &amp; Mandals Hierarchy
                    </h2>
                    <p className="text-xs text-neutral-400">
                      {groupedLocations.length} Districts • {locations.length} Mandals • 1 Public Reporter per Mandal
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Icon
                      name="search"
                      className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2"
                    />
                    <input
                      type="text"
                      value={locationQuery}
                      onChange={(e) => setLocationQuery(e.target.value)}
                      placeholder="Filter district or mandal..."
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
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
                        className="rounded-xl bg-[#1F1F1F] border border-[#272727] overflow-hidden"
                      >
                        <summary className="px-4 py-3 cursor-pointer flex flex-wrap items-center justify-between gap-2 hover:bg-[#272727]/60 transition-colors duration-300 select-none">
                          <span className="font-semibold text-sm text-white">
                            {districtName}
                          </span>
                          <span className="flex items-center gap-2 text-xs">
                            <span className="px-2 py-0.5 rounded-full bg-[#272727] text-neutral-300 font-mono">
                              {mandalItems.length} Mandals
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono">
                              {assignedCount} Assigned
                            </span>
                          </span>
                        </summary>

                        <div className="p-2 flex flex-col gap-2 border-t border-[#272727]">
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
                                className="rounded-lg bg-[#181818] border border-[#272727] px-3 py-2 flex flex-wrap justify-between items-center gap-2 text-sm"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-medium text-neutral-100">
                                    {l.mandal}
                                  </span>
                                  {assignedReporter ? (
                                    <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-xs font-medium">
                                      Reporter: {assignedReporter.name} ({assignedReporter.approvalStatus})
                                    </span>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-medium">
                                      Open
                                    </span>
                                  )}
                                  {posterMakerCount > 0 && (
                                    <span className="px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 text-xs">
                                      {posterMakerCount} Poster Maker{posterMakerCount > 1 ? "s" : ""}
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
                                  className="px-2.5 py-1 rounded-lg bg-[#272727] hover:bg-[#DC2626] text-xs font-semibold text-neutral-300 hover:text-white transition-colors duration-300 cursor-pointer"
                                >
                                  Remove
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
            </div>
          )}

          {tab === "news" && (
            <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Active News Posts (15 Day Window)
                  </h2>
                  <p className="text-[11px] text-neutral-400">
                    Expired posts & media are auto-deleted daily at 7:30 AM IST
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-neutral-400">
                    {newsList.length} posts
                  </span>
                  <a
                    href="/admin/post-news"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white transition-colors duration-300"
                  >
                    <span>+ Post Bureau News</span>
                  </a>
                </div>
              </div>
              {newsList.length === 0 ? (
                <p className="text-sm text-neutral-400">No active news posts.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {newsList.map((p) => (
                    <div
                      key={p.postId}
                      className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-3 flex justify-between items-center gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {p.imageUrl && (
                          <img
                            src={p.imageUrl}
                            alt={p.headline}
                            className="w-20 h-14 object-cover rounded-lg border border-[#313131] shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            {p.headline}
                          </div>
                          <div className="text-xs text-neutral-400 truncate mt-0.5">
                            {p.mandal} • {p.district} • {p.reporterName}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-neutral-400 mt-1">
                            <span className="inline-flex items-center gap-1">
                              <Icon name="eye" className="w-3.5 h-3.5" />
                              <span>{p.viewsCount} views</span>
                            </span>
                            {(() => {
                              const exp = formatNewsExpiry(p.expireAt);
                              if (!exp) return null;
                              return (
                                <span
                                  className={
                                    exp.urgent
                                      ? "text-amber-400 font-semibold"
                                      : "text-neutral-400"
                                  }
                                >
                                  • {exp.label}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/admin/news/${p.postId}`, { method: "DELETE" });
                          await loadAll(token);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white transition-colors duration-300 cursor-pointer shrink-0"
                      >
                        <Icon name="trash" className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "health" && (
            <div className="rounded-2xl bg-[#181818] border border-[#272727] p-6 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    System Health, Database &amp; Storage
                  </h2>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Live Neon Postgres database usage, Cloudflare R2 media storage, and server latency
                  </p>
                </div>
                <button
                  type="button"
                  disabled={healthBusy}
                  onClick={refreshSystemHealth}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F1F1F] hover:bg-[#272727] border border-[#313131] text-xs font-semibold text-neutral-200 cursor-pointer disabled:opacity-50"
                >
                  <Icon
                    name="refresh"
                    className={`w-3.5 h-3.5 ${healthBusy ? "animate-spin" : ""}`}
                  />
                  <span>{healthBusy ? "Scanning..." : "Scan Storage"}</span>
                </button>
              </div>

              {!systemHealth ? (
                <div className="py-10 text-center text-sm text-neutral-400">
                  Loading system health... Click &quot;Scan Storage&quot; if it does not appear.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Neon DB */}
                    {(() => {
                      const pct = Math.min(
                        100,
                        (systemHealth.database.usedBytes /
                          systemHealth.database.limitBytes) *
                          100
                      );
                      const freeBytes = Math.max(
                        0,
                        systemHealth.database.limitBytes -
                          systemHealth.database.usedBytes
                      );
                      return (
                        <div className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-4 flex flex-col gap-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-neutral-300">
                              Neon Database
                            </span>
                            <span className="text-[11px] font-mono text-emerald-400">
                              {systemHealth.database.latencyMs} ms •{" "}
                              {systemHealth.database.connections} conn
                            </span>
                          </div>
                          <div className="text-lg font-semibold text-white font-mono">
                            {formatBytes(systemHealth.database.usedBytes)}{" "}
                            <span className="text-xs font-normal text-neutral-400">
                              / {formatBytes(systemHealth.database.limitBytes)}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#121212] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pct > 85
                                  ? "bg-red-500"
                                  : pct > 60
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                              }`}
                              style={{ width: `${Math.max(2, pct)}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[11px] text-neutral-400 font-mono">
                            <span>{pct.toFixed(1)}% used</span>
                            <span>{formatBytes(freeBytes)} free</span>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Cloudflare R2 */}
                    {(() => {
                      const pct = Math.min(
                        100,
                        (systemHealth.storage.totalBytes /
                          systemHealth.storage.limitBytes) *
                          100
                      );
                      const freeBytes = Math.max(
                        0,
                        systemHealth.storage.limitBytes -
                          systemHealth.storage.totalBytes
                      );
                      return (
                        <div className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-4 flex flex-col gap-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-neutral-300">
                              R2 Photo Storage
                            </span>
                            <span className="text-[11px] font-mono text-sky-400">
                              {systemHealth.storage.totalObjects} files
                              {systemHealth.storage.truncated ? "+" : ""}
                            </span>
                          </div>
                          <div className="text-lg font-semibold text-white font-mono">
                            {formatBytes(systemHealth.storage.totalBytes)}{" "}
                            <span className="text-xs font-normal text-neutral-400">
                              / {formatBytes(systemHealth.storage.limitBytes)}
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-[#121212] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                pct > 85
                                  ? "bg-red-500"
                                  : pct > 60
                                    ? "bg-amber-500"
                                    : "bg-sky-500"
                              }`}
                              style={{ width: `${Math.max(2, pct)}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-[11px] text-neutral-400 font-mono">
                            <span>
                              Pub: {formatBytes(systemHealth.storage.publicBytes)} ({systemHealth.storage.publicObjects}) • KYC:{" "}
                              {formatBytes(systemHealth.storage.privateBytes)} ({systemHealth.storage.privateObjects})
                            </span>
                            <span>{formatBytes(freeBytes)} free</span>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Server / Redis / 24h Load */}
                    <div className="rounded-xl bg-[#1F1F1F] border border-[#272727] p-4 flex flex-col justify-between gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-neutral-300">
                          Server &amp; 24h Activity
                        </span>
                        <span className="text-[11px] font-mono text-emerald-400">
                          {systemHealth.redis.configured
                            ? `Redis ${systemHealth.redis.latencyMs ?? "-"} ms`
                            : "Redis off"}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-[#181818] px-2.5 py-2">
                          <div className="text-neutral-400 text-[11px]">Posts (24h)</div>
                          <div className="text-white font-mono font-semibold text-sm">
                            {systemHealth.activity.posts24h}
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#181818] px-2.5 py-2">
                          <div className="text-neutral-400 text-[11px]">Total Views</div>
                          <div className="text-white font-mono font-semibold text-sm">
                            {systemHealth.activity.totalViews}
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#181818] px-2.5 py-2">
                          <div className="text-neutral-400 text-[11px]">Pending KYC</div>
                          <div className="text-amber-400 font-mono font-semibold text-sm">
                            {systemHealth.activity.pendingApprovals}
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#181818] px-2.5 py-2">
                          <div className="text-neutral-400 text-[11px]">New Reg (24h)</div>
                          <div className="text-emerald-400 font-mono font-semibold text-sm">
                            {systemHealth.activity.paidOrders24h}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {systemHealth.database.tables.length > 0 && (
                    <div>
                      <h3 className="text-xs font-semibold text-neutral-300 mb-2">
                        Database Table Breakdown
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                        {systemHealth.database.tables.map((t) => (
                          <div
                            key={t.name}
                            className="px-3 py-2 rounded-lg bg-[#1F1F1F] border border-[#272727] text-xs font-mono"
                          >
                            <div className="text-white font-semibold truncate">{t.name}</div>
                            <div className="text-neutral-400 text-[11px]">
                              {t.rows} rows • {formatBytes(t.bytes)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
