import Layout from "@/components/Layout";
import ServiceCard from "@/components/ServiceCard";
import ScrollReveal from "@/components/ScrollReveal";
import { useState } from "react";

type ProfessionType = {
  label: string;
  filterBy: "region" | "city";
};

const professions: ProfessionType[] = [
  { label: "מאלף כלבים", filterBy: "region" },
  { label: "פנסיון / מלון כלבים", filterBy: "region" },
  { label: "צלם חיות מחמד", filterBy: "region" },
  { label: "דוג ווקר", filterBy: "city" },
  { label: "מטפח כלבים", filterBy: "city" },
  { label: "וטרינר", filterBy: "city" },
  { label: "מוסד לימודי", filterBy: "region" },
];

const regions = ["מרכז", "צפון", "דרום", "שרון", "ירושלים"];
const cities = ["תל אביב", "חיפה", "ירושלים", "באר שבע", "רמת גן", "פתח תקווה", "הרצליה"];

const sampleProviders = [
  { name: "דני המאלף", profession: "מאלף כלבים", location: "מרכז", phone: "050-1234567", whatsapp: "972501234567", description: "מאלף מוסמך עם 10 שנות ניסיון. מתמחה באילוף גורים ובתיקון בעיות התנהגות." },
  { name: "פנסיון גן עדן", profession: "פנסיון / מלון כלבים", location: "צפון", phone: "052-9876543", whatsapp: "972529876543", description: "פנסיון בוטיק עם שטחי דשא ירוקים, בריכת שחייה לכלבים ומצלמות 24/7." },
  { name: "ד״ר שרה וטרינרית", profession: "וטרינר", location: "תל אביב", phone: "03-5551234", whatsapp: "97235551234", description: "מרפאה וטרינרית מקצועית עם ציוד מתקדם. פתוח גם בשבת לשעות חירום." },
  { name: "מיכל הדוג ווקרית", profession: "דוג ווקר", location: "רמת גן", phone: "054-7778899", description: "טיולים יומיים בקבוצות קטנות. אוהבת כלבים מעל הכל!" },
  { name: "ספא לכלבים - ברבי", profession: "מטפח כלבים", location: "הרצליה", phone: "050-3334455", whatsapp: "972503334455", description: "טיפוח מקצועי, רחצה, תספורת וציפורניים. הכלב שלכם ייצא כמו כוכב!" },
  { name: "לימודי אילוף - בית הכלב", profession: "מוסד לימודי", location: "מרכז", phone: "09-8887766", description: "קורסים מוסמכים לאילוף כלבים, לימודי וטרינריה וטיפול בעזרת בעלי חיים." },
  { name: "יוסי הצלם", profession: "צלם חיות מחמד", location: "שרון", phone: "052-1112233", whatsapp: "972521112233", description: "צילומי חיות מחמד מקצועיים בסטודיו ובטבע. מומחה בלתפוס את הרגע!" },
];

const ServicesPage = () => {
  const [selectedProfession, setSelectedProfession] = useState<string>("");
  const [selectedLocation, setSelectedLocation] = useState<string>("");

  const currentProf = professions.find((p) => p.label === selectedProfession);
  const locationOptions = currentProf?.filterBy === "city" ? cities : regions;

  const filtered = sampleProviders.filter((p) => {
    if (selectedProfession && p.profession !== selectedProfession) return false;
    if (selectedLocation && p.location !== selectedLocation) return false;
    return true;
  });

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main">
          <ScrollReveal>
            <div className="text-center mb-10">
              <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2">מדריך השירותים 🔍</h1>
              <p className="text-muted-foreground">מצאו את אנשי המקצוע הטובים ביותר לכלב שלכם</p>
            </div>

            <div className="bg-card rounded-xl p-6 border border-border shadow-sm mb-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-2">מקצוע</label>
                  <select
                    value={selectedProfession}
                    onChange={(e) => { setSelectedProfession(e.target.value); setSelectedLocation(""); }}
                    className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">הכל</option>
                    {professions.map((p) => (
                      <option key={p.label} value={p.label}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-display font-medium text-foreground mb-2">
                    {currentProf?.filterBy === "city" ? "עיר" : "אזור"}
                  </label>
                  <select
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-border bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">הכל</option>
                    {locationOptions.map((loc) => (
                      <option key={loc} value={loc}>{loc}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((provider, i) => (
              <ScrollReveal key={provider.name} delay={i * 0.08}>
                <ServiceCard {...provider} />
              </ScrollReveal>
            ))}
          </div>

          {filtered.length === 0 && (
            <ScrollReveal>
              <div className="text-center py-12">
                <p className="text-muted-foreground font-display text-lg">🐾 לא נמצאו תוצאות. נסו לשנות את הסינון.</p>
              </div>
            </ScrollReveal>
          )}
        </div>
      </section>
    </Layout>
  );
};

export default ServicesPage;
