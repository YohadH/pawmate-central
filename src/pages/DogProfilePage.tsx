import Layout from "@/components/Layout";
import SEOHead from "@/components/SEOHead";
import ScrollReveal from "@/components/ScrollReveal";
import { Dog } from "lucide-react";
import { useCMS } from "@/contexts/CMSContext";
import EditableText from "@/components/EditableText";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";
import MatchingWizard from "@/components/MatchingWizard/MatchingWizard";

const DogProfilePage = () => {
  // Subscribe to the CMS so EditableText still works inside this page.
  useCMS();

  return (
    <Layout>
      <SEOHead
        title="שאלון התאמה לכלב"
        description="4 שלבים קצרים על הכלב: התנהגות ליד כלבים ואנשים, תגובתיות, חרדה, אנרגיה וגיל. PawMate מציגה נותני שירות שמתאימים לו, בעדיפות לעיר ולאזור שלכם."
        canonical="/dog-profile"
      />
      <PageZoneRenderer pageId="dog_profile" zone="before" />
      <section className="px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8">
        <div className="container-main max-w-3xl">
          <ScrollReveal>
            <div className="mb-7 text-center sm:mb-9">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-leaf-soft">
                <Dog className="h-7 w-7 text-leaf-text" aria-hidden="true" />
              </div>
              <EditableText
                contentKey="dog_page_title"
                fallback="בואו נכיר את הכלב שלכם 🐕"
                as="h1"
                className="mb-2 font-display text-[1.75rem] font-bold leading-tight text-foreground sm:text-4xl"
              />
              <EditableText
                contentKey="dog_page_subtitle"
                fallback="4 שלבים קצרים, ואנחנו מוצאים לכם את הספק שמתאים בדיוק לכלב שלכם"
                as="p"
                className="mx-auto max-w-xl text-base leading-7 text-muted-foreground sm:text-lg"
              />
            </div>
          </ScrollReveal>

          <ScrollReveal>
            <MatchingWizard />
          </ScrollReveal>
        </div>
      </section>
      <PageZoneRenderer pageId="dog_profile" zone="after" />
    </Layout>
  );
};

export default DogProfilePage;
