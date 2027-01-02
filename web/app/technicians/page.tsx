import type { Metadata } from "next";
import ServicesClient from "@/components/ServicesClient";
import { pool } from "@/server/config/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "లోకల్ టెక్నీషియన్స్ • నవనిధి లోకల్ న్యూస్",
  description: "మీ మండలంలోని ప్లంబర్, ఎలక్ట్రీషియన్, ఏసీ, ఫ్రిడ్జ్, టీవీ మెకానిక్ మరియు ఇతర నిపుణులు.",
};

export default async function TechniciansPage() {
  const [catsRes, techsRes, locRes] = await Promise.all([
    pool.query(
      `SELECT id, name, icon, sort_order, is_active
       FROM service_categories
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, name ASC`
    ),
    pool.query(
      `SELECT id, name, phone, category_name, mandal, village_area, experience, image_url, notes, status, expire_at, created_at
       FROM technicians
       WHERE status = 'ACTIVE' AND (expire_at IS NULL OR expire_at > NOW())
       ORDER BY created_at DESC
       LIMIT 200`
    ),
    pool.query(`SELECT DISTINCT mandal FROM locations ORDER BY mandal ASC`),
  ]);

  const categories = catsRes.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    icon: String(r.icon || "🛠️"),
  }));

  const technicians = techsRes.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    phone: String(r.phone),
    categoryName: String(r.category_name),
    mandal: String(r.mandal || ""),
    villageArea: String(r.village_area || ""),
    experience: String(r.experience || ""),
    imageUrl: String(r.image_url || ""),
    notes: String(r.notes || ""),
  }));

  const mandals = locRes.rows.map((r) => String(r.mandal));

  return (
    <ServicesClient
      initialCategories={categories}
      initialTechnicians={technicians}
      mandals={mandals}
    />
  );
}
