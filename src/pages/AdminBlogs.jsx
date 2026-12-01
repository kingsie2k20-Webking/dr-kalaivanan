import React, { useEffect, useState } from "react";
import { Upload, Trash2, LogOut, CheckCircle2, AlertCircle } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import SEO from "../components/SEO";

export default function AdminBlogs() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  // Form states
  const [titleEn, setTitleEn] = useState("");
  const [titleTa, setTitleTa] = useState("");
  const [categoryEn, setCategoryEn] = useState("Knee Care");
  const [categoryTa, setCategoryTa] = useState("முழங்கால் பராமரிப்பு");
  const [excerptEn, setExcerptEn] = useState("");
  const [excerptTa, setExcerptTa] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imageUrlInput, setImageUrlInput] = useState("");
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
      .select("id, title_en, category_en, published_date, image_url")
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

  async function handlePublish(e) {
    e.preventDefault();
    setSubmitting(true);
    setStatus({ type: "", message: "" });

    try {
      let finalImageUrl = imageUrlInput.trim();

      if (imageFile) {
        const cleanName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const filePath = `${Date.now()}-${cleanName}`;

        const { error: uploadError } = await supabase.storage
          .from("blog-images")
          .upload(filePath, imageFile);

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("blog-images")
          .getPublicUrl(filePath);

        finalImageUrl = urlData.publicUrl;
      }

      const publishedDate = new Date().toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      });

      const { error: insertError } = await supabase.from("blogs").insert([
        {
          title_en: titleEn.trim(),
          title_ta: titleTa.trim() || null,
          category_en: categoryEn.trim() || "Orthopaedics",
          category_ta: categoryTa.trim() || "எலும்பியல்",
          excerpt_en: excerptEn.trim(),
          excerpt_ta: excerptTa.trim() || null,
          html_content: htmlContent.trim(),
          image_url: finalImageUrl || null,
          published_date: publishedDate,
          published: true,
        },
      ]);

      if (insertError) throw insertError;

      setStatus({ type: "success", message: "Blog published live to /blogs!" });
      setTitleEn("");
      setTitleTa("");
      setExcerptEn("");
      setExcerptTa("");
      setHtmlContent("");
      setImageFile(null);
      setImageUrlInput("");
      loadPosts();
    } catch (err) {
      setStatus({ type: "error", message: err.message || "Failed to publish blog." });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this blog post permanently?")) return;
    const { error } = await supabase.from("blogs").delete().eq("id", id);
    if (!error) loadPosts();
  }

  // Login screen for unauthenticated visitors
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

  // Authenticated Blog Upload & Management Dashboard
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

        {/* Upload Form */}
        <form
          onSubmit={handlePublish}
          className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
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
                Blog Title (English) *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Why Does My Knee Hurt Going Down Stairs?"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">
                Blog Title (Tamil - Optional)
              </label>
              <input
                type="text"
                placeholder="தமிழ் தலைப்பு"
                value={titleTa}
                onChange={(e) => setTitleTa(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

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

          {/* Cover Image Upload or URL */}
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
            <label className="flex items-center gap-2 text-xs font-bold uppercase text-slate-700">
              <Upload size={15} className="text-cyan-700" />
              Cover Image (Upload File OR Paste URL)
            </label>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <input
                type="url"
                placeholder="Or paste image URL (https://...)"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">
                Short Summary / Excerpt (English) *
              </label>
              <textarea
                rows={3}
                required
                placeholder="2-3 lines shown on the blog card..."
                value={excerptEn}
                onChange={(e) => setExcerptEn(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-700">
                Short Summary / Excerpt (Tamil - Optional)
              </label>
              <textarea
                rows={3}
                placeholder="சுருக்கமான விளக்கம்..."
                value={excerptTa}
                onChange={(e) => setExcerptTa(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-700">
              Full Article Content (HTML or Plain Text) *
            </label>
            <textarea
              rows={10}
              required
              placeholder="Paste your formatted HTML blog body or article paragraphs here..."
              value={htmlContent}
              onChange={(e) => setHtmlContent(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-cyan-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-cyan-800 disabled:opacity-50"
          >
            {submitting ? "Publishing..." : "Publish Blog Now"}
          </button>
        </form>

        {/* Published Posts List */}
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
                  <button
                    type="button"
                    onClick={() => handleDelete(post.id)}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                    title="Delete post"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
