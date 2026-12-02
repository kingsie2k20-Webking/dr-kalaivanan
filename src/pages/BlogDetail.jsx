import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Calendar, User, ArrowLeft } from "lucide-react";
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
    htmlContent:
      "<p>Discover how computer-assisted robotic surgery brings sub-millimeter precision, faster recovery, and better implant longevity for knee arthritis patients.</p>",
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
    htmlContent:
      "<p>An overview of modern hip preservation techniques, core decompression, and advanced rehabilitation protocols for AVN.</p>",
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
    htmlContent:
      "<p>Essential physiotherapy regimens, calcium-rich nutrition, and expert care guidelines following high-velocity trauma surgery.</p>",
  },
];

function getImageSignature(url = "") {
  const clean = url.trim().split("?")[0];
  const parts = clean.split("/");
  return parts[parts.length - 1]?.toLowerCase() || "";
}

function cleanArticleHtml(rawHtml = "", coverImageUrl = "", pageTitle = "") {
  if (!rawHtml) return "";

  const doc = new DOMParser().parseFromString(rawHtml, "text/html");
  const normalizedCover = (coverImageUrl || "").trim();
  const coverSig = getImageSignature(normalizedCover);
  const normalizedTitle = (pageTitle || "").trim().toLowerCase();

  // 1. Remove images matching the cover image URL or filename
  doc.body.querySelectorAll("img").forEach((img) => {
    const src = img.getAttribute("src")?.trim() || "";
    const parentHref = img.closest("a")?.getAttribute("href")?.trim() || "";
    const srcSig = getImageSignature(src);
    const hrefSig = getImageSignature(parentHref);

    const matchesCover =
      (normalizedCover && (src === normalizedCover || parentHref === normalizedCover)) ||
      (coverSig && (srcSig === coverSig || hrefSig === coverSig));

    if (matchesCover) {
      const container = img.closest("div.separator, p, figure, a");
      if (container && container.textContent.trim() === "") {
        container.remove();
      } else {
        img.remove();
      }
    }
  });

  // 2. Remove repeated top banner/hero cards right at the start of the article body
  const topBlocks = Array.from(doc.body.children).slice(0, 4);
  topBlocks.forEach((block) => {
    const hasImg = Boolean(block.querySelector("img"));
    const text = (block.textContent || "").toLowerCase();
    const looksLikeRepeatedHeroBanner =
      hasImg &&
      (text.includes("guide") ||
        text.includes("min read") ||
        text.includes("general information") ||
        block.querySelector("div, figure, a") !== null);

    if (looksLikeRepeatedHeroBanner) {
      block.remove();
    }
  });

  // 3. Remove empty separator blocks left behind
  doc.body.querySelectorAll("div.separator").forEach((sep) => {
    if (!sep.querySelector("img") && sep.textContent.trim() === "") {
      sep.remove();
    }
  });

  // 4. Remove duplicate title heading inside the article body
  doc.body.querySelectorAll("h1, h2, h3, strong").forEach((el) => {
    const text = el.textContent?.trim().toLowerCase() || "";
    if (normalizedTitle && text === normalizedTitle) {
      const wrapper = el.closest("div, p");
      if (wrapper && wrapper.textContent?.trim().toLowerCase() === normalizedTitle) {
        wrapper.remove();
      } else {
        el.remove();
      }
    }
  });

  // 5. Normalize alignment, widths, and horizontal margins
  doc.body.querySelectorAll("h1, h2, h3, h4, p, ul, ol, li, div, figure, blockquote").forEach((el) => {
    if (el.style?.textAlign === "center") {
      el.style.textAlign = "left";
    }
    if (el.style?.marginLeft) {
      el.style.marginLeft = "0px";
    }
    if (el.style?.marginRight) {
      el.style.marginRight = "0px";
    }
    el.style.maxWidth = "100%";
    el.style.boxSizing = "border-box";
  });

  return doc.body.innerHTML;
}

export default function BlogDetail() {
  const { id } = useParams();
  const { language } = useLanguage();
  const ta = language === "ta";
  const t = (en, tamil) => (ta ? tamil || en : en);

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadArticle() {
      setLoading(true);

      const defaultMatch = DEFAULT_POSTS.find((item) => item.id === id);
      if (defaultMatch) {
        setPost(defaultMatch);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("blogs")
        .select("*")
        .eq("id", id)
        .single();

      if (!error && data) {
        setPost({
          id: data.id,
          titleEn: data.title_en,
          titleTa: data.title_ta || data.title_en,
          excerptEn: data.excerpt_en,
          excerptTa: data.excerpt_ta || data.excerpt_en,
          categoryEn: data.category_en || "Orthopaedics",
          categoryTa: data.category_ta || "எலும்பியல்",
          date: data.published_date,
          image: data.image_url,
          htmlContent: data.html_content,
        });
      } else {
        setPost(null);
      }

      setLoading(false);
    }

    loadArticle();
  }, [id]);

  if (loading) {
    return (
      <main className="min-h-screen bg-white px-5 py-20 text-center text-slate-600">
        Loading article...
      </main>
    );
  }

  if (!post) {
    return (
      <main className="min-h-screen bg-white px-5 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Article not found</h1>
        <Link
          to="/blogs"
          className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-cyan-700 hover:underline"
        >
          <ArrowLeft size={16} /> Back to Blogs
        </Link>
      </main>
    );
  }

  const displayTitle = t(post.titleEn, post.titleTa);
  const displayCategory = t(post.categoryEn, post.categoryTa);

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <SEO title={`${displayTitle} - Dr. M. Kalaivanan`} path={`/blogs/${post.id}`} />

      <article className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
        <Link
          to="/blogs"
          className="mb-6 inline-flex items-center gap-2 text-sm font-bold text-cyan-700 hover:text-cyan-900"
        >
          <ArrowLeft size={16} />
          {t("Back to All Articles", "அனைத்து கட்டுரைகளுக்கும் செல்ல")}
        </Link>

        <div>
          <span className="inline-block rounded-full bg-cyan-50 px-3.5 py-1 text-xs font-bold uppercase text-cyan-800">
            {displayCategory}
          </span>

          <h1 className="mt-4 text-left text-3xl font-extrabold leading-tight text-slate-900 sm:text-4xl">
            {displayTitle}
          </h1>

          <div className="mt-3 mb-7 flex flex-wrap items-center gap-4 text-xs text-slate-500 sm:text-sm">
            <span className="flex items-center gap-1.5">
              <Calendar size={14} className="text-cyan-700" />
              {post.date}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <User size={14} className="text-cyan-700" />
              Dr. M. Kalaivanan
            </span>
          </div>
        </div>

        {/* Single Cover Image */}
        {post.image && (
          <img
            src={post.image}
            alt={displayTitle}
            className="mb-8 aspect-video max-h-[440px] w-full rounded-3xl object-cover object-center shadow-sm"
          />
        )}

        {/* Article Body */}
        <div
          className="max-w-none overflow-x-hidden text-left text-base leading-relaxed text-slate-700 [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-left [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-left [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-slate-900 [&_p]:my-3.5 [&_p]:text-left [&_p]:leading-relaxed [&_ul]:my-4 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ol]:my-4 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_li]:leading-relaxed"
          dangerouslySetInnerHTML={{
            __html: cleanArticleHtml(
              post.htmlContent || `<p>${t(post.excerptEn, post.excerptTa)}</p>`,
              post.image,
              displayTitle
            ),
          }}
        />
      </article>
    </main>
  );
}
