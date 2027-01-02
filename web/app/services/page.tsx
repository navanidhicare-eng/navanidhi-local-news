import type { Metadata } from "next";
import DirectoryClient from "@/components/DirectoryClient";
import { pool } from "@/server/config/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "లోకల్ సర్వీసులు & బిజినెస్ డైరెక్టరీ • నవనిధి లోకల్ న్యూస్",
  description: "మీ మండలంలోని హాస్పిటల్స్, మెడికల్స్, ట్రావెల్స్, కేటరింగ్, ఫోటోగ్రఫీ మరియు ఇతర స్థానిక సర్వీసులు.",
};

export default async function ServicesDirectoryPage() {
  const [catsRes, listRes, locRes] = await Promise.all([
    pool.query(
      `SELECT id, name, icon, sort_order, is_active
       FROM business_categories
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, name ASC`
    ),
    pool.query(
      `SELECT id, name, owner_name, phone, category_name, mandal, village_area, timings, image_url, description
       FROM business_listings
       WHERE status = 'ACTIVE' AND (expire_at IS NULL OR expire_at > NOW())
       ORDER BY created_at DESC
       LIMIT 200`
    ),
    pool.query(`SELECT DISTINCT mandal FROM locations ORDER BY mandal ASC`),
  ]);

  const categories = catsRes.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    icon: String(r.icon || "🏪"),
  }));

  const listings = listRes.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    ownerName: String(r.owner_name || ""),
    phone: String(r.phone),
    categoryName: String(r.category_name),
    mandal: String(r.mandal || ""),
    villageArea: String(r.village_area || ""),
    timings: String(r.timings || ""),
    imageUrl: String(r.image_url || ""),
    description: String(r.description || ""),
  }));

  const mandals = locRes.rows.map((r) => String(r.mandal));

  return (
    <DirectoryClient
      initialCategories={categories}
      initialListings={listings}
      mandals={mandals}
    />
  );
}
