import { LoaderCircle } from "lucide-react";
import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Slot } from "radix-ui";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-[10px] text-[13px] font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20",
        outline:
          "border border-border bg-card text-foreground hover:bg-surface",
        blue: "bg-blue text-blue-foreground hover:bg-blue/90",
        ring: "border border-border bg-card text-foreground hover:bg-surface",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-8 rounded-lg px-3 py-1.5 has-[>svg]:px-2.5",
        xs: "h-6 gap-1 rounded-md px-2 text-xs has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-[30px] gap-1.5 px-[11px] text-xs has-[>svg]:px-2.5",
        lg: "h-10 px-6 has-[>svg]:px-4",
        pill: "h-8 gap-1.5 rounded-lg px-3 text-[13px] font-medium",
        "pill-sm": "h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium",
        icon: "size-9",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

// A button whose press does something that takes a while shows it: when
// onClick returns a promise (a post, a save), the button spins and takes no
// second press until it settles. `busy` does the same for work the page
// knows about from elsewhere (a state from the server).
function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  busy = false,
  children,
  disabled,
  onClick,
  ...props
}: Omit<React.ComponentProps<"button">, "onClick"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    // While what it started runs: a spinner before its words, and no
    // second press.
    busy?: boolean;
    // A promise it returns makes the button busy until it settles.
    onClick?: (event: React.MouseEvent<HTMLButtonElement>) => unknown;
  }) {
  const Comp = asChild ? Slot.Root : "button";
  const [pressed, press] = usePending(onClick);
  busy = busy || pressed;

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      className={cn(buttonVariants({ variant, size, className }))}
      onClick={press}
      {...props}
    >
      {/* A link button (asChild) passes its one child on as it is. */}
      {asChild ? (
        children
      ) : (
        <>
          {busy && (
            <LoaderCircle aria-hidden className="size-3.5 animate-spin" />
          )}
          {children}
        </>
      )}
    </Comp>
  );
}

// Runs the press; true while the promise it returned has not settled. Its
// failure is the caller's to show (it is caught here only so it is not
// unhandled).
function usePending(
  onClick:
    ((event: React.MouseEvent<HTMLButtonElement>) => unknown) | undefined,
): [boolean, (event: React.MouseEvent<HTMLButtonElement>) => void] {
  const [pending, setPending] = React.useState(false);
  const alive = React.useRef(true);
  React.useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const press = (event: React.MouseEvent<HTMLButtonElement>) => {
    const ran = onClick?.(event);
    if (!(ran instanceof Promise)) return;
    setPending(true);
    ran
      .catch(() => {})
      .finally(() => {
        if (alive.current) setPending(false);
      });
  };
  return [pending, press];
}

export { Button, buttonVariants };
