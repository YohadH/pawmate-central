import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import BlogCard from "@/components/BlogCard";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import { getArticles } from "@/lib/cmsData";
import type { BlogArticle } from "@/data/blogArticles";
import { ArrowRight } from "lucide-react";

const BlogArticlePage = () => {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<BlogArticle | null>(null);
  const [related, setRelated] = useState<BlogArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getArticles().then((articles) => {
      const found = articles.find((a) => a.slug === slug) || null;
      setArticle(found);
      setRelated(articles.filter((a) => a.slug !== slug).slice(0, 3));
      setLoading(false);
    });
  }, [slug]);

  if (loading) return <Layout><div className="section-padding container-main text-center"><p className="text-muted-foreground">טוען...</p></div></Layout>;

  if (!article) {
    return (
      <Layout>
        <div className="section-padding container-main text-center">
          <h1 className="font-display font-bold text-2xl text-foreground mb-4">המאמר לא נמצא 🐾</h1>
          <Link to="/blog" className="text-leaf-text hover:underline font-display">חזרה לבלוג</Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead
        title={article.title}
        description={article.excerpt}
        canonical={`/blog/${article.slug}`}
        type="article"
        image={article.image}
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: article.title,
          description: article.excerpt,
          image: article.image,
          author: { "@type": "Person", name: article.author },
        }}
      />
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={article.image} alt={article.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/40 to-transparent" />
        </div>
        <div className="relative container-main section-padding min-h-[40vh] flex items-end pb-12">
          <ScrollReveal>
            <div className="max-w-2xl text-primary-foreground">
              <Link to="/blog" className="inline-flex items-center gap-1 text-sm opacity-80 hover:opacity-100 mb-4 font-display">
                <ArrowRight className="w-4 h-4" /> חזרה לבלוג
              </Link>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl leading-tight mb-3 drop-shadow-lg">{article.title}</h1>
              <div className="flex items-center gap-3 text-sm opacity-90">
                <span>{article.authorEmoji} נכתב על ידי {article.author}</span>
                <span>•</span>
                <span>⏱️ {article.readTime}</span>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="section-padding">
        <div className="container-main max-w-3xl">
          <ScrollReveal>
            <article className="space-y-6">
              {article.contentHtml ? (
                <div
                  className="prose prose-neutral max-w-none leading-relaxed text-foreground prose-headings:font-display prose-headings:text-foreground prose-p:text-muted-foreground prose-li:text-muted-foreground prose-strong:text-foreground prose-a:text-leaf-text"
                  dangerouslySetInnerHTML={{ __html: article.contentHtml }}
                />
              ) : article.content.map((block, i) => {
                if (block.startsWith("## ")) {
                  const [heading, ...rest] = block.split("\n");
                  return (
                    <div key={i}>
                      <h2 className="font-display font-bold text-xl sm:text-2xl text-foreground mt-8 mb-3">{heading.replace("## ", "")}</h2>
                      {rest.length > 0 && (
                        <div className="text-muted-foreground leading-relaxed whitespace-pre-line">
                          {rest.join("\n").split("**").map((part, j) =>
                            j % 2 === 1 ? <strong key={j} className="text-foreground">{part}</strong> : part
                          )}
                        </div>
                      )}
                    </div>
                  );
                }
                return <p key={i} className="text-muted-foreground leading-relaxed text-lg">{block}</p>;
              })}

              {article.checklistEnabled && article.checklistFileUrl && (
                <div className="rounded-2xl border border-accent/20 bg-accent/10 p-5">
                  <p className="mb-3 font-display text-lg font-semibold text-foreground">רוצים לקחת את זה איתכם?</p>
                  <Button asChild variant="cta">
                    <a href={article.checklistFileUrl} download target="_blank" rel="noreferrer">
                      {article.checklistLabel || "הורדת צ'קליסט"}
                    </a>
                  </Button>
                </div>
              )}
            </article>
          </ScrollReveal>
        </div>
      </section>

      {related.length > 0 && (
        <section className="section-padding bg-cream">
          <div className="container-main">
            <ScrollReveal>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-foreground text-center mb-8">עוד מאמרים שאולי תאהבו 🐾</h2>
            </ScrollReveal>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((a, i) => (
                <ScrollReveal key={a.slug} delay={i * 0.1}>
                  <BlogCard {...a} />
                </ScrollReveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </Layout>
  );
};

export default BlogArticlePage;
