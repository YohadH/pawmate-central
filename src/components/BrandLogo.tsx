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
          <rect x="20.8" y="26.5" width="12.4" height="12.5" rx="4.8" />
          <rect x="21" y="18.5" width="2.8" height="11" rx="1.4" />
          <rect x="24.6" y="16.8" width="2.8" height="12" rx="1.4" />
          <rect x="28.2" y="17.6" width="2.8" height="11" rx="1.4" />
          <rect x="31.6" y="20" width="2.6" height="9" rx="1.3" />
          <rect x="17.2" y="25.5" width="2.8" height="9" rx="1.4" transform="rotate(-38 18.6 30)" />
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
