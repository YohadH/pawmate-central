import { Link } from "react-router-dom";
import Layout from "@/components/Layout";
import ProductCard from "@/components/ProductCard";
import BlogCard from "@/components/BlogCard";
import { Button } from "@/components/ui/button";
import heroImg from "@/assets/hero-summer.jpg";
import blogSummer from "@/assets/blog-summer.jpg";
import blogRocket from "@/assets/blog-rocket.jpg";
import blogMilo from "@/assets/blog-milo.jpg";
import productToys from "@/assets/product-toys.jpg";
import productFood from "@/assets/product-food.jpg";
import productGear from "@/assets/product-gear.jpg";
import { Search } from "lucide-react";

const Index = () => {
  return (
    <Layout>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src={heroImg} alt="Summer the dog" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-l from-foreground/70 via-foreground/40 to-transparent" />
        </div>
        <div className="relative container-main section-padding min-h-[70vh] flex items-center">
          <div className="max-w-lg text-primary-foreground">
            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-tight mb-4 drop-shadow-lg">
              PAWMATE
            </h1>
            <p className="text-xl sm:text-2xl font-display font-medium mb-2 drop-shadow-md">
              בשבילם, בשבילכם, במקום אחד.
            </p>
            <p className="text-base sm:text-lg opacity-90 mb-8 leading-relaxed">
              הבית של כל מה שבעלי כלבים צריכים — מוצרים, שירותים, ידע וקהילה.
            </p>
            <Button variant="cta" size="lg" asChild>
              <Link to="/shop">🐾 לגלות את העולם הכלבי</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Blog Section */}
      <section className="section-padding bg-cream">
        <div className="container-main">
          <div className="text-center mb-10">
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2">הבלוג של סאמר 🐕</h2>
            <p className="text-muted-foreground">טיפים, סיפורים ועצות מהכלבה הכי חכמה בשכונה</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <BlogCard
              image={blogSummer}
              title="5 טיולים שכל כלב חייב לעשות"
              excerpt="היי! זו אני, סאמר. הכנתי לכם רשימה של המקומות הכי שווים לטייל עם הכלב שלכם. מבטיחה שתהנו!"
              slug="best-walks"
              readTime="5 דקות קריאה"
            />
            <BlogCard
              image={blogRocket}
              title="איך לבחור צעצוע שישרוד יותר מ-5 דקות"
              excerpt="רוקט פה! 🚀 אני מומחה בהרס צעצועים, אז תנו לי לעזור לכם לבחור את הנכון."
              slug="toy-guide"
              readTime="4 דקות קריאה"
            />
            <BlogCard
              image={blogMilo}
              title="המדריך המלא לטיפוח הכלב"
              excerpt="מילו כאן 🐾 בואו נדבר על מה שבאמת חשוב — איך להיראות טוב ולהריח עוד יותר טוב!"
              slug="grooming-guide"
              readTime="6 דקות קריאה"
            />
          </div>
        </div>
      </section>

      {/* Featured Shop */}
      <section className="section-padding">
        <div className="container-main">
          <div className="text-center mb-10">
            <h2 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2">החנות שלנו 🛒</h2>
            <p className="text-muted-foreground">מוצרים נבחרים שכל כלב (ובעליו) יאהבו</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <ProductCard
              image={productToys}
              title="סט צעצועים פרימיום"
              description="הי, סאמר פה! הצעצועים האלה שורדים אפילו את רוקט, וזה אומר הרבה! 🎾"
              price="₪89"
              slug="premium-toys"
            />
            <ProductCard
              image={productFood}
              title="אוכל טבעי מובחר"
              description="מילו ממליץ! האוכל הזה גורם לי לעשות את ריקוד הזנב המפורסם שלי 💃"
              price="₪149"
              slug="natural-food"
            />
            <ProductCard
              image={productGear}
              title="קולר ורצועה מעור"
              description="סאמר אומרת: עם הקולר הזה אני מרגישה כמו מלכת הפארק! 👑"
              price="₪199"
              slug="leather-set"
            />
          </div>
          <div className="text-center mt-8">
            <Button variant="warm" size="lg" asChild>
              <Link to="/shop">לכל המוצרים →</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Service Finder */}
      <section className="section-padding bg-sage/20">
        <div className="container-main text-center">
          <h2 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2">מחפשים איש מקצוע? 🔍</h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            מאלפים, וטרינרים, פנסיונים, מטפחים ועוד — הכל במקום אחד
          </p>
          <div className="max-w-md mx-auto mb-6">
            <div className="flex items-center bg-card rounded-xl border border-border overflow-hidden shadow-sm">
              <input
                type="text"
                placeholder="חפשו שירות או מקצוע..."
                className="flex-1 px-4 py-3 bg-transparent text-foreground placeholder:text-muted-foreground text-sm outline-none"
              />
              <div className="px-3">
                <Search className="w-5 h-5 text-muted-foreground" />
              </div>
            </div>
          </div>
          <Button variant="cta" size="lg" asChild>
            <Link to="/services">מצא מאלף / פנסיון / וטרינר קרוב 🐾</Link>
          </Button>
        </div>
      </section>

      {/* Community Statement */}
      <section className="section-padding">
        <div className="container-main text-center">
          <div className="bg-card rounded-2xl p-8 sm:p-12 border border-border shadow-sm">
            <p className="font-display font-bold text-2xl sm:text-3xl text-foreground mb-4">
              🐾 נבחנו כבר מעל 500 כלבים ומצאו חבר לחיים
            </p>
            <p className="text-muted-foreground max-w-lg mx-auto">
              הקהילה שלנו גדלה כל יום. הצטרפו למאות בעלי כלבים שכבר מצאו את הכל במקום אחד.
            </p>
          </div>
        </div>
      </section>

      {/* Ad Space */}
      <section className="section-padding bg-muted">
        <div className="container-main text-center">
          <div className="border-2 border-dashed border-border rounded-xl p-8">
            <p className="text-muted-foreground font-display font-medium">📢 מקום לפרסום שותפים</p>
            <p className="text-sm text-muted-foreground mt-1">
              <Link to="/contact" className="text-accent hover:underline">צרו קשר</Link> לפרטים על שיתופי פעולה
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Index;
