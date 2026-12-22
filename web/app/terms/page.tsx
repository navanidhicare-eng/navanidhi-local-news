import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Conditions • నవనిధి లోకల్ న్యూస్",
  description: "Terms and Conditions for Navanidhi Local News.",
};

export default function TermsPage() {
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
              NAVANIDHI LOCAL NEWS • EDITORIAL TERMS
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-1">
              నిబంధనలు &amp; షరతులు (Terms &amp; Conditions)
            </h1>
            <p className="text-xs text-[#57534e] mt-1">
              Last Updated: December 2026
            </p>
          </div>

          <section className="flex flex-col gap-1.5">
            <h2 className="font-bold text-sm text-[#141413]">
              1. Editorial Responsibility (వార్తల బాధ్యత)
            </h2>
            <p className="text-sm text-[#44403c] leading-relaxed">
              Reporters are solely responsible for the accuracy, authenticity, and
              legality of news reports and images published under their account.
              Fake news, defamation, hate speech, copyright infringement, or
              unverified rumors are strictly prohibited and may lead to immediate
              account termination.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="font-bold text-sm text-[#141413]">
              2. Mandal Jurisdiction (మండల పరిధి)
            </h2>
            <p className="text-sm text-[#44403c] leading-relaxed">
              Public Reporters may publish news only for their registered
              district and mandal. All reporter accounts require administrator
              verification and approval prior to publishing.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="font-bold text-sm text-[#141413]">
              3. Subscriptions &amp; Refunds (సబ్‌స్క్రిప్షన్ నిబంధనలు)
            </h2>
            <p className="text-sm text-[#44403c] leading-relaxed">
              Monthly and Yearly plans grant access to Reporter or Poster Studio
              features for the selected validity period. Subscription fees are
              non-refundable once activated or approved, except in verified
              technical duplicate-charge cases.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="font-bold text-sm text-[#141413]">
              4. Content Moderation (కంటెంట్ తొలగింపు హక్కు)
            </h2>
            <p className="text-sm text-[#44403c] leading-relaxed">
              Navanidhi Local News reserves the right to edit, hide, or delete any
              published news item or advertisement at any time if it violates
              editorial guidelines or legal requirements.
            </p>
          </section>

          <div className="pt-3 border-t border-[#e7e2d8] flex flex-wrap gap-4 text-xs font-bold text-[#c62828]">
            <Link href="/privacy" className="hover:underline">
              Privacy Policy →
            </Link>
            <Link href="/grievance" className="hover:underline">
              Grievance Officer &amp; Contact →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
