import { contentStore } from "./contentStore";

const STYLES_KEY = "cms_component_styles";
const NAV_KEY = "cms_nav_settings";
const FOOTER_KEY = "cms_footer_settings";
const TEMPLATE_KEY = "cms_template_settings";
const COLOR_VARS_KEY = "cms_color_overrides";

export interface ComponentStyle {
  bgColor?: string;
  textColor?: string;
  buttonBgColor?: string;
  buttonTextColor?: string;
}

export interface NavSettings {
  bgColor?: string;
  textColor?: string;
  activeTabBgColor?: string;
  activeTabTextColor?: string;
  logoUrl?: string;
  brandName?: string;
  visibleTabs?: string[];
}

export interface FooterSettings {
  bgColor?: string;
  textColor?: string;
  brandName?: string;
  tagline?: string;
  copyrightText?: string;
  quickLinks?: { label: string; path: string }[];
  infoLinks?: { label: string; path: string }[];
  comingSoon?: string[];
}

export interface TemplateSettings {
  bgColor?: string;
}

export async function getComponentStyle(id: string): Promise<ComponentStyle> {
  const all = await contentStore.get<Record<string, ComponentStyle>>(STYLES_KEY);
  return all?.[id] || {};
}

export async function setComponentStyle(id: string, style: ComponentStyle): Promise<void> {
  const all = (await contentStore.get<Record<string, ComponentStyle>>(STYLES_KEY)) || {};
  all[id] = style;
  await contentStore.set(STYLES_KEY, all);
}

export async function getAllComponentStyles(): Promise<Record<string, ComponentStyle>> {
  return (await contentStore.get<Record<string, ComponentStyle>>(STYLES_KEY)) || {};
}

export async function clearComponentStyle(id: string): Promise<void> {
  const all = (await contentStore.get<Record<string, ComponentStyle>>(STYLES_KEY)) || {};
  delete all[id];
  await contentStore.set(STYLES_KEY, all);
}

export async function getNavSettings(): Promise<NavSettings> {
  return (await contentStore.get<NavSettings>(NAV_KEY)) || {};
}

export async function setNavSettings(s: NavSettings): Promise<void> {
  await contentStore.set(NAV_KEY, s);
}

export async function getFooterSettings(): Promise<FooterSettings> {
  return (await contentStore.get<FooterSettings>(FOOTER_KEY)) || {};
}

export async function setFooterSettings(s: FooterSettings): Promise<void> {
  await contentStore.set(FOOTER_KEY, s);
}

export async function getTemplateSettings(): Promise<TemplateSettings> {
  return (await contentStore.get<TemplateSettings>(TEMPLATE_KEY)) || {};
}

export async function setTemplateSettings(s: TemplateSettings): Promise<void> {
  await contentStore.set(TEMPLATE_KEY, s);
}

export function hslToHex(hsl: string): string {
  const parts = hsl.trim().split(/\s+/);
  const h = parseFloat(parts[0]) || 0;
  const s = (parseFloat(parts[1]) || 0) / 100;
  const l = (parseFloat(parts[2]) || 0) / 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function hexToHsl(hex: string): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function buildSectionStyle(cs: ComponentStyle): React.CSSProperties {
  const style: React.CSSProperties = {};
  if (cs.bgColor) style.backgroundColor = cs.bgColor;
  if (cs.textColor) style.color = cs.textColor;
  return style;
}

export function buildButtonStyle(cs: ComponentStyle): React.CSSProperties {
  const style: React.CSSProperties = {};
  if (cs.buttonBgColor) style.backgroundColor = cs.buttonBgColor;
  if (cs.buttonTextColor) style.color = cs.buttonTextColor;
  return style;
}

export async function applyTemplateOverrides(): Promise<void> {
  const t = await getTemplateSettings();
  if (t.bgColor) {
    document.documentElement.style.setProperty("--background", hexToHsl(t.bgColor));
  } else {
    document.documentElement.style.removeProperty("--background");
  }
}

export async function applyColorOverrides(): Promise<void> {
  await applyTemplateOverrides();
  const raw = localStorage.getItem(COLOR_VARS_KEY);
  if (!raw) return;
  try {
    const overrides: Record<string, string> = JSON.parse(raw);
    Object.entries(overrides).forEach(([k, v]) => {
      document.documentElement.style.setProperty(k, v);
    });
  } catch {
    // Ignore malformed legacy overrides.
  }
}
