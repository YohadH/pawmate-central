import Layout from "@/components/Layout";
import BlogCard from "@/components/BlogCard";
import ScrollReveal from "@/components/ScrollReveal";
import { useState, useEffect } from "react";
import { getArticles } from "@/lib/cmsData";
import type { BlogArticle } from "@/data/blogArticles";

const BlogPage = () => {
  const [articles, setArticles] = useState<BlogArticle[]>([]);

  useEffect(() => { getArticles().then(setArticles); }, []);

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main">
          <ScrollReveal>
            <div className="text-center mb-10">
              <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2">הבלוג של סאמר 🐕</h1>
              <p className="text-muted-foreground">מאמרים, טיפים וסיפורים — הכל מנקודת המבט הכלבית</p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article, i) => (
              <ScrollReveal key={article.slug} delay={i * 0.08}>
                <BlogCard {...article} />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default BlogPage;
