import type { Metadata } from "next";
import JobsClient from "@/components/JobsClient";
import { pool } from "@/server/config/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "లోకల్ జాబ్స్ & ఉద్యోగ అవకాశాలు • నవనిధి లోకల్ న్యూస్",
  description: "మీ మండలంలోని తాజా ఉద్యోగ అవకాశాలు — నేరుగా కాల్ చేసి అప్లై చేసుకోండి.",
};

export default async function JobsPage() {
  const [catsRes, jobsRes, locRes] = await Promise.all([
    pool.query(
      `SELECT id, name, icon, sort_order, is_active
       FROM job_categories
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, name ASC`
    ),
    pool.query(
      `SELECT id, title, company_name, phone, category_name, mandal, village_area, salary, qualification, job_type, description
       FROM local_jobs
       WHERE status = 'ACTIVE' AND (expire_at IS NULL OR expire_at > NOW())
       ORDER BY created_at DESC
       LIMIT 200`
    ),
    pool.query(`SELECT DISTINCT mandal FROM locations ORDER BY mandal ASC`),
  ]);

  const categories = catsRes.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    icon: String(r.icon || "💼"),
  }));

  const jobs = jobsRes.rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    companyName: String(r.company_name || ""),
    phone: String(r.phone),
    categoryName: String(r.category_name),
    mandal: String(r.mandal || ""),
    villageArea: String(r.village_area || ""),
    salary: String(r.salary || ""),
    qualification: String(r.qualification || ""),
    jobType: String(r.job_type || "Full Time"),
    description: String(r.description || ""),
  }));

  const mandals = locRes.rows.map((r) => String(r.mandal));

  return (
    <JobsClient
      initialCategories={categories}
      initialJobs={jobs}
      mandals={mandals}
    />
  );
}
