import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Clock,
  Phone,
  Mail,
  Search,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import SEO from "../components/SEO";

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AdminAppointments() {
  const todayIso = getTodayIso();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState("today");
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [searchTerm, setSearchTerm] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [feedback, setFeedback] = useState("");

  async function loadAppointments() {
    setLoading(true);
    setFeedback("");
    try {
      const { data, error } = await supabase
        .from("appointments")
        .select(
          "id, patient_name, email, phone, appointment_date, appointment_time, message, created_at, reason_for_visit"
        )
        .order("appointment_date", { ascending: true })
        .order("appointment_time", { ascending: true });

      if (error) throw error;
      setAppointments(data || []);
    } catch (err) {
      setFeedback(err.message || "Failed to load appointments.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, []);

  async function deleteAppointment(id) {
    if (!window.confirm("Delete this appointment record permanently?")) return;
    setDeletingId(id);
    setFeedback("");
    try {
      const { error } = await supabase.from("appointments").delete().eq("id", id);
      if (error) throw error;
      setAppointments((prev) => prev.filter((row) => row.id !== id));
      setFeedback("Appointment removed.");
    } catch (err) {
      setFeedback(err.message || "Could not delete appointment.");
    } finally {
      setDeletingId(null);
    }
  }

  const counts = useMemo(() => {
    let today = 0;
    let upcoming = 0;
    for (const item of appointments) {
      const dateStr = (item.appointment_date || "").slice(0, 10);
      if (dateStr === todayIso) today += 1;
      if (dateStr >= todayIso) upcoming += 1;
    }
    return { total: appointments.length, today, upcoming };
  }, [appointments, todayIso]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return appointments.filter((item) => {
      const dateStr = (item.appointment_date || "").slice(0, 10);

      let matchesDate = true;
      if (viewMode === "today") {
        matchesDate = dateStr === todayIso;
      } else if (viewMode === "upcoming") {
        matchesDate = dateStr >= todayIso;
      } else if (viewMode === "custom" && selectedDate) {
        matchesDate = dateStr === selectedDate;
      }

      const matchesQuery =
        !q ||
        (item.patient_name || "").toLowerCase().includes(q) ||
        (item.email || "").toLowerCase().includes(q) ||
        (item.phone || "").toLowerCase().includes(q) ||
        (item.reason_for_visit || "").toLowerCase().includes(q) ||
        (item.message || "").toLowerCase().includes(q);

      return matchesDate && matchesQuery;
    });
  }, [appointments, viewMode, selectedDate, todayIso, searchTerm]);

  return (
    <section className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <SEO title="Today's Appointments - Admin Portal" path="/admin/appointments" />

      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700">
            Dr. M. Kalaivanan • Clinic Portal
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Appointments Schedule
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View today's bookings, check upcoming visits, or look up any date.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAppointments}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Today's Appointments
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-cyan-700">
            {counts.today}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Upcoming (Incl. Today)
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
            {counts.upcoming}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Records
          </p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900">
            {counts.total}
          </p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800">
          {feedback}
        </div>
      )}

      {/* Search & Date Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, email, phone, reason, or message..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-700 focus:ring-2 focus:ring-cyan-700/15 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
            {[
              { id: "today", label: "Today" },
              { id: "upcoming", label: "Upcoming" },
              { id: "all", label: "All" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  viewMode === tab.id
                    ? "bg-cyan-700 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setViewMode("custom");
            }}
            aria-label="Filter by specific date"
            className={`rounded-lg border px-3 py-2 text-xs font-semibold focus:border-cyan-700 focus:outline-none ${
              viewMode === "custom"
                ? "border-cyan-700 bg-cyan-50 text-cyan-900"
                : "border-slate-300 bg-white text-slate-700"
            }`}
          />
        </div>
      </div>

      {/* Appointments Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="px-6 py-14 text-center text-sm text-slate-500">
            Loading appointments...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No appointments found for this date or search.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try switching to Upcoming or All, or select another date.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Patient & Contact</th>
                  <th className="px-5 py-3.5">Date & Time</th>
                  <th className="px-5 py-3.5">Reason for Visit & Message</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((row) => (
                  <tr key={row.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4 align-top">
                      <p className="font-semibold text-slate-900">
                        {row.patient_name || "Patient"}
                      </p>
                      {row.phone && (
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                          <Phone size={12} className="text-cyan-700" />
                          {row.phone}
                        </p>
                      )}
                      {row.email && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                          <Mail size={12} className="text-slate-400" />
                          {row.email}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 align-top text-xs text-slate-700">
                      <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                        <Calendar size={13} className="text-cyan-700" />
                        {row.appointment_date || "—"}
                      </div>
                      {row.appointment_time && (
                        <div className="mt-1 flex items-center gap-1.5 text-slate-500">
                          <Clock size={13} />
                          {row.appointment_time}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 align-top text-xs text-slate-700">
                      <p className="font-semibold text-slate-900">
                        {row.reason_for_visit || "General consultation"}
                      </p>
                      {row.message && (
                        <p className="mt-1 max-w-md leading-relaxed text-slate-600">
                          {row.message}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right align-top">
                      <button
                        type="button"
                        disabled={deletingId === row.id}
                        onClick={() => deleteAppointment(row.id)}
                        className="inline-flex items-center justify-center rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        title="Delete appointment"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
