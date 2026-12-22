import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Grievance Officer & Contact • నవనిధి లోకల్ న్యూస్",
  description: "Grievance Redressal Officer & Contact details under IT Rules 2021.",
};

export default function GrievancePage() {
  return (
    <div className="min-h-screen bg-[#faf8f4] text-[#141413] pb-16">
      <header className="sticky top-0 z-30 bg-[#c62828] text-white border-b border-[#a61d1d]">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-base">
            <img
              src="/images/app_logo.jpg"
              alt="నవనిధి"
              className="w-8 h-8 rounded-full object-cover border border-[#fef3c7]"
            />
            <span>నవనిధి లోకల్ న్యూస్</span>
          </Link>
          <Link
            href="/"
            className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#991b1b] hover:bg-[#7f1d1d]"
          >
            ← హోమ్
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-6 flex flex-col gap-5">
        <div className="rounded-xl bg-white border border-[#e7e2d8] p-5 sm:p-6 flex flex-col gap-4 shadow-sm">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#c62828]">
              IT (INTERMEDIARY GUIDELINES &amp; DIGITAL MEDIA ETHICS CODE) RULES, 2021
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-1">
              Grievance Officer &amp; Contact (ఫిర్యాదుల అధికారి)
            </h1>
            <p className="text-sm text-[#44403c] mt-1">
              వార్తలు, ఫోటోలు లేదా కంటెంట్‌పై ఏవైనా అభ్యంతరాలు, సవరణలు లేదా తొలగింపు
              అభ్యర్థనలు ఉంటే క్రింది అధికారిని సంప్రదించండి.
            </p>
          </div>

          <div className="rounded-lg bg-[#faf8f4] border border-[#e7e2d8] p-4 flex flex-col gap-2 text-sm">
            <div className="flex flex-wrap gap-1">
              <span className="font-bold text-[#57534e] w-36">Name:</span>
              <span className="font-extrabold text-[#141413]">G.T.V.S.J. Prasad</span>
            </div>
            <div className="flex flex-wrap gap-1">
              <span className="font-bold text-[#57534e] w-36">Designation:</span>
              <span>Editor &amp; Grievance Officer</span>
            </div>
            <div className="flex flex-wrap gap-1">
              <span className="font-bold text-[#57534e] w-36">Email:</span>
              <a
                href="mailto:navanidhi.care@gmail.com"
                className="font-bold text-[#c62828] hover:underline"
              >
                navanidhi.care@gmail.com
              </a>
            </div>
            <div className="flex flex-wrap gap-1">
              <span className="font-bold text-[#57534e] w-36">Mobile:</span>
              <a
                href="tel:+919010737882"
                className="font-bold text-[#141413] hover:underline"
              >
                +91 9010737882
              </a>
            </div>
            <div className="flex flex-wrap gap-1">
              <span className="font-bold text-[#57534e] w-36">Jurisdiction:</span>
              <span>Anakapalli District, Andhra Pradesh, India</span>
            </div>
          </div>

          <section className="flex flex-col gap-1.5">
            <h2 className="font-bold text-sm text-[#141413]">
              Grievance Redressal Process (ఫిర్యాదు పరిష్కార సమయం)
            </h2>
            <p className="text-sm text-[#44403c] leading-relaxed">
              Every valid grievance submitted with the specific news link or
              details will be acknowledged within <strong>24 hours</strong> and
              resolved within <strong>15 days</strong> from the date of receipt in
              accordance with applicable Indian laws.
            </p>
          </section>

          <div className="pt-3 border-t border-[#e7e2d8] flex flex-wrap gap-4 text-xs font-bold text-[#c62828]">
            <Link href="/privacy" className="hover:underline">
              Privacy Policy →
            </Link>
            <Link href="/terms" className="hover:underline">
              Terms &amp; Conditions →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
