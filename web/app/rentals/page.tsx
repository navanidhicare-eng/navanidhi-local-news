import type { Metadata } from "next";
import RentalsClient from "@/components/RentalsClient";
import { pool } from "@/server/config/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "లోకల్ రెంటల్స్ (అద్దెకు) • నవనిధి లోకల్ న్యూస్",
  description: "మీ మండలంలో ఇళ్లు, షాపులు, కార్లు, ఆటోలు, ఫంక్షన్ హాల్స్ మరియు ఇతర రెంటల్స్.",
};

export default async function RentalsPage() {
  const [catsRes, listRes, locRes] = await Promise.all([
    pool.query(
      `SELECT id, name, icon, sort_order, is_active
       FROM rental_categories
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, name ASC`
    ),
    pool.query(
      `SELECT id, title, owner_name, phone, category_name, mandal, village_area, rent_amount, image_url, description
       FROM rentals
       WHERE status = 'ACTIVE' AND (expire_at IS NULL OR expire_at > NOW())
       ORDER BY created_at DESC
       LIMIT 200`
    ),
    pool.query(`SELECT DISTINCT mandal FROM locations ORDER BY mandal ASC`),
  ]);

  const categories = catsRes.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    icon: String(r.icon || "🏠"),
  }));

  const rentals = listRes.rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    ownerName: String(r.owner_name || ""),
    phone: String(r.phone),
    categoryName: String(r.category_name),
    mandal: String(r.mandal || ""),
    villageArea: String(r.village_area || ""),
    rentAmount: String(r.rent_amount || ""),
    imageUrl: String(r.image_url || ""),
    description: String(r.description || ""),
  }));

  const mandals = locRes.rows.map((r) => String(r.mandal));

  return (
    <RentalsClient
      initialCategories={categories}
      initialRentals={rentals}
      mandals={mandals}
    />
  );
}
