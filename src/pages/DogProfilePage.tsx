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
      <section className="section-padding">
        <div className="container-main max-w-3xl">
          <ScrollReveal>
            <div className="text-center mb-10">
              <div className="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Dog className="w-10 h-10 text-leaf-text" />
              </div>
              <EditableText
                contentKey="dog_page_title"
                fallback="בואו נכיר את הכלב שלכם 🐕"
                as="h1"
                className="font-display font-bold text-3xl text-foreground mb-2"
              />
              <EditableText
                contentKey="dog_page_subtitle"
                fallback="4 שלבים קצרים, ואנחנו מוצאים לכם את הספק שמתאים בדיוק לכלב שלכם"
                as="p"
                className="text-muted-foreground"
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
