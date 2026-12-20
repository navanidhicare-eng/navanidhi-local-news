"use client";

import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    Cashfree?: (opts: { mode: "sandbox" | "production" }) => {
      checkout: (opts: {
        paymentSessionId: string;
        redirectTarget: "_self" | "_blank" | "_modal";
      }) => Promise<{ error?: { message?: string } }>;
    };
  }
}

function PayCheckoutInner() {
  const params = useSearchParams();
  const sessionId = params.get("session_id") || "";
  const env = params.get("env") === "production" ? "production" : "sandbox";
  const orderId = params.get("order_id") || "";

  const [sdkReady, setSdkReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const launchedRef = useRef(false);

  const launchCheckout = async () => {
    if (!sessionId || !window.Cashfree) return;
    try {
      const cf = window.Cashfree({ mode: env });
      const res = await cf.checkout({
        paymentSessionId: sessionId,
        redirectTarget: "_self",
      });
      if (res?.error?.message) {
        setError(res.error.message);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to open Cashfree Checkout");
    }
  };

  useEffect(() => {
    if (sdkReady && sessionId && !launchedRef.current) {
      launchedRef.current = true;
      void launchCheckout();
    }
  });

  if (!sessionId) {
    return (
      <div className="min-h-screen bg-[#0f1419] text-[#f8fafc] flex items-center justify-center p-6">
        <div className="max-w-sm w-full rounded-2xl bg-[#19212c] border border-[#2a3544] p-6 text-center">
          <h1 className="text-lg font-bold mb-2">Invalid Payment Link</h1>
          <p className="text-sm text-[#94a3b8]">Missing Cashfree payment session ID.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Script
        src="https://sdk.cashfree.com/js/v3/cashfree.js"
        strategy="afterInteractive"
        onLoad={() => setSdkReady(true)}
      />
      <div className="min-h-screen bg-[#0f1419] text-[#f8fafc] flex items-center justify-center p-6">
        <div className="max-w-sm w-full rounded-2xl bg-[#19212c] border border-[#2a3544] p-6 text-center space-y-4">
          <div className="inline-block px-3 py-1 rounded-full bg-[#b45309]/20 text-[#fcd34d] text-xs font-bold uppercase tracking-wider">
            {env === "production" ? "Cashfree Live Payment" : "Cashfree Sandbox Test"}
          </div>
          <h1 className="text-xl font-bold">నవనిధి లోకల్ న్యూస్ — పేమెంట్</h1>
          {orderId && (
            <p className="text-xs font-mono text-[#94a3b8]">Order: {orderId}</p>
          )}
          {error ? (
            <p className="text-sm text-red-400">{error}</p>
          ) : (
            <p className="text-sm text-[#94a3b8]">
              {sdkReady ? "Opening Cashfree Checkout..." : "Loading secure Cashfree gateway..."}
            </p>
          )}
          <button
            type="button"
            onClick={() => void launchCheckout()}
            disabled={!sdkReady}
            className="w-full py-3 rounded-xl bg-[#c62828] hover:bg-[#a61d1d] disabled:opacity-50 text-white font-bold text-sm cursor-pointer"
          >
            Pay Now with Cashfree
          </button>
        </div>
      </div>
    </>
  );
}

export default function PayPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0f1419] text-[#f8fafc] flex items-center justify-center">
          Loading Cashfree...
        </div>
      }
    >
      <PayCheckoutInner />
    </Suspense>
  );
}
