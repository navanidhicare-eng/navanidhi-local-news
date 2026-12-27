"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "navanidhi_pwa_dismiss_until";
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export default function InstallAppPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [isIosHint, setIsIosHint] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Register lightweight service worker for PWA installability
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    // Do not show if already running as installed standalone app
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (isStandalone) return;

    // Respect recent dismiss (7 days)
    try {
      const until = Number(localStorage.getItem(DISMISS_KEY) || "0");
      if (until > Date.now()) return;
    } catch {
      // ignore storage errors
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsIosHint(false);
      setVisible(true);
    };

    const onAppInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    // iOS Safari doesn't emit beforeinstallprompt — show subtle hint on first visit
    const ua = navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios/.test(ua);
    let iosTimer: number | undefined;
    if (isIos && isSafari) {
      iosTimer = window.setTimeout(() => {
        setIsIosHint(true);
        setVisible(true);
      }, 1500);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      if (iosTimer) window.clearTimeout(iosTimer);
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + SNOOZE_MS));
    } catch {
      // ignore
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setVisible(false);
        setDeferredPrompt(null);
      } else {
        dismiss();
      }
    } catch {
      dismiss();
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="fixed left-0 right-0 bottom-3 z-[60] px-3 flex justify-center pointer-events-none">
      <div className="pointer-events-auto w-full max-w-md rounded-2xl bg-[#111827] text-white border border-white/15 shadow-2xl px-3.5 py-3 flex items-center gap-3">
        <img
          src="/icons/icon-192.png"
          alt="నవనిధి"
          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/20 shadow-md"
        />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-extrabold leading-tight truncate">
            నవనిధి న్యూస్ యాప్
          </div>
          {isIosHint ? (
            <div className="text-[11px] text-white/80 leading-snug mt-0.5">
              Safari లో <strong>Share ↑</strong> నొక్కి <strong>Add to Home Screen</strong> ఎంచుకోండి
            </div>
          ) : (
            <div className="text-[11px] text-white/80 leading-snug mt-0.5 truncate">
              హోమ్ స్క్రీన్‌పై యాడ్ చేసి సులభంగా చదవండి
            </div>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {!isIosHint && (
            <button
              type="button"
              disabled={installing}
              onClick={handleInstall}
              className="px-3.5 py-1.5 rounded-full bg-[#c62828] hover:bg-[#b91c1c] text-white text-xs font-extrabold shadow-xs disabled:opacity-60"
            >
              {installing ? "..." : "Install"}
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close install prompt"
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/80 text-xs font-bold flex items-center justify-center"
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );
}
