import type { Metadata } from "next";
import ServiceJoinClient from "@/components/ServiceJoinClient";
import { pool } from "@/server/config/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "టెక్నీషియన్‌గా జాయిన్ అవ్వండి • నవనిధి లోకల్ న్యూస్",
  description: "నవనిధి లోకల్ టెక్నీషియన్స్ డైరెక్టరీలో మీ వివరాలను నమోదు చేసుకోండి.",
};

export default async function TechnicianJoinPage() {
  const [catsRes, locRes] = await Promise.all([
    pool.query(
      `SELECT id, name, icon
       FROM service_categories
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, name ASC`
    ),
    pool.query(`SELECT DISTINCT mandal FROM locations ORDER BY mandal ASC`),
  ]);

  return (
    <ServiceJoinClient
      categories={catsRes.rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        icon: String(r.icon || "🛠️"),
      }))}
      mandals={locRes.rows.map((r) => String(r.mandal))}
    />
  );
}
