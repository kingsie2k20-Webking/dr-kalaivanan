
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, ArrowRight, User } from "lucide-react";
import { useLanguage } from "../components/LanguageProvider";
import { supabase } from "../lib/supabaseClient";
import SEO from "../components/SEO";

export default function Blogs() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const ta = language === "ta";
  const t = (en, tamil) => (ta ? tamil || en : en);

  const [blogPosts, setBlogPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLiveBlogs() {
      try {
        const { data, error } = await supabase
          .from("blogs")
          .select("*")
          .eq("published", true)
          .order("created_at", { ascending: false });

        if (error) {
          throw error;
        }

        const formatted = (data || []).map((row) => ({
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

        setBlogPosts(formatted);
      } catch (error) {
        console.error("Error fetching blogs:", error);
        setBlogPosts([]);
      } finally {
        setLoading(false);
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

      {/* Hero Section */}
      <section className="bg-slate-950 px-5 py-16 text-white sm:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <p className="inline-block rounded-full bg-cyan-400/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-cyan-300">
            {t("Clinical Knowledge Base", "மருத்துவக் வலைப்பதிவுகள்")}
          </p>

          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            {t(
              "Orthopedic Insights & Articles",
              "எலும்பியல் வழிகாட்டிகள் மற்றும் வலைப்பதிவுகள்"
            )}
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {t(
              "Stay informed with expert advice on joint preservation, robotic surgery breakthroughs, and post-operative care by Dr. M. Kalaivanan.",
              "டாக்டர் எம். கலைவாணன் அவர்களின் மூட்டு பாதுகாப்பு மற்றும் ரோபோடிக் அறுவை சிகிச்சை பற்றிய மருத்துவக் வலைப்பதிவுகள்."
            )}
          </p>
        </div>
      </section>

      {/* Blog Posts */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">
        {loading ? (
          <div className="flex min-h-[250px] items-center justify-center">
            <p className="text-sm font-medium text-slate-500">
              {t("Loading articles...", "கட்டுரைகள் ஏற்றப்படுகின்றன...")}
            </p>
          </div>
        ) : blogPosts.length === 0 ? (
          <div className="flex min-h-[250px] flex-col items-center justify-center text-center">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-cyan-50">
              <Calendar size={28} className="text-cyan-700" />
            </div>

            <h2 className="text-xl font-bold text-slate-900">
              {t("No Articles Available", "கட்டுரைகள் எதுவும் இல்லை")}
            </h2>

            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              {t(
                "New articles will be published here soon. Please check back later.",
                "புதிய கட்டுரைகள் விரைவில் இங்கே வெளியிடப்படும். பின்னர் மீண்டும் பார்க்கவும்."
              )}
            </p>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {blogPosts.map((post) => (
              <article
                key={post.id}
                onClick={() => navigate(`/blogs/${post.id}`)}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-cyan-200 hover:shadow-xl"
              >
                <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                  {post.image && (
                    <img
                      src={post.image}
                      alt={post.titleEn}
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                  )}

                  <div className="absolute top-4 left-4 rounded-full bg-cyan-700 px-3 py-1 text-[10px] font-bold uppercase text-white shadow">
                    {t(post.categoryEn, post.categoryTa)}
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="mb-3 flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={13} className="text-cyan-700" />
                        {post.date
                          ? new Date(post.date).toLocaleDateString(
                              ta ? "ta-IN" : "en-IN",
                              {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              }
                            )
                          : ""}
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
                      <span>
                        {t("Read Full Article", "முழு கட்டுரையைப் படிக்க")}
                      </span>

                      <ArrowRight
                        size={14}
                        className="transition-transform group-hover:translate-x-1"
                      />
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
