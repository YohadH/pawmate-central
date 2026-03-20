import { useMemo } from "react";
import { useParams } from "react-router-dom";

import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import { GenericBlocksRenderer } from "@/components/page-builder/GenericBlocksRenderer";
import { useCMS } from "@/contexts/CMSContext";
import { CUSTOM_PAGES_KEY, normalizeCustomPages } from "@/lib/universalBlocks";

const CustomPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { getContent } = useCMS();

  const page = useMemo(() => {
    const pages = normalizeCustomPages(getContent(CUSTOM_PAGES_KEY, null));
    return pages.find((entry) => entry.slug === slug) ?? null;
  }, [getContent, slug]);

  if (!page) {
    return (
      <Layout>
        <section className="section-padding">
          <div className="container-main text-center">
            <h1 className="font-display text-3xl font-bold text-foreground">Page not found</h1>
          </div>
        </section>
      </Layout>
    );
  }

  return (
    <Layout>
      <SEOHead title={page.seoTitle || page.title} description={page.seoDescription || page.description} canonical={`/pages/${page.slug}`} />
      <section className="section-padding">
        <GenericBlocksRenderer blocks={page.blocks} />
      </section>
    </Layout>
  );
};

export default CustomPage;
