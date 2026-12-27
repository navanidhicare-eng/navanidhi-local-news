import type { Metadata } from "next";
import DirectoryJoinClient from "@/components/DirectoryJoinClient";
import { pool } from "@/server/config/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "బిజినెస్ / సర్వీస్ యాడ్ చేయండి • నవనిధి లోకల్ న్యూస్",
  description: "నవనిధి లోకల్ సర్వీసులు డైరెక్టరీలో మీ బిజినెస్ వివరాలను నమోదు చేసుకోండి.",
};

export default async function ServicesDirectoryJoinPage() {
  const [catsRes, locRes] = await Promise.all([
    pool.query(
      `SELECT id, name, icon
       FROM business_categories
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, name ASC`
    ),
    pool.query(`SELECT DISTINCT mandal FROM locations ORDER BY mandal ASC`),
  ]);

  return (
    <DirectoryJoinClient
      categories={catsRes.rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        icon: String(r.icon || "🏪"),
      }))}
      mandals={locRes.rows.map((r) => String(r.mandal))}
    />
  );
}
