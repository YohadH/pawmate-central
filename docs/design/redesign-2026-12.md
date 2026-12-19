# PawMate redesign — design direction (PAW-DESIGN-1, 2026-12)

**Feel:** a calm, expert dog-care practice, not a marketplace template. Warm paper tones,
earthy brown, one fresh green for "this fits your dog". Friendly but grown-up, never cute.
**What the design has to do:** every screen moves the owner toward one action: *tell us
about your dog → see who fits, and why → contact directly*. The "why this match" box is
the most important thing on the results screen, so it gets the brand's only bright colour.

## Palette (tokens in `src/index.css`, mapped in `tailwind.config.ts`)
Brown, beige, light green, black. **No pink, rose or fuchsia anywhere.**

| Token | Hex | Use |
|---|---|---|
| `--background` | #F8F3EA | cream page |
| `--card` | #FFFDF8 | cards, inputs |
| `--foreground` (ink) | #221B16 | text, footer background |
| `--primary` (brand brown) | #6E4B2E | main CTA, wordmark, links |
| `--brown-deep` | #5A3C24 | primary hover |
| `--secondary` (sand) | #EFE5D4 | quiet surfaces, inactive progress |
| `--muted` / `--muted-foreground` | #F2EADD / #66594C | soft fills / secondary text |
| `--accent` / `--accent-foreground` | #DCEBCF / #2E4F1F | light green: selected chips, fit score |
| `--leaf` | #5E8C3A | paw mark, check icons (decorative) |
| `--leaf-deep` | #2F5E2A | contact actions (WhatsApp / reveal), focus ring |
| `--leaf-soft` / `--leaf-text` | #EAF3E1 / #3F6B2A | "why this match" panels / green text |
| `--warning` / `--warning-foreground` | #FDF3DC / #6B4300 | provider warnings ("does not accept…") |
| `--destructive` | #B3261E | errors, emergency |
| `--border` / `--input` | #E5D9C6 / #968263 | dividers / form-field borders (3:1) |

**Contrast (computed in the browser):** `node scripts/qa/contrast-check.mjs`. All 18 main
pairs pass WCAG AA: text ≥ 4.5:1, non-text UI ≥ 3:1. For example, primary button 7.5,
contact button 7.6, muted text on page 6.1, fit chip 7.5, warning 7.8, focus ring 6.9,
input border 3.6.

Note: the admin theme settings (`cms_site_theme_settings`) can still override
`--background/--card/--foreground/--muted-foreground` and the button variables at runtime.
If the live CMS has saved values, they win over these tokens.

## Type
- **Wordmark / Latin / numbers:** Poppins 600–700 (`font-brand`).
- **Hebrew headings:** `font-display` = Poppins → Rubik. Poppins has no Hebrew glyphs, so
  Hebrew falls through to Rubik and Latin and digits stay in Poppins. They share the same
  geometric, round feel.
- **Body:** Heebo 400/500/600, at least 15–16px. Inputs are 16px, so iOS does not zoom in.
- Scale (mobile → desktop): H1 34 → 54px / H2 28 → 36 / H3 20–24 / lead 18–20 / body 16 / small 14.
  Hebrew line height is 1.15–1.2 for headings and 1.75 for body text.

## Spacing, radius, shadow
- Spacing on a 4px base. Sections use `section-padding` (48/64/80px), cards 20–32px, gaps 12–24px.
- Radius `--radius: 1rem`. Cards use `rounded-3xl` (24px), controls `rounded-xl`, chips are full pills.
- Shadows: `shadow-soft` (resting cards) and `shadow-lift` (hover, top match, hero image).
  Both are warm and ink-tinted, never grey.

## Components
- **Wordmark** (`BrandLogo.tsx`): two lines, "Paw" over "Mate", Poppins bold, brown. The two
  "a"s are drawn in SVG and line up on one axis: a green paw inside the "a" of Paw and a green
  open hand inside the "a" of Mate. It replaces the old heart-paw PNG in the header and footer,
  unless the CMS sets its own `logoUrl`.
- **Buttons:** `cta` (brown, the primary action), `contact` (deep green, for reveal / WhatsApp /
  call only), `outline`, `ghost`. Heights are 44/48/56px (`default/lg/xl`) for tap targets.
- **Chips:** pills at least 44px tall with `aria-pressed`. When selected: light green with a
  deep-green border and a check icon, so selection never depends on colour alone.
- **Match card:** score pill (light green / amber / sand by band), a progress bar, a "למה זה מתאים?"
  panel in leaf-soft with check icons, warnings in an amber box, and a full-width green
  contact button. The top match gets a deep-green header strip.
- **Provider "עובד/ת עם / לא מקבל/ת" panel:** built from the provider's declared acceptance
  fields (`providerDogFit.ts`). It is display only and shows nothing for undeclared fields.
- **Header:** sticky and translucent. The match CTA is always visible (hidden on the
  questionnaire itself). Favourites and profile move into the menu on small screens.
- **Footer:** ink background with a light-green "not sure who to choose?" CTA band on top.
  The band is hidden in the questionnaire and results flow.

## Imagery and illustration
Real dog photos (Summer, Milo, Rocket) in large rounded frames, with a tilted light-green
backing shape. No glassmorphism, no stock gradients over text. Icons are lucide line icons
in leaf on leaf-soft tiles. The paw-print motif is used sparingly: eyebrows, empty states and
the wordmark. Example UI (the hero chip and the home "why this match" card) is labelled "דוגמה"
so we never imply a real provider or a real number.

## Motion
150–250ms ease-out on colour and shadow. Cards lift by 2px on hover. Scroll reveals move
16px over 0.45s. Everything respects `prefers-reduced-motion` (global CSS plus
`useReducedMotion` in `ScrollReveal`).

## Accessibility and RTL
- A global `:focus-visible` outline (3px deep green, offset 2px).
- The wizard has a progressbar role with a step text, labelled chip groups, `htmlFor` on every
  input, and a sticky bottom nav on mobile.
- RTL: logical spacing (`ms-`, `ps-`), "back" arrows point right, numeric score pills are
  forced to `dir="ltr"` so "83/100" reads correctly.
- 390px: no horizontal scroll on any audited page (`qa/design/after/report.json`).

## Content changes that came with the redesign
- Home hero: the H1 is now the positioning line, with one primary CTA to `/dog-profile`. The
  CMS `ctaText/ctaLink` became a quiet secondary link. There are new CMS fields `headline` and
  `matchCtaText`.
- New CMS home sections: `how_it_works`, `categories` (tiles open `/dog-profile?category=…`,
  which preselects step 2) and `match_trust` (example card plus Tal's story teaser). Older saved
  layouts get these sections inserted once, after the hero. Disabling one sticks.
- The community fallback no longer claims "500 dogs" (the number was unverified).
