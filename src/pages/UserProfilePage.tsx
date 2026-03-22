import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import ScrollReveal from "@/components/ScrollReveal";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  User, Save, PawPrint, ShoppingBag, Package, Pencil, Plus,
  Truck, Clock, CheckCircle2, Dog, LogOut,
} from "lucide-react";
import {
  getUserProfile, saveUserProfile, createUserProfile,
  getOrders,
  type UserProfile, type Order,
} from "@/lib/userData";
import {
  getDogProfiles, getBehaviorTags, getProviders, getCategories,
  type DogProfile, type BehaviorTag, type MarketplaceProvider, type ServiceCategory,
} from "@/lib/marketplaceData";
import { useAuth } from "@/contexts/AuthContext";
import { useWishlist } from "@/contexts/WishlistContext";
import { useCMS } from "@/contexts/CMSContext";
import EditableText from "@/components/EditableText";
import { PageZoneRenderer } from "@/components/page-builder/PageZoneRenderer";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring";
const labelCls = "block text-sm font-display font-medium text-foreground mb-1";

const sizeLabels: Record<string, string> = {
  small: "קטן", medium: "בינוני", large: "גדול", giant: "ענק",
};

const statusLabels: Record<string, { label: string; icon: typeof Clock; color: string }> = {
  pending: { label: "ממתין", icon: Clock, color: "text-muted-foreground" },
  processing: { label: "בטיפול", icon: Package, color: "text-accent" },
  shipped: { label: "נשלח", icon: Truck, color: "text-blue-500" },
  delivered: { label: "נמסר", icon: CheckCircle2, color: "text-green-600" },
};

interface UserProfilePageProps {
  initialTab?: "profile" | "dogs" | "orders" | "wishlist";
}

const UserProfilePage = ({ initialTab = "profile" }: UserProfilePageProps) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { wishlist, toggleWishlist } = useWishlist();
  const { getContent } = useCMS();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [dogs, setDogs] = useState<DogProfile[]>([]);
  const [behaviorTags, setBehaviorTags] = useState<BehaviorTag[]>([]);
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [draft, setDraft] = useState({ name: "", email: "", phone: "", city: "" });
  const [activeTab, setActiveTab] = useState<"profile" | "dogs" | "orders" | "wishlist">(initialTab);

  useEffect(() => {
    if (location.pathname === "/favorites") {
      setActiveTab("wishlist");
      return;
    }
    setActiveTab(initialTab);
  }, [initialTab, location.pathname]);

  useEffect(() => {
    if (!user) { navigate("/login", { replace: true }); return; }
    Promise.all([getUserProfile(), getOrders(), getDogProfiles(), getBehaviorTags(), getProviders(), getCategories()]).then(
      ([p, o, d, b, prov, cat]) => {
        setProfile(p);
        setOrders(o);
        setDogs(d);
        setBehaviorTags(b);
        setProviders(prov);
        setCategories(cat);
        if (p) setDraft({ name: p.name, email: p.email, phone: p.phone, city: p.city });
      }
    );
  }, [user, navigate]);

  const saveProfile = async () => {
    if (!draft.name) { toast.error("שם הוא שדה חובה"); return; }
    if (profile) {
      const updated = { ...profile, ...draft };
      await saveUserProfile(updated);
      setProfile(updated);
    } else {
      const newProfile = await createUserProfile(draft);
      setProfile(newProfile);
    }
    setEditingProfile(false);
    toast.success("הפרופיל נשמר! 🐾");
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
    toast.success("התנתקת בהצלחה");
  };

  const wishlistedProviders = providers.filter((p) => wishlist.includes(p.id));

  const tabs = [
    { id: "profile" as const, label: getContent("profile_tab_profile", "פרופיל"), icon: User },
    { id: "dogs" as const, label: getContent("profile_tab_dogs", "הכלבים שלי"), icon: Dog, count: dogs.length },
    { id: "wishlist" as const, label: getContent("profile_tab_wishlist", "מועדפים"), icon: PawPrint, count: wishlistedProviders.length },
    { id: "orders" as const, label: getContent("profile_tab_orders", "הזמנות"), icon: ShoppingBag, count: orders.length },
  ];

  if (!user) return null;

  return (
    <Layout>
      <PageZoneRenderer pageId="profile" zone="before" />
      <section className="section-padding">
        <div className="container-main max-w-4xl">
          {/* Header */}
          <ScrollReveal>
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-accent/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <User className="w-10 h-10 text-accent" />
              </div>
              <h1 className="font-display font-bold text-3xl text-foreground">
                {profile ? `שלום, ${profile.name}! 👋` : `שלום, ${user.username}! 👋`}
              </h1>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="mt-2 gap-1.5 text-muted-foreground">
                <LogOut className="w-4 h-4" />
                <EditableText contentKey="profile_logout_text" fallback="התנתקות" as="span" />
              </Button>
            </div>
          </ScrollReveal>

          {/* Tabs */}
          <ScrollReveal>
            <div className="flex gap-1 bg-card rounded-xl border border-border p-1 mb-8 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap px-3 ${
                      activeTab === tab.id
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.label}
                    {tab.count !== undefined && tab.count > 0 && (
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                        activeTab === tab.id ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                      }`}>
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </ScrollReveal>

          {/* Profile Tab */}
          {activeTab === "profile" && (
            <ScrollReveal>
              <div className="bg-card rounded-xl border border-border p-6">
                {!profile && !editingProfile ? (
                  <div className="text-center py-8">
                    <User className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                    <EditableText contentKey="profile_empty_profile" fallback="עדיין לא יצרתם פרופיל" as="p" className="text-muted-foreground mb-4" />
                    <Button variant="cta" onClick={() => setEditingProfile(true)} className="gap-2">
                      <Plus className="w-4 h-4" />
                      <EditableText contentKey="profile_create_btn" fallback="יצירת פרופיל" as="span" />
                    </Button>
                  </div>
                ) : editingProfile || !profile ? (
                  <div className="space-y-4">
                    <h2 className="font-display font-semibold text-xl text-foreground">
                      {profile ? "✏️ עריכת פרופיל" : "👤 יצירת פרופיל"}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>שם מלא *</label>
                        <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputCls} placeholder="השם שלכם" />
                      </div>
                      <div>
                        <label className={labelCls}>אימייל</label>
                        <input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} className={inputCls} placeholder="email@example.com" dir="ltr" />
                      </div>
                      <div>
                        <label className={labelCls}>טלפון</label>
                        <input value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} className={inputCls} placeholder="050-1234567" dir="ltr" />
                      </div>
                      <div>
                        <label className={labelCls}>עיר</label>
                        <input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className={inputCls} placeholder="תל אביב" />
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button variant="cta" onClick={saveProfile} className="gap-1.5">
                        <Save className="w-4 h-4" />שמירה
                      </Button>
                      {profile && (
                        <Button variant="outline" onClick={() => setEditingProfile(false)}>ביטול</Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-6">
                      <EditableText contentKey="profile_section_details" fallback="👤 הפרטים שלי" as="h2" className="font-display font-semibold text-xl text-foreground" />
                      <Button variant="ghost" size="sm" onClick={() => { setDraft({ name: profile.name, email: profile.email, phone: profile.phone, city: profile.city }); setEditingProfile(true); }}>
                        <Pencil className="w-4 h-4" />
                        עריכה
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="bg-background rounded-lg p-4 border border-border">
                        <p className="text-xs text-muted-foreground mb-1">שם</p>
                        <p className="font-medium text-foreground">{profile.name}</p>
                      </div>
                      {profile.email && (
                        <div className="bg-background rounded-lg p-4 border border-border">
                          <p className="text-xs text-muted-foreground mb-1">אימייל</p>
                          <p className="font-medium text-foreground" dir="ltr">{profile.email}</p>
                        </div>
                      )}
                      {profile.phone && (
                        <div className="bg-background rounded-lg p-4 border border-border">
                          <p className="text-xs text-muted-foreground mb-1">טלפון</p>
                          <p className="font-medium text-foreground" dir="ltr">{profile.phone}</p>
                        </div>
                      )}
                      {profile.city && (
                        <div className="bg-background rounded-lg p-4 border border-border">
                          <p className="text-xs text-muted-foreground mb-1">עיר</p>
                          <p className="font-medium text-foreground">{profile.city}</p>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-4">חבר מאז {profile.createdAt}</p>
                  </div>
                )}
              </div>
            </ScrollReveal>
          )}

          {/* Dogs Tab */}
          {activeTab === "dogs" && (
            <ScrollReveal>
              <div className="space-y-4">
                {dogs.length === 0 ? (
                  <div className="bg-card rounded-xl border border-border p-8 text-center">
                    <Dog className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                    <EditableText contentKey="profile_empty_dogs" fallback="עדיין לא הוספתם כלבים לפרופיל" as="p" className="text-muted-foreground mb-4" />
                    <Button variant="cta" asChild className="gap-2">
                      <Link to="/dog-profile"><Plus className="w-4 h-4" /><EditableText contentKey="profile_add_dog_btn" fallback="הוסיפו כלב" as="span" /></Link>
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <EditableText contentKey="profile_section_dogs" fallback="🐕 הכלבים שלי" as="h2" className="font-display font-semibold text-xl text-foreground" />
                      <Button variant="outline" size="sm" asChild className="gap-1.5">
                        <Link to="/dog-profile"><Pencil className="w-3.5 h-3.5" />ניהול כלבים</Link>
                      </Button>
                    </div>
                    {dogs.map((dog) => (
                      <div key={dog.id} className="bg-card rounded-xl border border-border p-5">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center">
                            <PawPrint className="w-6 h-6 text-accent" />
                          </div>
                          <div>
                            <h3 className="font-display font-semibold text-foreground text-lg">{dog.dogName}</h3>
                            <p className="text-sm text-muted-foreground">
                              {dog.breed && `${dog.breed} · `}
                              {dog.age && `גיל ${dog.age} · `}
                              {sizeLabels[dog.size] || dog.size}
                            </p>
                          </div>
                        </div>
                        {dog.behaviorIssues.length > 0 && (
                          <div>
                            <p className="text-xs text-muted-foreground mb-1.5">בעיות התנהגות:</p>
                            <div className="flex flex-wrap gap-1.5">
                              {dog.behaviorIssues.map((issueId) => {
                                const tag = behaviorTags.find((t) => t.id === issueId);
                                return tag ? (
                                  <span key={issueId} className="bg-secondary/30 text-foreground text-xs px-2.5 py-1 rounded-full">
                                    {tag.name}
                                  </span>
                                ) : null;
                              })}
                            </div>
                          </div>
                        )}
                        {dog.city && (
                          <p className="text-xs text-muted-foreground mt-2">📍 {dog.city}</p>
                        )}
                      </div>
                    ))}
                  </>
                )}
              </div>
            </ScrollReveal>
          )}

          {/* Wishlist Tab */}
          {activeTab === "wishlist" && (
            <ScrollReveal>
              <div className="space-y-4">
                {wishlistedProviders.length === 0 ? (
                  <div className="bg-card rounded-xl border border-border p-8 text-center">
                    <PawPrint className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                    <EditableText contentKey="profile_empty_wishlist" fallback="עדיין לא שמרתם שירותים מועדפים" as="p" className="text-muted-foreground mb-4" />
                    <Button variant="cta" asChild className="gap-2">
                      <Link to="/services"><PawPrint className="w-4 h-4" />לדף השירותים</Link>
                    </Button>
                  </div>
                ) : (
                  <>
                    <EditableText contentKey="profile_section_wishlist" fallback="🐾 השירותים המועדפים שלי" as="h2" className="font-display font-semibold text-xl text-foreground" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {wishlistedProviders.map((provider) => {
                        const category = categories.find((c) => c.id === provider.categoryId);
                        return (
                          <div key={provider.id} className="bg-card rounded-xl border border-border p-5">
                            <Link to={`/services/${provider.slug}`} className="block hover:opacity-90 transition-opacity">
                              <div className="flex items-start gap-3">
                                {provider.coverImage && (
                                  <img
                                    src={provider.coverImage}
                                    alt={provider.name}
                                    className="w-16 h-16 rounded-lg object-cover border border-border flex-shrink-0"
                                    onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }}
                                  />
                                )}
                                <div className="flex-1 min-w-0">
                                  <h3 className="font-display font-semibold text-foreground">{provider.name}</h3>
                                  {category && (
                                    <span className="inline-block bg-accent/20 text-accent-foreground text-xs font-medium px-2 py-0.5 rounded-full mt-0.5">
                                      {category.name}
                                    </span>
                                  )}
                                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{provider.shortDescription}</p>
                                  <p className="text-xs text-muted-foreground mt-1">📍 {provider.city}</p>
                                </div>
                              </div>
                            </Link>
                            <div className="mt-3 flex justify-end">
                              <Button
                                variant="outline"
                                size="sm"
                                className="gap-1.5"
                                onClick={() => toggleWishlist(provider.id)}
                              >
                                <PawPrint className="w-4 h-4" />
                                הסרה מהמועדפים
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </ScrollReveal>
          )}

          {/* Orders Tab */}
          {activeTab === "orders" && (
            <ScrollReveal>
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="bg-card rounded-xl border border-border p-8 text-center">
                    <ShoppingBag className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                    <EditableText contentKey="profile_empty_orders" fallback="עדיין לא ביצעתם הזמנות" as="p" className="text-muted-foreground mb-4" />
                    <Button variant="cta" asChild className="gap-2">
                      <Link to="/shop"><ShoppingBag className="w-4 h-4" />לחנות</Link>
                    </Button>
                  </div>
                ) : (
                  <>
                    <h2 className="font-display font-semibold text-xl text-foreground">📦 היסטוריית הזמנות</h2>
                    {orders.map((order) => {
                      const status = statusLabels[order.status] || statusLabels.pending;
                      const StatusIcon = status.icon;
                      const orderDate = new Date(order.date);
                      const dateStr = orderDate.toLocaleDateString("he-IL", { year: "numeric", month: "short", day: "numeric" });

                      return (
                        <div key={order.id} className="bg-card rounded-xl border border-border overflow-hidden">
                          <div className="flex items-center justify-between px-5 py-3 bg-muted/50 border-b border-border">
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-muted-foreground font-mono">#{order.id.slice(0, 8)}</span>
                              <span className="text-xs text-muted-foreground">{dateStr}</span>
                            </div>
                            <div className={`flex items-center gap-1.5 text-sm font-medium ${status.color}`}>
                              <StatusIcon className="w-4 h-4" />
                              {status.label}
                            </div>
                          </div>
                          <div className="p-5 space-y-3">
                            {order.items.map((item, idx) => (
                              <div key={idx} className="flex items-center gap-3">
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  className="w-12 h-12 rounded-lg object-cover border border-border flex-shrink-0"
                                  onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder.svg"; }}
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                                  <p className="text-xs text-muted-foreground">כמות: {item.quantity} × {item.price}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="flex items-center justify-between px-5 py-3 bg-muted/30 border-t border-border">
                            <span className="text-sm text-muted-foreground">{order.items.length} פריטים</span>
                            <span className="font-display font-bold text-foreground">₪{order.totalPrice.toFixed(2)}</span>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            </ScrollReveal>
          )}
        </div>
      </section>
      <PageZoneRenderer pageId="profile" zone="after" />
    </Layout>
  );
};

export default UserProfilePage;
