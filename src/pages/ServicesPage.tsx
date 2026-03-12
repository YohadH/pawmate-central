import Layout from "@/components/Layout";
import ServiceCard from "@/components/ServiceCard";
import ScrollReveal from "@/components/ScrollReveal";
import EditableText from "@/components/EditableText";
import { useState, useEffect } from "react";
import { getServices, type ServiceProvider } from "@/lib/cmsData";
import servicesHero from "@/assets/services-hero.jpg";

const professions = [
  { label: "מאלף כלבים", filterBy: "region" as const },
  { label: "פנסיון / מלון כלבים", filterBy: "region" as const },
  { label: "צלם חיות מחמד", filterBy: "region" as const },
  { label: "דוג ווקר", filterBy: "city" as const },
  { label: "מטפח כלבים", filterBy: "city" as const },
  { label: "וטרינר", filterBy: "city" as const },
  { label: "מוסד לימודי", filterBy: "region" as const },
];

const regions = ["מרכז", "צפון", "דרום", "שרון", "ירושלים"];
const cities = ["תל אביב", "חיפה", "ירושלים", "באר שבע", "רמת גן", "פתח תקווה", "הרצליה"];

const ServicesPage = () => {
  const [selectedProfession, setSelectedProfession] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [providers, setProviders] = useState<ServiceProvider[]>([]);

  useEffect(() => { getServices().then(setProviders); }, []);

  const currentProf = professions.find((p) => p.label === selectedProfession);
  const locationOptions = currentProf?.filterBy === "city" ? cities : regions;

  const filtered = providers.filter((p) => {
    if (selectedProfession && p.profession !== selectedProfession) return false;
    if (selectedLocation && p.location !== selectedLocation) return false;
    return true;
  });

  return (
    <Layout>
      {/* Hero Banner */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={servicesHero} alt="שירותים לכלבים" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-l from-foreground/70 via-foreground/40 to-transparent" />
        </div>
        <div className="relative container-main section-padding min-h-[30vh] flex items-center">
          <ScrollReveal direction="right">
            <div className="max-w-lg text-primary-foreground">
              <EditableText
                contentKey="services_page_title"
                fallback="מדריך השירותים 🔍"
                as="h1"
                className="font-display font-bold text-3xl sm:text-4xl leading-tight mb-3 drop-shadow-lg"
              />
              <EditableText
                contentKey="services_page_subtitle"
                fallback="מצאו את אנשי המקצוע הטובים ביותר לכלב שלכם"
                as="p"
                className="text-lg opacity-90 drop-shadow-md"
              />
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section className="section-padding">
        <div className="container-main">
          <ScrollReveal>
            <div className="bg-card rounded-xl p-6 border border-border shadow-sm mb-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-2">מקצוע</label>
                  <select value={selectedProfession} onChange={(e) => { setSelectedProfession(e.target.value); setSelectedLocation(""); }} className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring">
                    <option value="">הכל</option>
                    {professions.map((p) => <option key={p.label} value={p.label}>{p.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-2">{currentProf?.filterBy === "city" ? "עיר" : "אזור"}</label>
                  <select value={selectedLocation} onChange={(e) => setSelectedLocation(e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring">
                    <option value="">הכל</option>
                    {locationOptions.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((provider, i) => (
              <ScrollReveal key={provider.id} delay={i * 0.08}>
                <ServiceCard {...provider} />
              </ScrollReveal>
            ))}
          </div>

          {filtered.length === 0 && (
            <ScrollReveal>
              <div className="text-center py-12">
                <EditableText
                  contentKey="services_empty_state"
                  fallback="🐾 לא נמצאו תוצאות. נסו לשנות את הסינון."
                  as="p"
                  className="text-muted-foreground font-display text-lg"
                />
              </div>
            </ScrollReveal>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default ServicesPage;
