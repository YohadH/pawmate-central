import Layout from "@/components/Layout";
import BlogCard from "@/components/BlogCard";
import blogSummer from "@/assets/blog-summer.jpg";
import blogRocket from "@/assets/blog-rocket.jpg";
import blogMilo from "@/assets/blog-milo.jpg";

const articles = [
  {
    image: blogSummer,
    title: "5 טיולים שכל כלב חייב לעשות",
    excerpt: "היי! זו אני, סאמר. הכנתי לכם רשימה של המקומות הכי שווים לטייל עם הכלב שלכם. מבטיחה שלא תתאכזבו!",
    slug: "best-walks",
    readTime: "5 דקות קריאה",
  },
  {
    image: blogRocket,
    title: "איך לבחור צעצוע שישרוד יותר מ-5 דקות",
    excerpt: "רוקט פה! 🚀 אני מומחה בלתי מעורער בהרס צעצועים. אז תנו לי לחסוך לכם כסף ולעזור לבחור נכון.",
    slug: "toy-guide",
    readTime: "4 דקות קריאה",
  },
  {
    image: blogMilo,
    title: "המדריך המלא לטיפוח הכלב",
    excerpt: "מילו כאן 🐾 אני הכלב הכי מטופח בשכונה ויש לי כמה סודות לשתף.",
    slug: "grooming-guide",
    readTime: "6 דקות קריאה",
  },
  {
    image: blogSummer,
    title: "מה הכלב שלכם באמת חושב עליכם",
    excerpt: "סאמר חושפת את האמת! ספויילר: אנחנו אוהבים אתכם גם כשאתם שוכחים את החטיפים 🤫",
    slug: "dog-thoughts",
    readTime: "3 דקות קריאה",
  },
  {
    image: blogRocket,
    title: "אילוף בסיסי — המדריך של רוקט",
    excerpt: "אם אני הצלחתי לשבת כשאומרים לי, כל כלב יכול! כנראה. אולי. תלוי אם יש חטיף 🦴",
    slug: "basic-training",
    readTime: "7 דקות קריאה",
  },
  {
    image: blogMilo,
    title: "מילו עונה: שאלות נפוצות על תזונת כלבים",
    excerpt: "שאלתם, מילו ענה! כל מה שרציתם לדעת על מה לתת לכלב לאכול (ומה ממש לא) 🍕❌",
    slug: "nutrition-faq",
    readTime: "5 דקות קריאה",
  },
];

const BlogPage = () => {
  return (
    <Layout>
      <section className="section-padding">
        <div className="container-main">
          <div className="text-center mb-10">
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-foreground mb-2">הבלוג של סאמר 🐕</h1>
            <p className="text-muted-foreground">מאמרים, טיפים וסיפורים — הכל מנקודת המבט הכלבית</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((article) => (
              <BlogCard key={article.slug} {...article} />
            ))}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default BlogPage;
