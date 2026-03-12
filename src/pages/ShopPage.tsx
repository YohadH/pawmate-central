import Layout from "@/components/Layout";
import ProductCard from "@/components/ProductCard";
import ScrollReveal from "@/components/ScrollReveal";
import productToys from "@/assets/product-toys.jpg";
import productFood from "@/assets/product-food.jpg";
import productGear from "@/assets/product-gear.jpg";
import { useState } from "react";

const categories = ["הכל", "צעצועים", "מזון", "ציוד", "מתנות"];

const allProducts = [
  { image: productToys, title: "סט צעצועים פרימיום", description: "רוקט אומר: אלה הצעצועים היחידים ששרדו את השיניים שלי! 💪", price: "₪89", slug: "premium-toys", category: "צעצועים" },
  { image: productFood, title: "אוכל טבעי מובחר", description: "מילו ממליץ: גורם לי לכשכש בזנב כל ארוחה! 🍖", price: "₪149", slug: "natural-food", category: "מזון" },
  { image: productGear, title: "קולר ורצועה מעור", description: "סאמר: עם הקולר הזה אני מלכת הפארק 👑", price: "₪199", slug: "leather-set", category: "ציוד" },
  { image: productToys, title: "כדור גומי בלתי ניתן להשמדה", description: "רוקט ניסה. נכשל. הכדור ניצח! 🎾", price: "₪39", slug: "rubber-ball", category: "צעצועים" },
  { image: productFood, title: "חטיפים טבעיים", description: "סאמר: בשביל האלה אני מוכנה לשבת, לתת יד, ולעוף! 🤤", price: "₪49", slug: "natural-treats", category: "מזון" },
  { image: productGear, title: "מיטת כלבים אורתופדית", description: "מילו: הגב שלי אומר תודה. חלומות מתוקים מובטחים 😴", price: "₪349", slug: "ortho-bed", category: "ציוד" },
  { image: productToys, title: "ספר צביעה - הכלב שלי וא", description: "מתנה מושלמת לילדים שאוהבים כלבים! 🎨", price: "₪59", slug: "coloring-book", category: "מתנות" },
  { image: productGear, title: "שמיכת כלב חורפית", description: "מילו: סוף סוף משהו חם כמוני 🧣", price: "₪129", slug: "winter-blanket", category: "ציוד" },
  { image: productFood, title: "תוסף תזונה לפרווה בריאה", description: "סאמר: הפרווה שלי עכשיו כמו בפרסומת שמפו! ✨", price: "₪79", slug: "fur-supplement", category: "מזון" },
];

const ShopPage = () => {
  const [activeCategory, setActiveCategory] = useState("הכל");

  const filtered = activeCategory === "הכל"
    ? allProducts
    : allProducts.filter((p) => p.category === activeCategory);

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main">
          <ScrollReveal>
            <div className="text-center mb-10">
              <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2">החנות של PAWMATE 🛒</h1>
              <p className="text-muted-foreground">מוצרים שנבחרו בקפידה על ידי הכלבים שלנו</p>
            </div>

            <div className="flex flex-wrap justify-center gap-2 mb-8">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-full text-sm font-display font-medium transition-colors ${
                    activeCategory === cat
                      ? "bg-primary text-primary-foreground"
                      : "bg-card text-foreground border border-border hover:bg-muted"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((product, i) => (
              <ScrollReveal key={product.slug} delay={i * 0.06}>
                <ProductCard {...product} />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default ShopPage;
