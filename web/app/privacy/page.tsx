import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy • నవనిధి లోకల్ న్యూస్",
  description: "Privacy Policy and KYC Data Protection for Navanidhi Local News.",
};

export default function PrivacyPage() {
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
              NAVANIDHI LOCAL NEWS • DATA PRIVACY
            </span>
            <h1 className="text-xl sm:text-2xl font-extrabold mt-1">
              గోప్యతా విధానం (Privacy Policy)
            </h1>
            <p className="text-xs text-[#57534e] mt-1">
              Last Updated: December 2026
            </p>
          </div>

          <section className="flex flex-col gap-1.5">
            <h2 className="font-bold text-sm text-[#141413]">
              1. Information We Collect (మేము సేకరించే సమాచారం)
            </h2>
            <p className="text-sm text-[#44403c] leading-relaxed">
              Public readers can browse news without creating an account. For
              registered Public Reporters and Poster Makers, we collect name,
              email, phone number, assigned district/mandal, profile photo, and
              Aadhaar KYC documents solely for identity verification and editorial
              accountability.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="font-bold text-sm text-[#141413]">
              2. KYC &amp; Media Security (KYC మరియు డేటా భద్రత)
            </h2>
            <p className="text-sm text-[#44403c] leading-relaxed">
              Aadhaar and KYC verification files are stored in encrypted private
              cloud storage accessible only to authorized administrators. Public
              reporter mobile numbers are hidden on public news web pages.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="font-bold text-sm text-[#141413]">
              3. Payments (చెల్లింపులు)
            </h2>
            <p className="text-sm text-[#44403c] leading-relaxed">
              Subscription payments are processed securely through Cashfree
              Payments. We do not store card, UPI PIN, or banking credentials on
              our servers.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="font-bold text-sm text-[#141413]">
              4. Data Retention &amp; Deletion (డేటా తొలగింపు)
            </h2>
            <p className="text-sm text-[#44403c] leading-relaxed">
              Published news posts automatically expire and are removed after 15
              days along with their media files. Users may request account or
              content removal by contacting our Grievance Officer.
            </p>
          </section>

          <div className="pt-3 border-t border-[#e7e2d8] flex flex-wrap gap-4 text-xs font-bold text-[#c62828]">
            <Link href="/terms" className="hover:underline">
              Terms &amp; Conditions →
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
