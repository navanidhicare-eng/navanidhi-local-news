import Link from "next/link";
import type { Metadata } from "next";
import { getReporterVerificationByUid } from "@/server/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reporter ID Verification • నవనిధి లోకల్ న్యూస్",
  description: "Live Press ID Card verification for Navanidhi Local News.",
};

export default async function VerifyReporterPage({
  params,
}: {
  params: Promise<{ uid: string }>;
}) {
  const { uid } = await params;
  const record = await getReporterVerificationByUid(uid);

  const validTillStr = record?.validTill
    ? new Date(record.validTill).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-[#0f172a] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#cbd5e1] shadow-lg overflow-hidden">
        <div className="bg-[#0b3ea8] px-5 py-4 flex items-center justify-center">
          <img
            src="/images/navanidhi_wordmark.png"
            alt="నవనిధి లోకల్ న్యూస్"
            className="h-12 w-auto object-contain"
          />
        </div>

        <div className="p-6 flex flex-col items-center gap-4 text-center">
          {!record ? (
            <>
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-3xl font-bold">
                ?
              </div>
              <div className="px-4 py-1.5 rounded-full bg-slate-200 text-slate-700 text-xs font-extrabold uppercase tracking-wider">
                Invalid ID Card
              </div>
              <h1 className="text-lg font-extrabold text-slate-900">
                No Active Reporter Found
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                This QR code does not match any valid Navanidhi Local News press
                credential. Please do not accept this ID card.
              </p>
            </>
          ) : record.status === "SUSPENDED" ? (
            <>
              <div className="w-16 h-16 rounded-full bg-red-100 text-red-700 flex items-center justify-center text-3xl font-bold border-2 border-red-300">
                ✕
              </div>
              <div className="px-4 py-1.5 rounded-full bg-red-600 text-white text-xs font-extrabold uppercase tracking-wider">
                Operator Suspended / Revoked
              </div>
              <h1 className="text-xl font-black text-red-700">
                {record.name}
              </h1>
              <p className="text-xs font-mono font-bold text-slate-500">
                ID NO: {record.idNo}
              </p>
              <div className="w-full rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 leading-relaxed">
                <strong>WARNING:</strong> This reporter/operator account is
                currently <strong>SUSPENDED</strong>. This Press ID Card is{" "}
                <strong>NOT VALID</strong>.
                <div className="mt-1.5 text-xs font-semibold">
                  ఈ రిపోర్టర్ అకౌంట్ ప్రస్తుతం సస్పెండ్ చేయబడింది — ఈ ఐడి కార్డు
                  చెల్లుబాటు కాదు.
                </div>
              </div>
            </>
          ) : record.status === "EXPIRED" ? (
            <>
              <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-3xl font-bold border-2 border-amber-300">
                !
              </div>
              <div className="px-4 py-1.5 rounded-full bg-amber-500 text-white text-xs font-extrabold uppercase tracking-wider">
                ID Card Expired
              </div>
              <h1 className="text-xl font-black text-slate-900">
                {record.name}
              </h1>
              <p className="text-xs font-mono font-bold text-slate-500">
                ID NO: {record.idNo}
              </p>
              <div className="w-full rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 leading-relaxed">
                This reporter&apos;s credential has{" "}
                <strong>EXPIRED</strong>
                {validTillStr ? ` on ${validTillStr}` : ""}. Please verify
                renewal status with Navanidhi Local News.
              </div>
            </>
          ) : (
            <>
              <div className="px-4 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                <span>✓</span>
                <span>Verified Active Reporter</span>
              </div>

              <div className="w-32 h-32 rounded-xl overflow-hidden border-[3px] border-[#dc2626] bg-slate-100 shadow-sm">
                {record.photoUrl ? (
                  <img
                    src={record.photoUrl}
                    alt={record.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-slate-400">
                    {record.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>

              <div>
                <h1 className="text-xl font-black text-[#0f2557]">
                  {record.name}
                </h1>
                <p className="text-xs font-bold uppercase tracking-wider text-[#dc2626] mt-0.5">
                  {record.designation}
                </p>
              </div>

              <div className="w-full rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-4 flex flex-col gap-2 text-sm text-left">
                <div className="flex justify-between gap-2">
                  <span className="font-bold text-slate-500">ID NO</span>
                  <span className="font-mono font-bold text-slate-900">
                    {record.idNo}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-bold text-slate-500">MANDAL</span>
                  <span className="font-bold text-slate-900">
                    {record.mandal}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-bold text-slate-500">DISTRICT</span>
                  <span className="font-bold text-slate-900">
                    {record.district}
                  </span>
                </div>
                {record.phone && (
                  <div className="flex justify-between gap-2">
                    <span className="font-bold text-slate-500">MOBILE</span>
                    <span className="font-mono font-bold text-slate-900">
                      {record.phone}
                    </span>
                  </div>
                )}
                {validTillStr && (
                  <div className="flex justify-between gap-2 pt-2 border-t border-slate-200">
                    <span className="font-bold text-slate-500">VALID TILL</span>
                    <span className="font-bold text-emerald-700">
                      {validTillStr}
                    </span>
                  </div>
                )}
              </div>
            </>
          )}

          <Link
            href="/"
            className="mt-2 inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#0b3ea8] text-white text-xs font-bold hover:opacity-95"
          >
            Visit news.navanidhi.org →
          </Link>
        </div>
      </div>
    </div>
  );
}
