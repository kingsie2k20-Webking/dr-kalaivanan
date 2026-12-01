import React, { useEffect, useState } from "react";
import { Pencil, Trash2, LogOut, CheckCircle2, AlertCircle, X } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import SEO from "../components/SEO";

function extractMetadataFromHtml(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");

  // 1. Prefer explicit h1/h2/h3 title; avoid grabbing callout "In Short:" bold headers as main title
  const headings = Array.from(doc.querySelectorAll("h1, h2, h3"));
  const articleHeading = headings.find((el) => {
    const txt = el.textContent?.trim() || "";
    return txt.length > 0 && !txt.toLowerCase().startsWith("in short:");
  });
  const title =
    articleHeading?.textContent?.trim() ||
    headings[0]?.textContent?.trim() ||
    "Orthopaedic Health Guide";

  // 2. Extract Cover Image URL (prefer full-res anchor href wrapping img, else img src)
  const imgEl = doc.querySelector("img");
  const parentLink = imgEl?.closest("a");
  const rawImage = parentLink?.getAttribute("href") || imgEl?.getAttribute("src") || "";
  const imageUrl = rawImage.trim() || null;

  // 3. Extract Short Summary / Excerpt (first real body paragraph)
  const paragraphs = Array.from(doc.querySelectorAll("p"));
  const bodyPara = paragraphs.find((p) => {
    const text = p.textContent?.replace(/\s+/g, " ").trim() || "";
    return (
      text.length > 45 &&
      !text.toLowerCase().includes("min read") &&
      !text.toLowerCase().includes("general information")
    );
  });
  const fallbackText = doc.body.textContent?.replace(/\s+/g, " ").trim() || "";
  const excerptSource =
    bodyPara?.textContent?.replace(/\s+/g, " ").trim() || fallbackText;
  const excerpt =
    excerptSource.length > 180
      ? `${excerptSource.slice(0, 177).trim()}...`
      : excerptSource || "Read full orthopaedic guide.";

  return { title, imageUrl, excerpt };
}

export default function AdminBlogs() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Form states (Create & Edit)
  const [editingId, setEditingId] = useState(null);
  const [categoryEn, setCategoryEn] = useState("Knee Care");
  const [categoryTa, setCategoryTa] = useState("முழங்கால் பராமரிப்பு");
  const [htmlContent, setHtmlContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  // Existing blogs list
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) loadPosts();
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) loadPosts();
    });

    return () => subscription.unsubscribe();
  }, []);

  async function loadPosts() {
    const { data } = await supabase
      .from("blogs")
      .select("id, title_en, category_en, category_ta, published_date, image_url, html_content")
      .order("created_at", { ascending: false });
    if (data) setPosts(data);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setPosts([]);
  }

  function startEditing(post) {
    setEditingId(post.id);
    setCategoryEn(post.category_en || "Knee Care");
    setCategoryTa(post.category_ta || "முழங்கால் பராமரிப்பு");
    setHtmlContent(post.html_content || "");
    setStatus({ type: "", message: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditing() {
    setEditingId(null);
    setCategoryEn("Knee Care");
    setCategoryTa("முழங்கால் பராமரிப்பு");
    setHtmlContent("");
    setStatus({ type: "", message: "" });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSubmitting(true);
    setStatus({ type: "", message: "" });

    try {
      const cleanedHtml = htmlContent.trim();
      const { title, imageUrl, excerpt } = extractMetadataFromHtml(cleanedHtml);

      if (editingId) {
        const { error: updateError } = await supabase
          .from("blogs")
          .update({
            title_en: title,
            category_en: categoryEn.trim() || "Orthopaedics",
            category_ta: categoryTa.trim() || "எலும்பியல்",
            excerpt_en: excerpt,
            html_content: cleanedHtml,
            image_url: imageUrl,
          })
          .eq("id", editingId);

        if (updateError) throw updateError;

        setStatus({ type: "success", message: `Updated "${title}" live on /blogs!` });
        setEditingId(null);
        setHtmlContent("");
      } else {
        const publishedDate = new Date().toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        });

        const { error: insertError } = await supabase.from("blogs").insert([
          {
            title_en: title,
            title_ta: null,
            category_en: categoryEn.trim() || "Orthopaedics",
            category_ta: categoryTa.trim() || "எலும்பியல்",
            excerpt_en: excerpt,
            excerpt_ta: null,
            html_content: cleanedHtml,
            image_url: imageUrl,
            published_date: publishedDate,
            published: true,
          },
        ]);

        if (insertError) throw insertError;

        setStatus({ type: "success", message: `Published "${title}" live to /blogs!` });
        setHtmlContent("");
      }

      loadPosts();
    } catch (err) {
      setStatus({ type: "error", message: err.message || "Failed to save blog." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this blog post permanently?")) return;
    const { error } = await supabase.from("blogs").delete().eq("id", id);
    if (!error) {
      if (editingId === id) cancelEditing();
      loadPosts();
    }
  }

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-16">
        <SEO title="Admin Blog Portal - Dr. M. Kalaivanan" path="/admin/blogs" />
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"
        >
          <span className="inline-block rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold uppercase text-cyan-800">
            Clinic Admin Portal
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
            Sign in to Publish Blogs
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Use your Supabase admin email and password.
          </p>

          {authError && (
            <div className="mt-4 rounded-xl bg-red-50 p-3 text-xs font-medium text-red-700">
              {authError}
            </div>
          )}

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cyan-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-cyan-700 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-cyan-700 py-3 text-sm font-bold text-white transition hover:bg-cyan-800"
            >
              Sign In
            </button>
          </div>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-8">
      <SEO title="Manage Clinic Blogs - Dr. M. Kalaivanan" path="/admin/blogs" />

      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Weekly Blog Publisher
            </h1>
            <p className="text-sm text-slate-600">
              Signed in as {session.user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
          >
            <LogOut size={15} />
            Sign Out
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          {editingId && (
            <div className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900">
              <span>Editing existing blog post</span>
              <button
                type="button"
                onClick={cancelEditing}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-amber-900 shadow-xs hover:bg-amber-100"
              >
                <X size={14} />
                Cancel Edit
              </button>
            </div>
          )}

          {status.message && (
            <div
              className={`flex items-center gap-2 rounded-xl p-3.5 text-sm font-medium ${
                status.type === "success"
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {status.type === "success" ? (
                <CheckCircle2 size={18} />
              ) : (
                <AlertCircle size={18} />
              )}
              <span>{status.message}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">
                Category (English)
              </label>
              <input
                type="text"
                value={categoryEn}
                onChange={(e) => setCategoryEn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">
                Category (Tamil)
              </label>
              <input
                type="text"
                value={categoryTa}
                onChange={(e) => setCategoryTa(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-700">
              Blog HTML Code *
            </label>
            <textarea
              rows={14}
              required
              placeholder="Paste your complete blog HTML code here..."
              value={htmlContent}
              onChange={(e) => setHtmlContent(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-cyan-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-cyan-800 disabled:opacity-50"
            >
              {submitting
                ? editingId
                  ? "Updating..."
                  : "Publishing..."
                : editingId
                ? "Update Blog Post"
                : "Publish Blog Now"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={cancelEditing}
                className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {posts.length > 0 && (
          <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">
              Published Database Blogs ({posts.length})
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {post.title_en}
                    </p>
                    <p className="text-xs text-slate-500">
                      {post.category_en} • {post.published_date}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditing(post)}
                      className="rounded-lg p-2 text-cyan-700 hover:bg-cyan-50"
                      title="Edit post"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id)}
                      className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                      title="Delete post"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
