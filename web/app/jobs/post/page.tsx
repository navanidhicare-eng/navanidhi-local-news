import type { Metadata } from "next";
import JobPostClient from "@/components/JobPostClient";
import { pool } from "@/server/config/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "జాబ్ పోస్ట్ చేయండి • నవనిధి లోకల్ న్యూస్",
  description: "మీ షాప్ లేదా సంస్థలోని ఉద్యోగ ఖాళీలను నవనిధి లోకల్ జాబ్స్‌లో నమోదు చేయండి.",
};

export default async function JobPostPage() {
  const [catsRes, locRes] = await Promise.all([
    pool.query(
      `SELECT id, name, icon
       FROM job_categories
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, name ASC`
    ),
    pool.query(`SELECT DISTINCT mandal FROM locations ORDER BY mandal ASC`),
  ]);

  return (
    <JobPostClient
      categories={catsRes.rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        icon: String(r.icon || "💼"),
      }))}
      mandals={locRes.rows.map((r) => String(r.mandal))}
    />
  );
}
