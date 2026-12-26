import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, FileText, ArrowRight, Plus } from "lucide-react";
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
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <SEO title="Admin Overview - Dr. M. Kalaivanan" path="/admin" />

      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
            Dr. M. Kalaivanan • Clinic Portal
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Clinic Admin Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Check today's appointments and manage weekly orthopedic articles.
          </p>
        </div>

        <Link
          to="/admin/blogs"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-cyan-800"
        >
          <Plus size={16} />
          New Blog Post
        </Link>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Today's Appointments
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-cyan-700">
            {stats.today}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Bookings
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
            {stats.appointments}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Published Articles
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
            {stats.blogs}
          </p>
        </div>
      </div>

      {/* Primary Modules */}
      <div className="grid gap-6 md:grid-cols-2">
        <Link
          to="/admin/appointments"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-cyan-600/40 hover:shadow-md"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 ring-1 ring-cyan-600/15">
                <CalendarCheck size={22} />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Appointments Schedule
                </h2>
                <p className="text-sm text-slate-500">
                  Review today's visits, upcoming dates, and patient notes
                </p>
              </div>
            </div>
            <ArrowRight
              size={18}
              className="mt-1 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-cyan-700"
            />
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-medium text-slate-600">
            <span>{stats.today} scheduled today</span>
            <span className="font-semibold text-cyan-700">Open schedule →</span>
          </div>
        </Link>

        <Link
          to="/admin/blogs"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-cyan-600/40 hover:shadow-md"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/15">
                <FileText size={22} />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Blog Publisher
                </h2>
                <p className="text-sm text-slate-500">
                  Publish HTML articles, edit summaries, and manage posts
                </p>
              </div>
            </div>
            <ArrowRight
              size={18}
              className="mt-1 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-cyan-700"
            />
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs font-medium text-slate-600">
            <span>{stats.blogs} live articles</span>
            <span className="font-semibold text-cyan-700">Manage blogs →</span>
          </div>
        </Link>
      </div>
    </section>
  );
}
