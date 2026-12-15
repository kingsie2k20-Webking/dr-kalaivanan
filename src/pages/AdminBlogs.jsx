import React, { useEffect, useState } from "react";
import {
  Pencil,
  Trash2,
  LogOut,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
  Eye,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import SEO from "../components/SEO";

function extractMetadataFromHtml(html) {
  const doc = new DOMParser().parseFromString(html, "text/html");

  const headings = Array.from(doc.querySelectorAll("h1, h2, h3"));
  const articleHeading = headings.find((el) => {
    const txt = el.textContent?.trim() || "";
    return txt.length > 0 && !txt.toLowerCase().startsWith("in short:");
  });

  const title =
    articleHeading?.textContent?.trim() ||
    headings[0]?.textContent?.trim() ||
    "Orthopaedic Health Guide";

  const imgEl = doc.querySelector("img");
  const parentLink = imgEl?.closest("a");
  const rawImage =
    parentLink?.getAttribute("href") || imgEl?.getAttribute("src") || "";
  const imageUrl = rawImage.trim() || null;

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

  const [editingId, setEditingId] = useState(null);
  const [categoryEn, setCategoryEn] = useState("Knee Care");
  const [shortSummary, setShortSummary] = useState("");
  const [htmlContent, setHtmlContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const [posts, setPosts] = useState([]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [updatingPostId, setUpdatingPostId] = useState(null);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      if (session) loadPosts();
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) loadPosts();
      else setPosts([]);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function loadPosts() {
    const { data, error } = await supabase
      .from("blogs")
      .select(
        "id, title_en, category_en, excerpt_en, published_date, image_url, html_content, published, created_at"
      )
      .order("created_at", { ascending: false });

    if (error) {
      setStatus({
        type: "error",
        message: `Unable to load blogs: ${error.message}`,
      });
      return;
    }

    setPosts(data || []);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) setAuthError(error.message);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setPosts([]);
  }

  function startEditing(post) {
    setEditingId(post.id);
    setCategoryEn(post.category_en || "Knee Care");
    setShortSummary(post.excerpt_en || "");
    setHtmlContent(post.html_content || "");
    setStatus({ type: "", message: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditing() {
    setEditingId(null);
    setCategoryEn("Knee Care");
    setShortSummary("");
    setHtmlContent("");
    setStatus({ type: "", message: "" });
  }

  async function handleSave(shouldPublish) {
    setSubmitting(true);
    setStatus({ type: "", message: "" });

    try {
      const cleanedHtml = htmlContent.trim();

      if (!cleanedHtml) {
        throw new Error("Please enter the blog HTML content before saving.");
      }

      const { title, imageUrl, excerpt } =
        extractMetadataFromHtml(cleanedHtml);
      const cleanCategory = categoryEn.trim() || "Orthopaedics";
      const cleanSummary = shortSummary.trim() || excerpt;

      if (editingId) {
        const { error: updateError } = await supabase
          .from("blogs")
          .update({
            title_en: title,
            category_en: cleanCategory,
            excerpt_en: cleanSummary,
            html_content: cleanedHtml,
            image_url: imageUrl,
            published: shouldPublish,
          })
          .eq("id", editingId);

        if (updateError) throw updateError;

        cancelEditing();
        setStatus({
          type: "success",
          message: shouldPublish
            ? `Updated "${title}" and published it on /blogs.`
            : `Saved "${title}" as a draft. It is not visible on the public blog page.`,
        });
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
            category_en: cleanCategory,
            category_ta: null,
            excerpt_en: cleanSummary,
            excerpt_ta: null,
            html_content: cleanedHtml,
            image_url: imageUrl,
            published_date: publishedDate,
            published: shouldPublish,
          },
        ]);

        if (insertError) throw insertError;

        setStatus({
          type: "success",
          message: shouldPublish
            ? `Published "${title}" live to /blogs!`
            : `Saved "${title}" as a draft. It is not visible on the public blog page.`,
        });

        setCategoryEn("Knee Care");
        setShortSummary("");
        setHtmlContent("");
      }

      await loadPosts();
    } catch (err) {
      setStatus({
        type: "error",
        message: err.message || "Failed to save blog.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleChangePublishStatus(post, shouldPublish) {
    const action = shouldPublish ? "publish" : "move to drafts";

    if (
      !window.confirm(
        shouldPublish
          ? `Publish "${post.title_en}" on the public blog page?`
          : `Move "${post.title_en}" back to drafts? It will no longer appear publicly.`
      )
    ) {
      return;
    }

    setUpdatingPostId(post.id);
    setStatus({ type: "", message: "" });

    const { error } = await supabase
      .from("blogs")
      .update({ published: shouldPublish })
      .eq("id", post.id);

    if (error) {
      setStatus({
        type: "error",
        message: `Unable to ${action}: ${error.message}`,
      });
    } else {
      setStatus({
        type: "success",
        message: shouldPublish
          ? `"${post.title_en}" is now published.`
          : `"${post.title_en}" has been moved to drafts.`,
      });
      await loadPosts();
    }

    setUpdatingPostId(null);
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this blog post permanently?")) return;

    const { error } = await supabase.from("blogs").delete().eq("id", id);

    if (error) {
      setStatus({
        type: "error",
        message: `Unable to delete blog: ${error.message}`,
      });
      return;
    }

    if (editingId === id) cancelEditing();
    setStatus({ type: "success", message: "Blog deleted successfully." });
    await loadPosts();
  }

  const filteredPosts = posts.filter((post) => {
    if (activeFilter === "published") return post.published === true;
    if (activeFilter === "drafts") return post.published !== true;
    return true;
  });

  const publishedCount = posts.filter((post) => post.published === true).length;
  const draftCount = posts.length - publishedCount;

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
            Sign in to Manage Blogs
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
              Blog Management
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
          onSubmit={(e) => e.preventDefault()}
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

          <div>
            <label className="block text-xs font-bold uppercase text-slate-700">
              Category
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
              Short Summary
            </label>
            <textarea
              rows={3}
              placeholder="Write a brief card summary (optional — auto-extracted from HTML if left blank)..."
              value={shortSummary}
              onChange={(e) => setShortSummary(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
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

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase text-slate-700">
              Save or publish
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleSave(false)}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3 text-sm font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"
              >
                <FileText size={16} />
                {submitting ? "Saving..." : "Save as Draft"}
              </button>

              <button
                type="button"
                onClick={() => handleSave(true)}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-cyan-800 disabled:opacity-50"
              >
                <Eye size={16} />
                {submitting
                  ? "Saving..."
                  : editingId
                  ? "Update & Publish"
                  : "Publish Blog"}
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
            <p className="text-xs text-slate-500">
              Drafts are saved in the database but should not be displayed on
              the public blog page until published.
            </p>
          </div>
        </form>

        <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Manage Blog Posts ({posts.length})
            </h2>
            <div className="flex flex-wrap gap-2 text-xs font-bold">
              <span className="rounded-full bg-slate-100 px-3 py-1.5 text-slate-700">
                All: {posts.length}
              </span>
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-emerald-800">
                Published: {publishedCount}
              </span>
              <span className="rounded-full bg-amber-50 px-3 py-1.5 text-amber-900">
                Drafts: {draftCount}
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {[
              { id: "all", label: "All Blogs" },
              { id: "published", label: "Published" },
              { id: "drafts", label: "Drafts" },
            ].map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setActiveFilter(filter.id)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeFilter === filter.id
                    ? "bg-cyan-700 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {filteredPosts.length > 0 ? (
            <div className="mt-4 divide-y divide-slate-100">
              {filteredPosts.map((post) => (
                <div
                  key={post.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <p className="break-words text-sm font-bold text-slate-900">
                      {post.title_en || "Untitled blog"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {post.category_en || "Uncategorized"} •{" "}
                      {post.published_date || "Date not set"}
                    </p>
                    <span
                      className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                        post.published === true
                          ? "bg-emerald-50 text-emerald-800"
                          : "bg-amber-50 text-amber-900"
                      }`}
                    >
                      {post.published === true ? "Published" : "Draft"}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleChangePublishStatus(
                          post,
                          post.published !== true
                        )
                      }
                      disabled={updatingPostId === post.id}
                      className={`rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50 ${
                        post.published === true
                          ? "text-amber-800 hover:bg-amber-50"
                          : "text-emerald-800 hover:bg-emerald-50"
                      }`}
                      title={
                        post.published === true
                          ? "Move to drafts"
                          : "Publish blog"
                      }
                    >
                      {updatingPostId === post.id
                        ? "Updating..."
                        : post.published === true
                        ? "Unpublish"
                        : "Publish"}
                    </button>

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
          ) : (
            <p className="mt-6 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">
              {activeFilter === "drafts"
                ? "No draft blogs yet."
                : activeFilter === "published"
                ? "No published blogs yet."
                : "No blogs have been added yet."}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
