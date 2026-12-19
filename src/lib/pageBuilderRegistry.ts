import type { HomePageSectionType } from "@/lib/homePageBuilder";
import type { AboutSectionType, ContactSectionType, ServicesSectionType } from "@/lib/marketingPageSections";

export type ManagedBuilderPageId = "home" | "about" | "services" | "contact";

export type SitePageId =
  | ManagedBuilderPageId
  | "shop"
  | "product_detail"
  | "blog"
  | "blog_article"
  | "service_detail"
  | "dog_profile"
  | "profile"
  | "login"
  | "checkout"
  | "payment"
  | "order_success"
  | "privacy";

export type RegistryIcon =
  | "home"
  | "sparkles"
  | "newspaper"
  | "shopping-bag"
  | "search"
  | "users"
  | "megaphone"
  | "info"
  | "image"
  | "heart"
  | "mail"
  | "dog"
  | "user"
  | "log-in"
  | "credit-card"
  | "receipt"
  | "shield";

export type BuilderBlockCategory = "Hero" | "Commerce" | "Content" | "Conversion" | "Community" | "Utility";

export interface BuilderBlockDefinition<T extends string> {
  internalId: T;
  displayName: string;
  category: BuilderBlockCategory;
  icon: RegistryIcon;
  description: string;
}

export interface SitePageDefinition {
  id: SitePageId;
  displayName: string;
  route: string;
  category: "Marketing" | "Commerce" | "Account" | "System";
  icon: RegistryIcon;
  description: string;
  builderEnabled: boolean;
  managementHint: string;
}

export const sitePageRegistry: SitePageDefinition[] = [
  {
    id: "home",
    displayName: "Home",
    route: "/",
    category: "Marketing",
    icon: "home",
    description: "Main landing page with marketing blocks, featured content, and conversion sections.",
    builderEnabled: true,
    managementHint: "Managed here with the page builder.",
  },
  {
    id: "shop",
    displayName: "Shop",
    route: "/shop",
    category: "Commerce",
    icon: "shopping-bag",
    description: "Product listing experience driven by your Supabase product catalog.",
    builderEnabled: false,
    managementHint: "Manage products from the Products tab.",
  },
  {
    id: "product_detail",
    displayName: "Product Detail",
    route: "/shop/:slug",
    category: "Commerce",
    icon: "shopping-bag",
    description: "Single product page generated from product data and reviews.",
    builderEnabled: false,
    managementHint: "Managed by product content and product images.",
  },
  {
    id: "blog",
    displayName: "Blog",
    route: "/blog",
    category: "Marketing",
    icon: "newspaper",
    description: "Blog listing page driven by the article collection.",
    builderEnabled: false,
    managementHint: "Manage articles from the Blog tab.",
  },
  {
    id: "blog_article",
    displayName: "Blog Article",
    route: "/blog/:slug",
    category: "Marketing",
    icon: "newspaper",
    description: "Single article layout generated from article content.",
    builderEnabled: false,
    managementHint: "Managed by blog content and article images.",
  },
  {
    id: "services",
    displayName: "Services",
    route: "/services",
    category: "Marketing",
    icon: "search",
    description: "Service finder page with builder-controlled hero shell and structured filtering.",
    builderEnabled: true,
    managementHint: "Hero and top marketing sections are managed here. Providers live in the Providers tab.",
  },
  {
    id: "service_detail",
    displayName: "Provider Detail",
    route: "/services/:slug",
    category: "Marketing",
    icon: "users",
    description: "Single provider page generated from provider data, reviews, and analytics.",
    builderEnabled: false,
    managementHint: "Managed by provider, review, and feature data.",
  },
  {
    id: "about",
    displayName: "About",
    route: "/about",
    category: "Marketing",
    icon: "info",
    description: "Brand story page with hero, story, team cards, and mission sections.",
    builderEnabled: true,
    managementHint: "Managed here with the page builder.",
  },
  {
    id: "contact",
    displayName: "Contact",
    route: "/contact",
    category: "Marketing",
    icon: "mail",
    description: "Contact page with hero messaging and contact form section.",
    builderEnabled: true,
    managementHint: "Managed here with the page builder.",
  },
  {
    id: "dog_profile",
    displayName: "Dog Profile",
    route: "/dog-profile",
    category: "Account",
    icon: "dog",
    description: "Member-only flow for creating and editing a dog's profile and preferences.",
    builderEnabled: false,
    managementHint: "Managed by logged-in user data and dog profile records.",
  },
  {
    id: "profile",
    displayName: "User Profile",
    route: "/profile",
    category: "Account",
    icon: "user",
    description: "Account page for personal profile data, saved items, and user-owned content.",
    builderEnabled: false,
    managementHint: "Managed by user profile data and account flows.",
  },
  {
    id: "login",
    displayName: "Login / Signup",
    route: "/login",
    category: "Account",
    icon: "log-in",
    description: "Authentication page for sign-in and account creation.",
    builderEnabled: false,
    managementHint: "Managed by Supabase Auth and the login page implementation.",
  },
  {
    id: "checkout",
    displayName: "Checkout",
    route: "/checkout",
    category: "Commerce",
    icon: "credit-card",
    description: "Checkout flow that uses cart state and user information.",
    builderEnabled: false,
    managementHint: "Managed by checkout and order flow logic.",
  },
  {
    id: "payment",
    displayName: "Payment",
    route: "/checkout/payment",
    category: "Commerce",
    icon: "credit-card",
    description: "Payment step in the checkout journey.",
    builderEnabled: false,
    managementHint: "Managed by checkout/payment flow logic.",
  },
  {
    id: "order_success",
    displayName: "Order Success",
    route: "/checkout/success",
    category: "Commerce",
    icon: "receipt",
    description: "Order confirmation page shown after checkout completion.",
    builderEnabled: false,
    managementHint: "Managed by order creation and checkout success flow.",
  },
  {
    id: "privacy",
    displayName: "Privacy Policy",
    route: "/privacy",
    category: "System",
    icon: "shield",
    description: "Static legal/privacy page shown to users and search engines.",
    builderEnabled: false,
    managementHint: "Managed by the privacy policy page content.",
  },
];

export const managedBuilderPages = sitePageRegistry.filter(
  (page): page is SitePageDefinition & { id: ManagedBuilderPageId; builderEnabled: true } =>
    page.builderEnabled,
);

export const homeBuilderRegistry: Record<HomePageSectionType, BuilderBlockDefinition<HomePageSectionType>> = {
  hero: {
    internalId: "hero",
    displayName: "Hero Banner",
    category: "Hero",
    icon: "sparkles",
    description: "Large top-of-page hero with headline, supporting copy, CTA, and background image.",
  },
  blog: {
    internalId: "blog",
    displayName: "Blog Carousel",
    category: "Content",
    icon: "newspaper",
    description: "Featured blog article strip that highlights selected articles from your content library.",
  },
  shop: {
    internalId: "shop",
    displayName: "Product Carousel",
    category: "Commerce",
    icon: "shopping-bag",
    description: "Product spotlight section that promotes selected items from the shop catalog.",
  },
  services: {
    internalId: "services",
    displayName: "Service Finder",
    category: "Conversion",
    icon: "search",
    description: "Lead-generating service search block that sends users into the services marketplace.",
  },
  community: {
    internalId: "community",
    displayName: "Community Highlight",
    category: "Community",
    icon: "users",
    description: "Brand trust section for community proof, milestones, and social confidence-building copy.",
  },
  ad: {
    internalId: "ad",
    displayName: "Promo Banner",
    category: "Conversion",
    icon: "megaphone",
    description: "Simple promotional banner with message and link for internal campaigns or partner highlights.",
  },
  how_it_works: {
    internalId: "how_it_works",
    displayName: "איך זה עובד (3 שלבים)",
    category: "Conversion",
    icon: "sparkles",
    description: "Three-step explanation of the matching flow with a CTA to the dog questionnaire.",
  },
  categories: {
    internalId: "categories",
    displayName: "קטגוריות שירות",
    category: "Conversion",
    icon: "dog",
    description: "Grid of the 8 service categories; each tile opens the questionnaire with that category preselected.",
  },
  match_trust: {
    internalId: "match_trust",
    displayName: "למה זה מתאים + הסיפור של טל",
    category: "Community",
    icon: "heart",
    description: "Trust block: an example 'why this match' card and a teaser for Tal's story.",
  },
};

export const aboutBuilderRegistry: Record<AboutSectionType, BuilderBlockDefinition<AboutSectionType>> = {
  hero: {
    internalId: "hero",
    displayName: "About Hero",
    category: "Hero",
    icon: "info",
    description: "Intro section for the about page with headline and brand positioning.",
  },
  story: {
    internalId: "story",
    displayName: "Image + Rich Text",
    category: "Content",
    icon: "image",
    description: "Split content block with narrative copy and supporting image.",
  },
  dogs: {
    internalId: "dogs",
    displayName: "Team Cards",
    category: "Community",
    icon: "dog",
    description: "Card grid used to present the dogs, mascots, or team members behind the brand.",
  },
  mission: {
    internalId: "mission",
    displayName: "Mission Statement",
    category: "Content",
    icon: "heart",
    description: "Mission/value section for concise brand messaging and purpose.",
  },
};

export const servicesBuilderRegistry: Record<ServicesSectionType, BuilderBlockDefinition<ServicesSectionType>> = {
  hero: {
    internalId: "hero",
    displayName: "Services Hero",
    category: "Hero",
    icon: "search",
    description: "Top hero for the services page with page title, subtitle, and background image.",
  },
  login_cta: {
    internalId: "login_cta",
    displayName: "Login CTA Banner",
    category: "Conversion",
    icon: "log-in",
    description: "Prompt that encourages guests to create an account and get tailored recommendations.",
  },
};

export const contactBuilderRegistry: Record<ContactSectionType, BuilderBlockDefinition<ContactSectionType>> = {
  hero: {
    internalId: "hero",
    displayName: "Contact Hero",
    category: "Hero",
    icon: "mail",
    description: "Top intro section for contact messaging and context.",
  },
  form: {
    internalId: "form",
    displayName: "Contact Form",
    category: "Utility",
    icon: "mail",
    description: "Contact form section with title, supporting text, and button copy.",
  },
};

export function isManagedBuilderPage(pageId: SitePageId): pageId is ManagedBuilderPageId {
  return managedBuilderPages.some((page) => page.id === pageId);
}
