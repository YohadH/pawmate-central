import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { useCMS } from "@/contexts/CMSContext";
import type { BlogArticle } from "@/data/blogArticles";
import type { Product } from "@/data/products";
import { getArticles, getProducts } from "@/lib/cmsData";
import { convertHomeSectionsToGenericBlocks, HOME_PAGE_SECTIONS_KEY, normalizeHomePageSections } from "@/lib/homePageBuilder";
import {
  ABOUT_PAGE_SECTIONS_KEY,
  CONTACT_PAGE_SECTIONS_KEY,
  convertAboutSectionsToGenericBlocks,
  convertContactSectionsToGenericBlocks,
  normalizeAboutSections,
  normalizeContactSections,
} from "@/lib/marketingPageSections";
import { sitePageRegistry } from "@/lib/pageBuilderRegistry";
import {
  CUSTOM_PAGES_KEY,
  createCustomBuilderPage,
  createGenericBlock,
  fullPageContentKey,
  genericBlockRegistry,
  normalizeCustomPages,
  normalizeGenericBlocks,
  pageZoneContentKey,
  type CustomBuilderPage,
  type GenericBlock,
  type GenericBlockType,
} from "@/lib/universalBlocks";

const inputCls = "w-full rounded-lg border border-input bg-background p-2.5 text-sm text-foreground";
const labelCls = "mb-1 block text-xs font-display font-medium text-foreground";
const cardCls = "rounded-xl border border-border bg-card p-5";

const borderRadiusOptions = [
  { value: "none", label: "None" },
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
  { value: "xl", label: "XL" },
  { value: "2xl", label: "2XL" },
  { value: "3xl", label: "3XL" },
] as const;

const heightOptions = [
  { value: "auto", label: "Auto" },
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
  { value: "xl", label: "Extra Large" },
  { value: "full", label: "Full Screen" },
] as const;

const paddingOptions = [
  { value: "0", label: "0" },
  { value: "sm", label: "S" },
  { value: "md", label: "M" },
  { value: "lg", label: "L" },
  { value: "xl", label: "XL" },
] as const;

const alignOptions = [
  { value: "center", label: "Center" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
] as const;

function moveByDrag<T extends { id: string }>(items: T[], draggedId: string, targetId: string) {
  const from = items.findIndex((item) => item.id === draggedId);
  const to = items.findIndex((item) => item.id === targetId);
  if (from < 0 || to < 0 || from === to) return items;
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

function moveByOffset<T>(items: T[], index: number, offset: -1 | 1) {
  const nextIndex = index + offset;
  if (index < 0 || nextIndex < 0 || nextIndex >= items.length) return items;
  const copy = [...items];
  const [moved] = copy.splice(index, 1);
  copy.splice(nextIndex, 0, moved);
  return copy;
}

function NumberField({
  label,
  value,
  onChange,
  min = 0,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      <input
        type="number"
        min={min}
        value={value}
        onChange={(event) => onChange(Number(event.target.value) || 0)}
        className={inputCls}
      />
    </div>
  );
}

function SettingsSection({
  value,
  title,
  description,
  children,
}: {
  value: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <AccordionItem value={value} className="rounded-xl border border-border bg-card px-4">
      <AccordionTrigger className="py-4 text-left hover:no-underline">
        <div className="space-y-1">
          <p className="font-display text-sm font-semibold text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </AccordionTrigger>
      <AccordionContent className="pb-4">
        <div className="space-y-4">{children}</div>
      </AccordionContent>
    </AccordionItem>
  );
}

function BlockEditor({
  block,
  products,
  articles,
  onChange,
  onRemove,
  onToggle,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  onDragStart,
  onDrop,
}: {
  block: GenericBlock;
  products: Product[];
  articles: BlogArticle[];
  onChange: (next: GenericBlock) => void;
  onRemove: () => void;
  onToggle: (enabled: boolean) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onDragStart: () => void;
  onDrop: () => void;
}) {
  const meta = genericBlockRegistry[block.type];

  return (
    <div draggable onDragStart={onDragStart} onDragOver={(event) => event.preventDefault()} onDrop={onDrop} className={cardCls}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <GripVertical className="mt-1 h-5 w-5 cursor-grab text-muted-foreground" />
          <div>
            <p className="font-display text-lg font-semibold text-foreground">{meta.displayName}</p>
            <p className="text-xs text-muted-foreground">{meta.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={onMoveUp} disabled={!canMoveUp} aria-label="Move block up">
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={onMoveDown} disabled={!canMoveDown} aria-label="Move block down">
            <ArrowDown className="h-4 w-4" />
          </Button>
          <label className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm">
            <Switch checked={block.enabled} onCheckedChange={onToggle} />
            {block.enabled ? "Visible" : "Hidden"}
          </label>
          <Button variant="outline" size="sm" onClick={onRemove}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-border bg-background p-4">
        <Accordion type="multiple" defaultValue={["layout", "spacing", "typography", "colors"]} className="space-y-3">
          <SettingsSection value="layout" title="Layout" description="Structure, shape, alignment, and block-level sizing.">
            <div className="grid gap-4 sm:grid-cols-4">
              <label className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm">
                <Switch
                  checked={block.ui.showBlockLabel}
                  onCheckedChange={(showBlockLabel) => onChange({ ...block, ui: { ...block.ui, showBlockLabel } })}
                />
                Show Block Label
              </label>

              <div>
                <label className={labelCls}>Corner Radius</label>
                <select
                  value={block.ui.borderRadius}
                  onChange={(event) => onChange({ ...block, ui: { ...block.ui, borderRadius: event.target.value as GenericBlock["ui"]["borderRadius"] } })}
                  className={inputCls}
                >
                  {borderRadiusOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Block Height Preset</label>
                <select
                  value={block.ui.heightPreset}
                  onChange={(event) => onChange({ ...block, ui: { ...block.ui, heightPreset: event.target.value as GenericBlock["ui"]["heightPreset"] } })}
                  className={inputCls}
                >
                  {heightOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Align</label>
                <select
                  value={block.ui.align}
                  onChange={(event) => onChange({ ...block, ui: { ...block.ui, align: event.target.value as GenericBlock["ui"]["align"] } })}
                  className={inputCls}
                >
                  {alignOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={labelCls}>Padding</label>
                <select
                  value={block.ui.padding}
                  onChange={(event) => onChange({ ...block, ui: { ...block.ui, padding: event.target.value as GenericBlock["ui"]["padding"] } })}
                  className={inputCls}
                >
                  {paddingOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>

              <NumberField label="General Height" value={block.ui.generalHeight} onChange={(generalHeight) => onChange({ ...block, ui: { ...block.ui, generalHeight } })} />
              <NumberField label="Image Height" value={block.ui.imageHeight} onChange={(imageHeight) => onChange({ ...block, ui: { ...block.ui, imageHeight } })} />
            </div>
          </SettingsSection>

          <SettingsSection value="spacing" title="Spacing" description="Outer margins for pushing the block away from nearby content.">
            <div className="grid gap-4 sm:grid-cols-4">
              <NumberField label="Margin Top" value={block.ui.marginTop} onChange={(marginTop) => onChange({ ...block, ui: { ...block.ui, marginTop } })} />
              <NumberField label="Margin Right" value={block.ui.marginRight} onChange={(marginRight) => onChange({ ...block, ui: { ...block.ui, marginRight } })} />
              <NumberField label="Margin Bottom" value={block.ui.marginBottom} onChange={(marginBottom) => onChange({ ...block, ui: { ...block.ui, marginBottom } })} />
              <NumberField label="Margin Left" value={block.ui.marginLeft} onChange={(marginLeft) => onChange({ ...block, ui: { ...block.ui, marginLeft } })} />
            </div>
          </SettingsSection>

          <SettingsSection value="typography" title="Typography" description="Responsive text sizes for titles, supporting copy, body text, and buttons.">
            <div className="grid gap-4 sm:grid-cols-4">
              <NumberField label="Title Mobile" value={block.ui.titleTextMobile} onChange={(titleTextMobile) => onChange({ ...block, ui: { ...block.ui, titleTextMobile } })} />
              <NumberField label="Title Desktop" value={block.ui.titleTextDesktop} onChange={(titleTextDesktop) => onChange({ ...block, ui: { ...block.ui, titleTextDesktop } })} />
              <NumberField label="Subtitle Mobile" value={block.ui.subtitleTextMobile} onChange={(subtitleTextMobile) => onChange({ ...block, ui: { ...block.ui, subtitleTextMobile } })} />
              <NumberField label="Subtitle Desktop" value={block.ui.subtitleTextDesktop} onChange={(subtitleTextDesktop) => onChange({ ...block, ui: { ...block.ui, subtitleTextDesktop } })} />
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <NumberField label="Body Mobile" value={block.ui.bodyTextMobile} onChange={(bodyTextMobile) => onChange({ ...block, ui: { ...block.ui, bodyTextMobile } })} />
              <NumberField label="Body Desktop" value={block.ui.bodyTextDesktop} onChange={(bodyTextDesktop) => onChange({ ...block, ui: { ...block.ui, bodyTextDesktop } })} />
              <NumberField label="Button Mobile" value={block.ui.buttonTextMobile} onChange={(buttonTextMobile) => onChange({ ...block, ui: { ...block.ui, buttonTextMobile } })} />
              <NumberField label="Button Desktop" value={block.ui.buttonTextDesktop} onChange={(buttonTextDesktop) => onChange({ ...block, ui: { ...block.ui, buttonTextDesktop } })} />
            </div>
          </SettingsSection>

          <SettingsSection value="colors" title="Colors" description="Override the block text color and surface background when needed.">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Text Color</label>
                <input
                  value={block.ui.textColor}
                  onChange={(event) => onChange({ ...block, ui: { ...block.ui, textColor: event.target.value } })}
                  className={inputCls}
                  placeholder="e.g. #2f241f or hsl(var(--primary))"
                />
              </div>
              <div>
                <label className={labelCls}>Background Color</label>
                <input
                  value={block.ui.backgroundColor}
                  onChange={(event) => onChange({ ...block, ui: { ...block.ui, backgroundColor: event.target.value } })}
                  className={inputCls}
                  placeholder="e.g. #fffaf4 or transparent"
                />
              </div>
            </div>
          </SettingsSection>
        </Accordion>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {block.type === "hero_banner" && (
          <>
            <div className="sm:col-span-2">
              <label className={labelCls}>Title</label>
              <input value={block.props.title} onChange={(event) => onChange({ ...block, props: { ...block.props, title: event.target.value } })} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Subtitle</label>
              <input value={block.props.subtitle} onChange={(event) => onChange({ ...block, props: { ...block.props, subtitle: event.target.value } })} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Description</label>
              <textarea value={block.props.description} onChange={(event) => onChange({ ...block, props: { ...block.props, description: event.target.value } })} className={`${inputCls} min-h-[140px]`} />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField label="Image" value={block.props.imageUrl} folder="page-builder/hero" onChange={(imageUrl) => onChange({ ...block, props: { ...block.props, imageUrl } })} />
            </div>
            <div>
              <label className={labelCls}>Image Alt</label>
              <input value={block.props.imageAlt} onChange={(event) => onChange({ ...block, props: { ...block.props, imageAlt: event.target.value } })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Height</label>
              <select value={block.props.heightPreset} onChange={(event) => onChange({ ...block, props: { ...block.props, heightPreset: event.target.value as "small" | "medium" | "full" } })} className={inputCls}>
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="full">Full Screen</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Text Position</label>
              <select
                value={block.props.textPosition}
                onChange={(event) => onChange({
                  ...block,
                  props: {
                    ...block.props,
                    textPosition: event.target.value as
                      | "top_left"
                      | "top_center"
                      | "top_right"
                      | "center_left"
                      | "center"
                      | "center_right"
                      | "bottom_left"
                      | "bottom_center"
                      | "bottom_right",
                  },
                })}
                className={inputCls}
              >
                <option value="top_left">Top Left</option>
                <option value="top_center">Top Center</option>
                <option value="top_right">Top Right</option>
                <option value="center_left">Center Left</option>
                <option value="center">Center</option>
                <option value="center_right">Center Right</option>
                <option value="bottom_left">Bottom Left</option>
                <option value="bottom_center">Bottom Center</option>
                <option value="bottom_right">Bottom Right</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Desktop Text Size</label>
              <select
                value={block.props.desktopTextSize}
                onChange={(event) => onChange({ ...block, props: { ...block.props, desktopTextSize: event.target.value as "sm" | "md" | "lg" | "xl" } })}
                className={inputCls}
              >
                <option value="sm">Small</option>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
                <option value="xl">XL</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Image Focus X</label>
              <select
                value={block.props.imageFocusX}
                onChange={(event) => onChange({ ...block, props: { ...block.props, imageFocusX: event.target.value as "left" | "center" | "right" } })}
                className={inputCls}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Image Focus Y</label>
              <select
                value={block.props.imageFocusY}
                onChange={(event) => onChange({ ...block, props: { ...block.props, imageFocusY: event.target.value as "top" | "center" | "bottom" } })}
                className={inputCls}
              >
                <option value="top">Top</option>
                <option value="center">Center</option>
                <option value="bottom">Bottom</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Button Text</label>
              <input value={block.props.buttonText} onChange={(event) => onChange({ ...block, props: { ...block.props, buttonText: event.target.value } })} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Button Link</label>
              <input value={block.props.buttonLink} onChange={(event) => onChange({ ...block, props: { ...block.props, buttonLink: event.target.value } })} className={inputCls} dir="ltr" />
            </div>
          </>
        )}

        {block.type === "headline" && (
          <>
            <div className="sm:col-span-2">
              <label className={labelCls}>Text</label>
              <input value={block.props.text} onChange={(event) => onChange({ ...block, props: { ...block.props, text: event.target.value } })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Align</label>
              <select value={block.props.align} onChange={(event) => onChange({ ...block, props: { ...block.props, align: event.target.value as "left" | "center" | "right" } })} className={inputCls}>
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
          </>
        )}

        {block.type === "subheadline" && (
          <>
            <div className="sm:col-span-2">
              <label className={labelCls}>Text</label>
              <textarea value={block.props.text} onChange={(event) => onChange({ ...block, props: { ...block.props, text: event.target.value } })} className={`${inputCls} min-h-[100px]`} />
            </div>
            <div>
              <label className={labelCls}>Align</label>
              <select value={block.props.align} onChange={(event) => onChange({ ...block, props: { ...block.props, align: event.target.value as "left" | "center" | "right" } })} className={inputCls}>
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
          </>
        )}

        {block.type === "rich_text" && (
          <>
            <div className="sm:col-span-2">
              <label className={labelCls}>Text</label>
              <textarea value={block.props.text} onChange={(event) => onChange({ ...block, props: { ...block.props, text: event.target.value } })} className={`${inputCls} min-h-[140px]`} />
            </div>
            <div>
              <label className={labelCls}>Align</label>
              <select value={block.props.align} onChange={(event) => onChange({ ...block, props: { ...block.props, align: event.target.value as "left" | "center" | "right" } })} className={inputCls}>
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
          </>
        )}

        {block.type === "image" && (
          <>
            <div className="sm:col-span-2">
              <ImageUploadField label="Image" value={block.props.imageUrl} folder="page-builder/generic" onChange={(imageUrl) => onChange({ ...block, props: { ...block.props, imageUrl } })} />
            </div>
            <div>
              <label className={labelCls}>Alt Text</label>
              <input value={block.props.alt} onChange={(event) => onChange({ ...block, props: { ...block.props, alt: event.target.value } })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Caption</label>
              <input value={block.props.caption} onChange={(event) => onChange({ ...block, props: { ...block.props, caption: event.target.value } })} className={inputCls} />
            </div>
          </>
        )}

        {block.type === "button" && (
          <>
            <div>
              <label className={labelCls}>Text</label>
              <input value={block.props.text} onChange={(event) => onChange({ ...block, props: { ...block.props, text: event.target.value } })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Link</label>
              <input value={block.props.href} onChange={(event) => onChange({ ...block, props: { ...block.props, href: event.target.value } })} className={inputCls} dir="ltr" />
            </div>
            <div>
              <label className={labelCls}>Variant</label>
              <select value={block.props.variant} onChange={(event) => onChange({ ...block, props: { ...block.props, variant: event.target.value as "cta" | "warm" | "outline" } })} className={inputCls}>
                <option value="cta">Button Type 1</option>
                <option value="warm">Button Type 2</option>
                <option value="outline">Button Type 3</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Align</label>
              <select value={block.props.align} onChange={(event) => onChange({ ...block, props: { ...block.props, align: event.target.value as "left" | "center" | "right" } })} className={inputCls}>
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
          </>
        )}

        {block.type === "featured_articles" && (
          <>
            <div className="sm:col-span-2">
              <label className={labelCls}>Title</label>
              <input value={block.props.title} onChange={(event) => onChange({ ...block, props: { ...block.props, title: event.target.value } })} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Subtitle</label>
              <textarea value={block.props.subtitle} onChange={(event) => onChange({ ...block, props: { ...block.props, subtitle: event.target.value } })} className={`${inputCls} min-h-[100px]`} />
            </div>
            <div>
              <label className={labelCls}>Button Text</label>
              <input value={block.props.buttonText} onChange={(event) => onChange({ ...block, props: { ...block.props, buttonText: event.target.value } })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Button Link</label>
              <input value={block.props.buttonLink} onChange={(event) => onChange({ ...block, props: { ...block.props, buttonLink: event.target.value } })} className={inputCls} dir="ltr" />
            </div>
            <div className="sm:col-span-2 rounded-lg border border-border bg-background p-3">
              <p className="mb-3 text-xs font-medium text-muted-foreground">Selected articles</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {articles.map((article) => (
                  <label key={article.slug} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={block.props.articleSlugs.includes(article.slug)}
                      onChange={() =>
                        onChange({
                          ...block,
                          props: {
                            ...block.props,
                            articleSlugs: block.props.articleSlugs.includes(article.slug)
                              ? block.props.articleSlugs.filter((slug) => slug !== article.slug)
                              : [...block.props.articleSlugs, article.slug],
                          },
                        })
                      }
                      className="h-4 w-4 accent-primary"
                    />
                    <span>{article.title}</span>
                  </label>
                ))}
              </div>
            </div>
          </>
        )}

        {block.type === "split_layout" && (
          <>
            <div className="sm:col-span-2">
              <label className={labelCls}>Title</label>
              <input value={block.props.title} onChange={(event) => onChange({ ...block, props: { ...block.props, title: event.target.value } })} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Text</label>
              <textarea value={block.props.text} onChange={(event) => onChange({ ...block, props: { ...block.props, text: event.target.value } })} className={`${inputCls} min-h-[140px]`} />
            </div>
            <div className="sm:col-span-2">
              <ImageUploadField label="Image" value={block.props.imageUrl} folder="page-builder/split-layout" onChange={(imageUrl) => onChange({ ...block, props: { ...block.props, imageUrl } })} />
            </div>
            <div>
              <label className={labelCls}>Image Alt</label>
              <input value={block.props.imageAlt} onChange={(event) => onChange({ ...block, props: { ...block.props, imageAlt: event.target.value } })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Image Side</label>
              <select value={block.props.imageSide} onChange={(event) => onChange({ ...block, props: { ...block.props, imageSide: event.target.value as "left" | "right" } })} className={inputCls}>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Button Text</label>
              <input value={block.props.buttonText} onChange={(event) => onChange({ ...block, props: { ...block.props, buttonText: event.target.value } })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Button Link</label>
              <input value={block.props.buttonLink} onChange={(event) => onChange({ ...block, props: { ...block.props, buttonLink: event.target.value } })} className={inputCls} dir="ltr" />
            </div>
          </>
        )}

        {block.type === "icon_cards" && (
          <>
            <div className="sm:col-span-2">
              <label className={labelCls}>Title</label>
              <input value={block.props.title} onChange={(event) => onChange({ ...block, props: { ...block.props, title: event.target.value } })} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Subtitle</label>
              <textarea value={block.props.subtitle} onChange={(event) => onChange({ ...block, props: { ...block.props, subtitle: event.target.value } })} className={`${inputCls} min-h-[100px]`} />
            </div>
            <div className="sm:col-span-2 space-y-3 rounded-lg border border-border bg-background p-3">
              {block.props.cards.map((card, index) => (
                <div key={`${block.id}-card-${index}`} className="grid gap-3 rounded-lg border border-border/60 bg-card p-3 sm:grid-cols-[90px_minmax(0,1fr)]">
                  <div>
                    <label className={labelCls}>Emoji</label>
                    <input value={card.emoji} onChange={(event) => onChange({ ...block, props: { ...block.props, cards: block.props.cards.map((current, cardIndex) => cardIndex === index ? { ...current, emoji: event.target.value } : current) } })} className={inputCls} />
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className={labelCls}>Card Title</label>
                      <input value={card.title} onChange={(event) => onChange({ ...block, props: { ...block.props, cards: block.props.cards.map((current, cardIndex) => cardIndex === index ? { ...current, title: event.target.value } : current) } })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Card Text</label>
                      <textarea value={card.text} onChange={(event) => onChange({ ...block, props: { ...block.props, cards: block.props.cards.map((current, cardIndex) => cardIndex === index ? { ...current, text: event.target.value } : current) } })} className={`${inputCls} min-h-[90px]`} />
                    </div>
                    <div>
                      <label className={labelCls}>Button Text</label>
                      <input value={card.buttonText || ""} onChange={(event) => onChange({ ...block, props: { ...block.props, cards: block.props.cards.map((current, cardIndex) => cardIndex === index ? { ...current, buttonText: event.target.value } : current) } })} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>Button Link</label>
                      <input value={card.buttonLink || "/"} onChange={(event) => onChange({ ...block, props: { ...block.props, cards: block.props.cards.map((current, cardIndex) => cardIndex === index ? { ...current, buttonLink: event.target.value } : current) } })} className={inputCls} dir="ltr" />
                    </div>
                  </div>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => onChange({ ...block, props: { ...block.props, cards: [...block.props.cards, { emoji: "🐾", title: "New card", text: "Add supporting text here.", buttonText: "", buttonLink: "/" }] } })}>
                <Plus className="h-4 w-4" />
                Add Card
              </Button>
            </div>
          </>
        )}

        {block.type === "contact_form" && (
          <>
            <div className="sm:col-span-2">
              <label className={labelCls}>Title</label>
              <input value={block.props.title} onChange={(event) => onChange({ ...block, props: { ...block.props, title: event.target.value } })} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Subtitle</label>
              <textarea value={block.props.subtitle} onChange={(event) => onChange({ ...block, props: { ...block.props, subtitle: event.target.value } })} className={`${inputCls} min-h-[100px]`} />
            </div>
            <div>
              <label className={labelCls}>Button Text</label>
              <input value={block.props.buttonText} onChange={(event) => onChange({ ...block, props: { ...block.props, buttonText: event.target.value } })} className={inputCls} />
            </div>
          </>
        )}

        {(block.type === "custom_product_ads" || block.type === "featured_products_cards") && (
          <>
            <div className="sm:col-span-2">
              <label className={labelCls}>Title</label>
              <input value={block.props.title} onChange={(event) => onChange({ ...block, props: { ...block.props, title: event.target.value } })} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Subtitle</label>
              <textarea value={block.props.subtitle} onChange={(event) => onChange({ ...block, props: { ...block.props, subtitle: event.target.value } })} className={`${inputCls} min-h-[100px]`} />
            </div>
            <div>
              <label className={labelCls}>Button Text</label>
              <input value={block.props.buttonText} onChange={(event) => onChange({ ...block, props: { ...block.props, buttonText: event.target.value } })} className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Button Link</label>
              <input value={block.props.buttonLink} onChange={(event) => onChange({ ...block, props: { ...block.props, buttonLink: event.target.value } })} className={inputCls} dir="ltr" />
            </div>
            <div className="sm:col-span-2 rounded-lg border border-border bg-background p-3">
              <p className="mb-3 text-xs font-medium text-muted-foreground">Selected products</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {products.map((product) => (
                  <label key={product.slug} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={block.props.productSlugs.includes(product.slug)}
                      onChange={() =>
                        onChange({
                          ...block,
                          props: {
                            ...block.props,
                            productSlugs: block.props.productSlugs.includes(product.slug)
                              ? block.props.productSlugs.filter((slug) => slug !== product.slug)
                              : [...block.props.productSlugs, product.slug],
                          },
                        })
                      }
                      className="h-4 w-4 accent-primary"
                    />
                    <span>{product.title}</span>
                  </label>
                ))}
              </div>
            </div>
          </>
        )}

        {block.type === "embed_code" && (
          <>
            <div className="sm:col-span-2">
              <label className={labelCls}>Title</label>
              <input value={block.props.title} onChange={(event) => onChange({ ...block, props: { ...block.props, title: event.target.value } })} className={inputCls} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Description</label>
              <textarea value={block.props.description} onChange={(event) => onChange({ ...block, props: { ...block.props, description: event.target.value } })} className={`${inputCls} min-h-[90px]`} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Embed Code</label>
              <textarea value={block.props.embedCode} onChange={(event) => onChange({ ...block, props: { ...block.props, embedCode: event.target.value } })} className={`${inputCls} min-h-[220px] font-mono text-xs`} dir="ltr" />
            </div>
          </>
        )}

        {block.type === "spacer" && (
          <div>
            <label className={labelCls}>Size</label>
            <select value={block.props.size} onChange={(event) => onChange({ ...block, props: { ...block.props, size: event.target.value as "sm" | "md" | "lg" } })} className={inputCls}>
              <option value="sm">Small</option>
              <option value="md">Medium</option>
              <option value="lg">Large</option>
            </select>
          </div>
        )}

        {block.type === "custom_css" && (
          <div className="sm:col-span-2">
            <label className={labelCls}>CSS</label>
            <textarea value={block.props.css} onChange={(event) => onChange({ ...block, props: { ...block.props, css: event.target.value } })} className={`${inputCls} min-h-[180px] font-mono text-xs`} dir="ltr" />
          </div>
        )}
      </div>
    </div>
  );
}

export default function UniversalBlocksAdmin() {
  const { getContent, setContent } = useCMS();
  const [selectedPageId, setSelectedPageId] = useState(sitePageRegistry[0]?.id || "home");
  const [selectedZone, setSelectedZone] = useState<"full" | "before" | "after">("full");
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [pageBlocks, setPageBlocks] = useState<Record<string, GenericBlock[]>>({});
  const [customPages, setCustomPages] = useState<CustomBuilderPage[]>([]);
  const [editingCustomPageId, setEditingCustomPageId] = useState<string | null>(null);
  const [newBlockType, setNewBlockType] = useState<GenericBlockType>("headline");

  useEffect(() => {
    const initialPageBlocks: Record<string, GenericBlock[]> = {};
    sitePageRegistry.forEach((page) => {
      initialPageBlocks[fullPageContentKey(page.id)] = normalizeGenericBlocks(getContent(fullPageContentKey(page.id), null));
      initialPageBlocks[pageZoneContentKey(page.id, "before")] = normalizeGenericBlocks(getContent(pageZoneContentKey(page.id, "before"), null));
      initialPageBlocks[pageZoneContentKey(page.id, "after")] = normalizeGenericBlocks(getContent(pageZoneContentKey(page.id, "after"), null));
    });
    setPageBlocks(initialPageBlocks);
    setCustomPages(normalizeCustomPages(getContent(CUSTOM_PAGES_KEY, null)));
    void Promise.all([getProducts(), getArticles()]).then(([loadedProducts, loadedArticles]) => {
      setProducts(loadedProducts);
      setArticles(loadedArticles);
    });
  }, [getContent]);

  const currentZoneKey = selectedZone === "full" ? fullPageContentKey(selectedPageId) : pageZoneContentKey(selectedPageId, selectedZone);
  const currentBlocks = pageBlocks[currentZoneKey] || [];
  const editingCustomPage = customPages.find((page) => page.id === editingCustomPageId) || null;
  const supportsFullPage = selectedPageId === "home" || selectedPageId === "about" || selectedPageId === "contact";

  useEffect(() => {
    if (!supportsFullPage && selectedZone === "full") {
      setSelectedZone("before");
    }
  }, [selectedZone, supportsFullPage]);

  const saveZone = async () => {
    await setContent(currentZoneKey, currentBlocks);
    toast.success(selectedZone === "full" ? "Full page layout saved" : "Zone saved");
  };

  const saveCustomPages = async (pages: CustomBuilderPage[]) => {
    setCustomPages(pages);
    await setContent(CUSTOM_PAGES_KEY, pages);
  };

  const addBlockToZone = () => {
    setPageBlocks((current) => ({
      ...current,
      [currentZoneKey]: [...(current[currentZoneKey] || []), createGenericBlock(newBlockType)],
    }));
  };

  const importLegacyLayout = async () => {
    if (selectedPageId === "home") {
      const legacy = {
        heroTitle: getContent("hero_title", "PAWMATE"),
        heroSubtitle: getContent("hero_subtitle", "בשבילם, בשבילכם, במקום אחד."),
        heroDescription: getContent("hero_description", "הבית של כל מה שבעלי כלבים צריכים - מוצרים, שירותים, ידע וקהילה."),
        heroCta: getContent("hero_cta", "לגלות את העולם הכלבי"),
        heroImage: getContent("hero_image", ""),
        blogTitle: getContent("blog_section_title", "הבלוג של סאמר"),
        blogSubtitle: getContent("blog_section_subtitle", "טיפים, סיפורים ועצות מהכלבה הכי חכמה בשכונה"),
        shopTitle: getContent("shop_section_title", "החנות שלנו"),
        shopSubtitle: getContent("shop_section_subtitle", "מוצרים נבחרים שכל כלב (ובעליו) יאהבו"),
        servicesTitle: getContent("services_title", "מחפשים איש מקצוע?"),
        servicesSubtitle: getContent("services_subtitle", "מאלפים, וטרינרים, פנסיונים, מטפחים ועוד - הכל במקום אחד"),
        communityTitle: getContent("community_title", "נבחנו כבר מעל 500 כלבים ומצאו חבר לחיים"),
        communitySubtitle: getContent("community_subtitle", "הקהילה שלנו גדלה כל יום. הצטרפו למאות בעלי כלבים שכבר מצאו את הכל במקום אחד."),
      };
      const blocks = convertHomeSectionsToGenericBlocks(normalizeHomePageSections(getContent(HOME_PAGE_SECTIONS_KEY, null), legacy));
      setPageBlocks((current) => ({ ...current, [fullPageContentKey("home")]: blocks }));
      await setContent(fullPageContentKey("home"), blocks);
      toast.success("Legacy home content imported into the universal builder");
      return;
    }

    if (selectedPageId === "about") {
      const blocks = convertAboutSectionsToGenericBlocks(
        normalizeAboutSections(getContent(ABOUT_PAGE_SECTIONS_KEY, null), {
          title: getContent("about_title", "הסיפור שלנו"),
          subtitle: getContent("about_subtitle", "איך שלושה כלבים ובחורה אחת יצרו קהילה"),
          storyTitle: getContent("about_founder_title", "טל - המייסדת"),
          storyDescription: getContent("about_founder_desc", "טל היא בעלת כלבים מושבעת שגילתה שאין מקום אחד שמרכז את הכל."),
          imageUrl: getContent("about_team_image", ""),
          missionTitle: getContent("about_mission_title", "המשימה שלנו"),
          missionDescription: getContent("about_mission_desc", "ליצור מקום מרכזי לכל מה שבעלי כלבים צריכים."),
          dogs: [
            { emoji: "🌞", name: getContent("about_dog_summer_name", "סאמר"), description: getContent("about_dog_summer_desc", "גולדן רטריבר עם לב ענק.") },
            { emoji: "🚀", name: getContent("about_dog_rocket_name", "רוקט"), description: getContent("about_dog_rocket_desc", "בודק הצעצועים הרשמי של המותג.") },
            { emoji: "🐾", name: getContent("about_dog_milo_name", "מילו"), description: getContent("about_dog_milo_desc", "מומחה טיפוח ותזונה עם אישיות ענקית.") },
          ],
        }),
      );
      setPageBlocks((current) => ({ ...current, [fullPageContentKey("about")]: blocks }));
      await setContent(fullPageContentKey("about"), blocks);
      toast.success("Legacy about content imported into the universal builder");
      return;
    }

    if (selectedPageId === "contact") {
      const blocks = convertContactSectionsToGenericBlocks(
        normalizeContactSections(getContent(CONTACT_PAGE_SECTIONS_KEY, null), {
          title: getContent("contact_title", "צור קשר"),
          subtitle: getContent("contact_subtitle", "רוצים להצטרף למדריך השירותים? מלאו את הטופס ונחזור אליכם!"),
          buttonText: getContent("contact_button_text", "שלחו הודעה"),
        }),
      );
      setPageBlocks((current) => ({ ...current, [fullPageContentKey("contact")]: blocks }));
      await setContent(fullPageContentKey("contact"), blocks);
      toast.success("Legacy contact content imported into the universal builder");
    }
  };

  const addCustomPage = async () => {
    const nextPages = [...customPages, createCustomBuilderPage()];
    await saveCustomPages(nextPages);
    setEditingCustomPageId(nextPages[nextPages.length - 1].id);
  };

  const updateCustomPage = async (pageId: string, updater: (page: CustomBuilderPage) => CustomBuilderPage) => {
    const nextPages = customPages.map((page) => (page.id === pageId ? updater(page) : page));
    await saveCustomPages(nextPages);
  };

  const removeCustomPage = async (pageId: string) => {
    const nextPages = customPages.filter((page) => page.id !== pageId);
    await saveCustomPages(nextPages);
    if (editingCustomPageId === pageId) setEditingCustomPageId(null);
  };

  const pageLabel = useMemo(
    () => sitePageRegistry.find((page) => page.id === selectedPageId)?.displayName ?? selectedPageId,
    [selectedPageId],
  );

  return (
    <div className="space-y-8">
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-foreground">Universal Blocks</h3>
            <p className="mt-1 text-sm text-muted-foreground">Add generic components to any page zone, and create fully custom pages at `/pages/:slug`.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={saveZone}><Save className="h-4 w-4" />Save Zone</Button>
            <Button variant="cta" onClick={addCustomPage}><Plus className="h-4 w-4" />New Page</Button>
          </div>
        </div>
      </div>

      <div className={cardCls}>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
          <div>
            <label className={labelCls}>Page</label>
            <select value={selectedPageId} onChange={(event) => setSelectedPageId(event.target.value)} className={inputCls}>
              {sitePageRegistry.map((page) => (
                <option key={page.id} value={page.id}>{page.displayName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Zone</label>
            <select value={selectedZone} onChange={(event) => setSelectedZone(event.target.value as "full" | "before" | "after")} className={inputCls}>
              <option value="full" disabled={!supportsFullPage}>Full Page Layout</option>
              <option value="before">Before Main Content</option>
              <option value="after">After Main Content</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Component</label>
            <select value={newBlockType} onChange={(event) => setNewBlockType(event.target.value as GenericBlockType)} className={inputCls}>
              {Object.values(genericBlockRegistry).map((block) => (
                <option key={block.internalId} value={block.internalId}>{block.displayName}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <Button variant="warm" onClick={addBlockToZone}><Plus className="h-4 w-4" />Add</Button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Editing {selectedZone === "full" ? "full page layout" : `zone: ${selectedZone}`} on `{pageLabel}`</p>
          {selectedZone === "full" && supportsFullPage ? (
            <Button variant="outline" size="sm" onClick={() => void importLegacyLayout()}>
              <Plus className="h-4 w-4" />
              Import Legacy Layout
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-4">
        {currentBlocks.map((block) => (
          <BlockEditor
            key={block.id}
            block={block}
            products={products}
            articles={articles}
            onChange={(next) => setPageBlocks((current) => ({ ...current, [currentZoneKey]: current[currentZoneKey].map((item) => item.id === block.id ? next : item) }))}
            onRemove={() => setPageBlocks((current) => ({ ...current, [currentZoneKey]: current[currentZoneKey].filter((item) => item.id !== block.id) }))}
            onToggle={(enabled) => setPageBlocks((current) => ({ ...current, [currentZoneKey]: current[currentZoneKey].map((item) => item.id === block.id ? { ...item, enabled } : item) }))}
            onMoveUp={() => setPageBlocks((current) => ({ ...current, [currentZoneKey]: moveByOffset(current[currentZoneKey], current[currentZoneKey].findIndex((item) => item.id === block.id), -1) }))}
            onMoveDown={() => setPageBlocks((current) => ({ ...current, [currentZoneKey]: moveByOffset(current[currentZoneKey], current[currentZoneKey].findIndex((item) => item.id === block.id), 1) }))}
            canMoveUp={currentBlocks[0]?.id !== block.id}
            canMoveDown={currentBlocks[currentBlocks.length - 1]?.id !== block.id}
            onDragStart={() => setDraggedBlockId(block.id)}
            onDrop={() => {
              if (!draggedBlockId) return;
              setPageBlocks((current) => ({ ...current, [currentZoneKey]: moveByDrag(current[currentZoneKey], draggedBlockId, block.id) }));
              setDraggedBlockId(null);
            }}
          />
        ))}
        {currentBlocks.length === 0 ? <div className={cardCls}><p className="text-sm text-muted-foreground">No generic blocks in this zone yet.</p></div> : null}
      </div>

      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-foreground">Custom Pages</h3>
            <p className="mt-1 text-sm text-muted-foreground">Create new marketing pages rendered from universal blocks.</p>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {customPages.map((page) => (
            <Button key={page.id} variant={editingCustomPageId === page.id ? "cta" : "outline"} onClick={() => setEditingCustomPageId(page.id)}>
              {page.title}
            </Button>
          ))}
        </div>

        {editingCustomPage ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Title</label>
                <input value={editingCustomPage.title} onChange={(event) => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, title: event.target.value }))} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Slug</label>
                <input value={editingCustomPage.slug} onChange={(event) => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, slug: event.target.value.trim().toLowerCase().replace(/\s+/g, "-") }))} className={inputCls} dir="ltr" />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Description</label>
                <textarea value={editingCustomPage.description} onChange={(event) => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, description: event.target.value }))} className={`${inputCls} min-h-[90px]`} />
              </div>
              <div>
                <label className={labelCls}>SEO Title</label>
                <input value={editingCustomPage.seoTitle} onChange={(event) => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, seoTitle: event.target.value }))} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>SEO Description</label>
                <input value={editingCustomPage.seoDescription} onChange={(event) => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, seoDescription: event.target.value }))} className={inputCls} />
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, blocks: [...page.blocks, createGenericBlock(newBlockType)] }))}>
                <Plus className="h-4 w-4" />
                Add Block
              </Button>
              <Button variant="destructive" onClick={() => void removeCustomPage(editingCustomPage.id)}>
                <Trash2 className="h-4 w-4" />
                Delete Page
              </Button>
            </div>

            <div className="space-y-4">
              {editingCustomPage.blocks.map((block) => (
                <BlockEditor
                  key={block.id}
                  block={block}
                  products={products}
                  articles={articles}
                  onChange={(next) => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, blocks: page.blocks.map((item) => item.id === block.id ? next : item) }))}
                  onRemove={() => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, blocks: page.blocks.filter((item) => item.id !== block.id) }))}
                  onToggle={(enabled) => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, blocks: page.blocks.map((item) => item.id === block.id ? { ...item, enabled } : item) }))}
                  onMoveUp={() => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, blocks: moveByOffset(page.blocks, page.blocks.findIndex((item) => item.id === block.id), -1) }))}
                  onMoveDown={() => void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, blocks: moveByOffset(page.blocks, page.blocks.findIndex((item) => item.id === block.id), 1) }))}
                  canMoveUp={editingCustomPage.blocks[0]?.id !== block.id}
                  canMoveDown={editingCustomPage.blocks[editingCustomPage.blocks.length - 1]?.id !== block.id}
                  onDragStart={() => setDraggedBlockId(block.id)}
                  onDrop={() => {
                    if (!draggedBlockId) return;
                    void updateCustomPage(editingCustomPage.id, (page) => ({ ...page, blocks: moveByDrag(page.blocks, draggedBlockId, block.id) }));
                    setDraggedBlockId(null);
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Select a custom page to edit it, or create a new one.</p>
        )}
      </div>
    </div>
  );
}


