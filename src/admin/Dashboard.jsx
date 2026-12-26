import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, FileText, ArrowRight } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import SEO from "../components/SEO";

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function Dashboard() {
  const [stats, setStats] = useState({
    appointments: 0,
    today: 0,
    blogs: 0,
  });

  useEffect(() => {
    async function loadStats() {
      const todayIso = getTodayIso();
      const [{ data: appts }, { data: blogs }] = await Promise.all([
        supabase.from("appointments").select("id, appointment_date"),
        supabase.from("blogs").select("id"),
      ]);

      const list = appts || [];
      setStats({
        appointments: list.length,
        today: list.filter(
          (a) => (a.appointment_date || "").slice(0, 10) === todayIso
        ).length,
        blogs: (blogs || []).length,
      });
    }

    loadStats();
  }, []);

  return (
    <section className="space-y-8">
      <SEO title="Admin Overview - Dr. M. Kalaivanan" path="/admin" />

      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Clinic Admin Overview
        </h1>
        <p className="text-sm text-slate-600">
          Check today's appointments and manage weekly orthopedic articles.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Link
          to="/admin/appointments"
          className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-cyan-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
              <CalendarCheck size={24} />
            </span>
            <ArrowRight
              size={18}
              className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-cyan-700"
            />
          </div>
          <h2 className="mt-5 text-xl font-bold text-slate-900">Appointments</h2>
          <p className="mt-1 text-sm text-slate-600">
            {stats.today} today • {stats.appointments} total bookings
          </p>
        </Link>

        <Link
          to="/admin/blogs"
          className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-cyan-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <FileText size={24} />
            </span>
            <ArrowRight
              size={18}
              className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-cyan-700"
            />
          </div>
          <h2 className="mt-5 text-xl font-bold text-slate-900">Blog Publisher</h2>
          <p className="mt-1 text-sm text-slate-600">
            {stats.blogs} published articles • create, edit, or remove posts
          </p>
        </Link>
      </div>
    </section>
  );
}
