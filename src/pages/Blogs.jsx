import React, { useEffect, useState } from "react";
import { Calendar, ArrowRight, User, X } from "lucide-react";
import { useLanguage } from "../components/LanguageProvider";
import { supabase } from "../lib/supabaseClient";
import SEO from "../components/SEO";

const DEFAULT_POSTS = [
  {
    id: "default-1",
    titleEn: "Understanding Robotic Knee Arthroplasty: Is It Right for You?",
    titleTa: "ரோபோடிக் முழங்கால் மாற்று அறுவை சிகிச்சை: இது உங்களுக்கு உகந்ததா?",
    excerptEn:
      "Discover how computer-assisted robotic surgery brings sub-millimeter precision, faster recovery, and better implant longevity for knee arthritis patients.",
    excerptTa:
      "கணிப்பொறி ரோபோடிக் தொழில்நுட்பம் முழங்கால் மூட்டு மாற்று அறுவை சிகிச்சையில் எத்தகைய துல்லியத்தையும் விரைவான குணத்தையும் தருகிறது என்பதை அறியுங்கள்.",
    date: "October 24, 2026",
    categoryEn: "Joint Replacement",
    categoryTa: "மூட்டு மாற்று சிகிச்சை",
    image:
      "https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=600",
  },
  {
    id: "default-2",
    titleEn: "Managing Avascular Necrosis (AVN) of the Hip in Early Stages",
    titleTa: "இடுப்பு மூட்டு ரத்த ஓட்ட தடை (AVN) ஆரம்ப கட்ட சிகிச்சை முறைகள்",
    excerptEn:
      "An overview of modern hip preservation techniques, core decompression, and advanced rehabilitation protocols for AVN.",
    excerptTa:
      "AVN பாதிப்புக்கான நவீன இடுப்பு மூட்டு பாதுகாப்பு முறைகள் மற்றும் மறுவாழ்வு வழிமுறைகள் பற்றிய ஒரு கண்ணோட்டம்.",
    date: "October 15, 2026",
    categoryEn: "Hip Care",
    categoryTa: "இடுப்பு மூட்டு பராமரிப்பு",
    image:
      "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=600",
  },
  {
    id: "default-3",
    titleEn: "Post-Fracture Rehabilitation: Tips for a Safe and Swift Recovery",
    titleTa: "எலும்பு முறிவுக்குப் பிந்திய மறுவாழ்வு: பாதுகாப்பான மற்றும் விரைவான மீட்சிக்கான வழிகள்",
    excerptEn:
      "Essential physiotherapy regimens, calcium-rich nutrition, and expert care guidelines following high-velocity trauma surgery.",
    excerptTa:
      "எலும்பு முறிவு அறுவை சிகிச்சைக்குப் பிறகு பின்பற்ற வேண்டிய அவசியமான உடற்பயிற்சிகள் மற்றும் ஊட்டச்சத்து முறைகள்.",
    date: "September 28, 2026",
    categoryEn: "Trauma Care",
    categoryTa: "விபத்து மற்றும் எலும்பு முறிவு",
    image:
      "https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&q=80&w=600",
  },
];

function formatArticleBodyHtml(rawHtml = "", coverImageUrl = "") {
  if (!rawHtml) return "";

  const doc = new DOMParser().parseFromString(rawHtml, "text/html");
  const normalizedCover = (coverImageUrl || "").trim();

  // Remove duplicate cover image blocks so only the single cover image at top is shown
  doc.body.querySelectorAll("div.separator").forEach((sep) => {
    const img = sep.querySelector("img");
    const anchorHref = sep.querySelector("a")?.getAttribute("href")?.trim() || "";
    const imgSrc = img?.getAttribute("src")?.trim() || "";

    if (
      img &&
      (!normalizedCover ||
        anchorHref === normalizedCover ||
        imgSrc === normalizedCover ||
        sep.textContent.trim() === "")
    ) {
      sep.remove();
    }
  });

  // Remove any standalone image matching the modal cover image
  if (normalizedCover) {
    doc.body.querySelectorAll("img").forEach((img) => {
      const src = img.getAttribute("src")?.trim() || "";
      const parentHref = img.closest("a")?.getAttribute("href")?.trim() || "";
      if (src === normalizedCover || parentHref === normalizedCover) {
        const container = img.closest("div.separator, p, figure");
        if (container && container.textContent.trim() === "") {
          container.remove();
        } else {
          img.remove();
        }
      }
    });
  }

  // Normalize text alignment and remove awkward horizontal offsets
  doc.body.querySelectorAll("h1, h2, h3, h4, p, ul, ol, li, div").forEach((el) => {
    if (el.style?.textAlign === "center") {
      el.style.textAlign = "left";
    }
    if (el.style?.marginLeft) {
      el.style.marginLeft = "0px";
    }
    if (el.style?.marginRight) {
      el.style.marginRight = "0px";
    }
  });

  return doc.body.innerHTML;
}

export default function Blogs() {
  const { language } = useLanguage();
  const ta = language === "ta";
  const t = (en, tamil) => (ta ? tamil || en : en);

  const [blogPosts, setBlogPosts] = useState(DEFAULT_POSTS);
  const [activePost, setActivePost] = useState(null);

  useEffect(() => {
    async function fetchLiveBlogs() {
      const { data, error } = await supabase
        .from("blogs")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        const formatted = data.map((row) => ({
          id: row.id,
          titleEn: row.title_en,
          titleTa: row.title_ta || row.title_en,
          excerptEn: row.excerpt_en,
          excerptTa: row.excerpt_ta || row.excerpt_en,
          categoryEn: row.category_en || "Orthopaedics",
          categoryTa: row.category_ta || "எலும்பியல்",
          date: row.published_date,
          image: row.image_url,
          htmlContent: row.html_content,
        }));
        setBlogPosts([...formatted, ...DEFAULT_POSTS]);
      }
    }

    fetchLiveBlogs();
  }, []);

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <SEO
        title="Orthopedic Health Blogs & Articles - Dr. M. Kalaivanan"
        description="Read expert orthopedic articles, joint replacement tips, and robotic surgery insights by Dr. M. Kalaivanan in Trichy."
        path="/blogs"
      />

      <section className="bg-slate-950 px-5 py-16 text-white sm:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <p className="inline-block rounded-full bg-cyan-400/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-cyan-300">
            {t("Clinical Knowledge Base", "மருத்துவக் வலைப்பதிவுகள்")}
          </p>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {t("Orthopedic Insights & Articles", "எலும்பியல் வழிகாட்டிகள் மற்றும் வலைப்பதிவுகள்")}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {t(
              "Stay informed with expert advice on joint preservation, robotic surgery breakthroughs, and post-operative care by Dr. M. Kalaivanan.",
              "டாக்டர் எம். கலைவாணன் அவர்களின் மூட்டு பாதுகாப்பு மற்றும் ரோபோடிக் அறுவை சிகிச்சை பற்றிய மருத்துவக் வலைப்பதிவுகள்."
            )}
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {blogPosts.map((post) => (
            <article
              key={post.id}
              onClick={() => setActivePost(post)}
              className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-cyan-200 hover:shadow-xl"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                <img
                  src={post.image}
                  alt={post.titleEn}
                  className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute top-4 left-4 rounded-full bg-cyan-700 px-3 py-1 text-[10px] font-bold uppercase text-white shadow">
                  {t(post.categoryEn, post.categoryTa)}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="mb-3 flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Calendar size={13} className="text-cyan-700" />
                      {post.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <User size={13} className="text-cyan-700" />
                      Dr. M. Kalaivanan
                    </span>
                  </div>

                  <h2 className="text-xl font-bold leading-snug text-slate-900 transition-colors group-hover:text-cyan-800">
                    {t(post.titleEn, post.titleTa)}
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {t(post.excerptEn, post.excerptTa)}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-700 group-hover:text-cyan-900">
                    <span>{t("Read Full Article", "முழு கட்டுரையைப் படிக்க")}</span>
                    <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {activePost && (
        <div
          onClick={() => setActivePost(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 text-left shadow-2xl sm:p-8"
          >
            <button
              type="button"
              onClick={() => setActivePost(null)}
              aria-label="Close article"
              className="sticky top-0 float-right rounded-full bg-slate-100 p-2 text-slate-700 hover:bg-slate-200"
            >
              <X size={18} />
            </button>

            <span className="inline-block rounded-full bg-cyan-50 px-3 py-1 text-xs font-bold uppercase text-cyan-800">
              {t(activePost.categoryEn, activePost.categoryTa)}
            </span>

            <h2 className="mt-3 text-2xl font-extrabold leading-snug text-slate-900 sm:text-3xl">
              {t(activePost.titleEn, activePost.titleTa)}
            </h2>

            <div className="mt-2 mb-5 flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span>{activePost.date}</span>
              <span>•</span>
              <span>Dr. M. Kalaivanan</span>
            </div>

            {activePost.image && (
              <img
                src={activePost.image}
                alt={activePost.titleEn}
                className="mb-6 aspect-video max-h-96 w-full rounded-2xl object-cover object-center"
              />
            )}

            {activePost.htmlContent ? (
              <div
                className="max-w-none text-left text-sm leading-relaxed text-slate-700 sm:text-base [&_h2]:mt-7 [&_h2]:mb-3 [&_h2]:text-left [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-left [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-slate-900 [&_p]:my-3 [&_p]:text-left [&_p]:leading-relaxed [&_ul]:my-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_li]:leading-relaxed"
                dangerouslySetInnerHTML={{
                  __html: formatArticleBodyHtml(activePost.htmlContent, activePost.image),
                }}
              />
            ) : (
              <p className="text-left text-sm leading-relaxed text-slate-700 sm:text-base">
                {t(activePost.excerptEn, activePost.excerptTa)}
              </p>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
