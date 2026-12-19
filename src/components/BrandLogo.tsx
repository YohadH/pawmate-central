import { cn } from "@/lib/utils";

/**
 * PawMate wordmark (PRODUCT-SPEC "Brand & story"): two lines, "Paw" over "Mate",
 * Poppins, brown text, a green dog-paw inside the "a" of Paw and a green human hand
 * inside the "a" of Mate, both "a"s aligned on one vertical axis.
 *
 * The two "a"s are drawn as inline SVG (bowl + stem in brown, mark in leaf green) so
 * the mark sits exactly in the counter regardless of font metrics. The SVG baseline
 * is its bottom edge, so it aligns with the surrounding Poppins text baseline.
 */

const LetterA = ({ mark }: { mark: "paw" | "hand" }) => (
  <svg
    viewBox="0 0 60 56"
    aria-hidden="true"
    focusable="false"
    style={{ height: "0.56em", width: "0.6em", verticalAlign: "baseline", display: "inline-block" }}
  >
    {/* bowl + stem (Poppins-bold proportions: x-height ≈ 0.55em) */}
    <circle cx="27" cy="28" r="22.5" fill="none" stroke="currentColor" strokeWidth="11" />
    <rect x="44" y="0.5" width="11.5" height="55.5" rx="2" fill="currentColor" />
    <g fill="hsl(var(--leaf))">
      {mark === "paw" ? (
        <>
          <ellipse cx="27" cy="33" rx="7.4" ry="6.4" />
          <circle cx="17.6" cy="25" r="3.1" />
          <circle cx="23.2" cy="19.4" r="3.2" />
          <circle cx="30.8" cy="19.4" r="3.2" />
          <circle cx="36.4" cy="25" r="3.1" />
        </>
      ) : (
        <>
          <rect x="20.5" y="25" width="13" height="14" rx="5" />
          <rect x="20.6" y="15.5" width="3" height="13" rx="1.5" />
          <rect x="24.4" y="13.5" width="3" height="14" rx="1.5" />
          <rect x="28.2" y="14.5" width="3" height="13" rx="1.5" />
          <rect x="31.8" y="17.5" width="2.8" height="11" rx="1.4" />
          <rect x="13.5" y="26" width="3" height="10" rx="1.5" transform="rotate(-35 15 31)" />
        </>
      )}
    </g>
  </svg>
);

interface BrandLogoProps {
  className?: string;
  /** Font size of each line in px. */
  size?: number;
}

const BrandLogo = ({ className, size = 22 }: BrandLogoProps) => (
  <span
    role="img"
    aria-label="PawMate"
    dir="ltr"
    className={cn("inline-grid select-none font-brand font-bold text-primary", className)}
    style={{ fontSize: size, lineHeight: 0.92, gridTemplateColumns: "auto auto", letterSpacing: "-0.01em" }}
  >
    <span aria-hidden="true" className="text-right">P</span>
    <span aria-hidden="true">
      <LetterA mark="paw" />w
    </span>
    <span aria-hidden="true" className="text-right">M</span>
    <span aria-hidden="true">
      <LetterA mark="hand" />te
    </span>
  </span>
);

export default BrandLogo;
