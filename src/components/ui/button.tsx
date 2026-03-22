import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium ring-offset-background transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 shadow-sm",
  {
    variants: {
      variant: {
        default: "border border-[var(--button-type-1-border)] bg-[var(--button-type-1-bg)] text-[var(--button-type-1-text)] hover:bg-[var(--button-type-1-hover)]",
        primary: "border border-[var(--button-type-1-border)] bg-[var(--button-type-1-bg)] text-[var(--button-type-1-text)] hover:bg-[var(--button-type-1-hover)]",
        type1: "border border-[var(--button-type-1-border)] bg-[var(--button-type-1-bg)] text-[var(--button-type-1-text)] hover:bg-[var(--button-type-1-hover)]",
        type2: "border border-[var(--button-type-2-border)] bg-[var(--button-type-2-bg)] text-[var(--button-type-2-text)] hover:bg-[var(--button-type-2-hover)]",
        type3: "border border-[var(--button-type-3-border)] bg-[var(--button-type-3-bg)] text-[var(--button-type-3-text)] hover:bg-[var(--button-type-3-hover)]",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-[var(--button-type-2-border)] bg-[var(--button-type-2-bg)] text-[var(--button-type-2-text)] hover:bg-[var(--button-type-2-hover)]",
        secondary: "border border-[var(--button-type-3-border)] bg-[var(--button-type-3-bg)] text-[var(--button-type-3-text)] hover:bg-[var(--button-type-3-hover)]",
        soft: "border border-[var(--button-type-3-border)] bg-[var(--button-type-3-bg)] text-[var(--button-type-3-text)] hover:bg-[var(--button-type-3-hover)]",
        ghost: "bg-transparent shadow-none hover:bg-muted hover:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        cta: "border border-[var(--button-type-1-border)] bg-[var(--button-type-1-bg)] text-[var(--button-type-1-text)] hover:bg-[var(--button-type-1-hover)] font-display font-semibold",
        warm: "border border-[var(--button-type-2-border)] bg-[var(--button-type-2-bg)] text-[var(--button-type-2-text)] hover:bg-[var(--button-type-2-hover)]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
