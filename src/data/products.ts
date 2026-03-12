import productToys from "@/assets/product-toys.jpg";
import productFood from "@/assets/product-food.jpg";
import productGear from "@/assets/product-gear.jpg";

export interface ProductReview {
  author: string;
  emoji: string;
  text: string;
  rating: number;
}

export interface Product {
  image: string;
  title: string;
  description: string;
  price: string;
  slug: string;
  category: string;
  longDescription: string;
  features: string[];
  reviews: ProductReview[];
}

export const allProducts: Product[] = [
  {
    image: productToys, title: "סט צעצועים פרימיום", description: "רוקט אומר: אלה הצעצועים היחידים ששרדו את השיניים שלי! 💪", price: "₪89", slug: "premium-toys", category: "צעצועים",
    longDescription: "סט של 5 צעצועים עמידים במיוחד, עשויים מגומי טבעי באיכות גבוהה. מתאים לכלבים מכל הגדלים ומספק שעות של כיף ומשחק. כל צעצוע בסט מתוכנן לסוג משחק אחר — משיכה, לעיסה, אפורט ועוד.",
    features: ["גומי טבעי 100%", "5 צעצועים בסט", "עמידים במיוחד", "מתאים לכל הגדלים", "צבעים בטוחים ולא רעילים"],
    reviews: [
      { author: "רוקט", emoji: "🚀", text: "ניסיתי להרוס אותם שבוע שלם. נכשלתי. 10/10 מומלץ!", rating: 5 },
      { author: "סאמר", emoji: "🌞", text: "הכדור הכתום הוא האהוב עליי. אני מביאה אותו לטל כל ערב!", rating: 5 },
      { author: "מילו", emoji: "🐾", text: "הצעצוע הקטן מושלם בשבילי. גם אם אני קטן, אני יכול לשחק!", rating: 4 },
    ],
  },
  {
    image: productFood, title: "אוכל טבעי מובחר", description: "מילו ממליץ: גורם לי לכשכש בזנב כל ארוחה! 🍖", price: "₪149", slug: "natural-food", category: "מזון",
    longDescription: "אוכל יבש טבעי ללא חומרים משמרים, צבעים מלאכותיים או תוספות מיותרות. מכיל עוף חופש, ירקות טריים ודגנים מלאים. מתאים לכלבים בוגרים מכל הגזעים ותומך בעיכול בריא, פרווה בריאה ורמות אנרגיה מיטביות.",
    features: ["ללא חומרים משמרים", "עוף חופש כמרכיב ראשון", "דגנים מלאים", "תומך בעיכול בריא", "שק 10 ק״ג"],
    reviews: [
      { author: "מילו", emoji: "🐾", text: "ריקוד הזנב שלי לא משקר. האוכל הזה פשוט מעולה!", rating: 5 },
      { author: "סאמר", emoji: "🌞", text: "מאז שעברנו לאוכל הזה הפרווה שלי זורחת! טל מקבלת מחמאות עליי כל יום.", rating: 5 },
      { author: "רוקט", emoji: "🚀", text: "טעים, אבל נגמר מהר מדי. צריך שק גדול יותר!", rating: 4 },
    ],
  },
  {
    image: productGear, title: "קולר ורצועה מעור", description: "סאמר: עם הקולר הזה אני מרגישה כמו מלכת הפארק 👑", price: "₪199", slug: "leather-set", category: "ציוד",
    longDescription: "סט קולר ורצועה מעור אמיתי בעבודת יד. העור רך ונעים לכלב, ומתחזק עם הזמן. הרצועה באורך 1.5 מטר עם ידית מרופדת לנוחות מקסימלית. הקולר מגיע עם תג שם מתכתי בהתאמה אישית.",
    features: ["עור אמיתי בעבודת יד", "תג שם מתכתי", "ידית מרופדת", "רצועה 1.5 מטר", "5 מידות זמינות"],
    reviews: [
      { author: "סאמר", emoji: "🌞", text: "הקולר הכי יפה שהיה לי! כל הכלבים בפארק מסתכלים עליי בקנאה 👑", rating: 5 },
      { author: "מילו", emoji: "🐾", text: "העור רך ונעים. סוף סוף קולר שלא מגרד!", rating: 5 },
      { author: "רוקט", emoji: "🚀", text: "חזק מספיק בשבילי, וזה אומר הרבה. טל סוף סוף לא מפחדת שאשבור רצועה.", rating: 4 },
    ],
  },
  {
    image: productToys, title: "כדור גומי בלתי ניתן להשמדה", description: "רוקט ניסה. נכשל. הכדור ניצח! 🎾", price: "₪39", slug: "rubber-ball", category: "צעצועים",
    longDescription: "כדור גומי מחוזק במיוחד שנבנה לכלבים הכי חזקים ועקשנים. עשוי מגומי טבעי בצפיפות גבוהה, קופץ גבוה ובלתי ניתן להרס. מושלם למשחקי אפורט ולעיסה ממושכת.",
    features: ["גומי צפיפות גבוהה", "קפיצה גבוהה", "בלתי ניתן להשמדה", "קוטר 7 ס״מ", "צבעים זוהרים"],
    reviews: [
      { author: "רוקט", emoji: "🚀", text: "שיא ההרס שלי: 47 שניות לצעצוע פלוש. הכדור הזה? חודש ועדיין שלם. כבוד.", rating: 5 },
      { author: "סאמר", emoji: "🌞", text: "הכדור קופץ ממש גבוה! אני יכולה לשחק איתו שעות בפארק.", rating: 5 },
      { author: "מילו", emoji: "🐾", text: "קצת גדול בשבילי, אבל אני עדיין רודף אחריו. זה נחשב ספורט!", rating: 3 },
    ],
  },
  {
    image: productFood, title: "חטיפים טבעיים", description: "סאמר: בשביל האלה אני מוכנה לשבת, לתת יד, ולעוף! 🤤", price: "₪49", slug: "natural-treats", category: "מזון",
    longDescription: "חטיפי אילוף טבעיים עשויים מעוף מיובש בתהליך איטי ששומר על כל הערכים התזונתיים. קטנים מספיק לאימון, טעימים מספיק לתגמול. ללא סוכר, מלח או תוספות מיותרות.",
    features: ["עוף מיובש טבעי", "ללא סוכר ומלח", "מושלם לאילוף", "100 חטיפים באריזה", "נשמרים 6 חודשים"],
    reviews: [
      { author: "סאמר", emoji: "🌞", text: "בשביל החטיפים האלה אני מוכנה לעשות כל פקודה. כל. פקודה.", rating: 5 },
      { author: "רוקט", emoji: "🚀", text: "הם נגמרים מהר מדי. צריך אריזת ענק!", rating: 4 },
      { author: "מילו", emoji: "🐾", text: "הגודל מושלם בשבילי. ואני מקבל הרבה כי אני חמוד.", rating: 5 },
    ],
  },
  {
    image: productGear, title: "מיטת כלבים אורתופדית", description: "מילו: הגב שלי אומר תודה. חלומות מתוקים מובטחים 😴", price: "₪349", slug: "ortho-bed", category: "ציוד",
    longDescription: "מיטה אורתופדית עם מילוי מזרן זיכרון (Memory Foam) שנותן תמיכה מושלמת לגוף הכלב. הכיסוי ניתן להסרה וכביסה במכונה. בסיס נגד החלקה ודפנות מוגבהות לתחושת ביטחון.",
    features: ["Memory Foam איכותי", "כיסוי רחיץ", "בסיס נגד החלקה", "דפנות מוגבהות", "3 מידות זמינות"],
    reviews: [
      { author: "מילו", emoji: "🐾", text: "הגב שלי אומר תודה כל בוקר. חלומות על חטיפים מעולם לא היו כל כך נוחים!", rating: 5 },
      { author: "סאמר", emoji: "🌞", text: "רכה, נעימה, וגדולה מספיק בשבילי! אני לא מוכנה לקום ממנה.", rating: 5 },
      { author: "רוקט", emoji: "🚀", text: "אחרי יום של ריצות, המיטה הזו היא גן עדן. גם אם אני לא מודה בזה.", rating: 4 },
    ],
  },
  {
    image: productToys, title: "ספר צביעה - הכלב שלי ואני", description: "מתנה מושלמת לילדים שאוהבים כלבים! 🎨", price: "₪59", slug: "coloring-book", category: "מתנות",
    longDescription: "ספר צביעה מקסים עם 40 איורים מקוריים של כלבים במצבים יומיומיים — טיולים, משחקים, שינה ועוד. מושלם לילדים בגילאי 3-10 ולכל מי שאוהב כלבים. נייר עבה ואיכותי שמתאים לצבעי פנדה, טושים ואקוורל.",
    features: ["40 איורים מקוריים", "נייר עבה ואיכותי", "מתאים לגילאי 3-10", "גודל A4", "מתנה מושלמת"],
    reviews: [
      { author: "סאמר", emoji: "🌞", text: "הילדים בשכונה צבעו אותי בוורוד. אני לא בטוחה איך להרגיש לגבי זה.", rating: 4 },
      { author: "רוקט", emoji: "🚀", text: "יש דף עם כלב שרודף כדור. זה ממש אני! רק שאני יותר יפה במציאות.", rating: 4 },
      { author: "מילו", emoji: "🐾", text: "ניסיתי לאכול את הספר. טל לא הייתה מרוצה. אבל הציורים יפים!", rating: 3 },
    ],
  },
  {
    image: productGear, title: "שמיכת כלב חורפית", description: "מילו: סוף סוף משהו חם כמוני 🧣", price: "₪129", slug: "winter-blanket", category: "ציוד",
    longDescription: "שמיכה חורפית רכה ומפנקת מפליז דו-שכבתי. שומרת על חום גם בלילות הכי קרים. קלת משקל ונוחה לנשיאה — מושלמת לבית, לרכב ולטיולים. ניתנת לכביסה במכונה.",
    features: ["פליז דו-שכבתי", "קלת משקל", "ניתנת לכביסה", "גודל 100x80 ס״מ", "3 צבעים לבחירה"],
    reviews: [
      { author: "מילו", emoji: "🐾", text: "אני עוטף את עצמי כמו בוריטו כלבי. זה השיא של החורף!", rating: 5 },
      { author: "סאמר", emoji: "🌞", text: "רכה מאוד! אני אוהבת לישון עליה אחרי טיול ארוך.", rating: 5 },
      { author: "רוקט", emoji: "🚀", text: "חם, נעים, ולא הצלחתי לקרוע. ניצחון כפול!", rating: 4 },
    ],
  },
  {
    image: productFood, title: "תוסף תזונה לפרווה בריאה", description: "סאמר: הפרווה שלי עכשיו כמו בפרסומת שמפו! ✨", price: "₪79", slug: "fur-supplement", category: "מזון",
    longDescription: "תוסף תזונה יומי עם אומגה 3, 6 ו-9 מתוסף ביוטין וויטמין E. תומך בפרווה בריאה וזורחת, עור בריא ומערכת חיסון חזקה. בטעם סלמון שכלבים אוהבים. 60 כמוסות רכות באריזה.",
    features: ["אומגה 3, 6 ו-9", "ביוטין וויטמין E", "בטעם סלמון", "60 כמוסות באריזה", "מספיק לחודשיים"],
    reviews: [
      { author: "סאמר", emoji: "🌞", text: "הפרווה שלי עכשיו כל כך רכה שאנשים עוצרים ברחוב לחטוף ליטוף!", rating: 5 },
      { author: "מילו", emoji: "🐾", text: "טעם של סלמון? כן בבקשה! הפרווה שלי מבריקה כמו יהלום.", rating: 5 },
      { author: "רוקט", emoji: "🚀", text: "אני לא יודע מה ביוטין אבל הטעם טוב אז אני בעד.", rating: 4 },
    ],
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return allProducts.find((p) => p.slug === slug);
}

export function getRelatedProducts(slug: string, count = 3): Product[] {
  const product = getProductBySlug(slug);
  if (!product) return allProducts.slice(0, count);
  // Prefer same category, then others
  const sameCategory = allProducts.filter((p) => p.slug !== slug && p.category === product.category);
  const others = allProducts.filter((p) => p.slug !== slug && p.category !== product.category);
  return [...sameCategory, ...others].slice(0, count);
}
