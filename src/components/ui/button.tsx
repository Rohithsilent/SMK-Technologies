import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[4px] font-medium transition-[background-color,border-color,color,transform,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border border-transparent bg-primary text-primary-foreground hover:-translate-y-px hover:bg-[var(--coral-fill)] hover:text-white hover:shadow-[0_10px_26px_-4px_rgba(250,64,40,0.4)] light:hover:shadow-[0_10px_26px_-4px_rgba(250,64,40,0.34)]",
        accent:
          "border border-transparent bg-[var(--coral-fill)] text-white hover:-translate-y-px hover:bg-[var(--coral-fill-hover)] hover:shadow-[0_10px_26px_-4px_rgba(250,64,40,0.38)]",
        outline:
          "border border-border bg-transparent text-foreground hover:border-accent hover:text-path-accent",
        secondary:
          "border border-border bg-secondary/45 text-foreground hover:border-accent hover:bg-[var(--coral-bg)] hover:text-foreground",
        glass:
          "border border-border bg-secondary/65 text-foreground backdrop-blur-md hover:-translate-y-px hover:border-accent hover:bg-[var(--coral-bg)] hover:text-[var(--coral-ink)] light:bg-background/85",
        ghost: "text-foreground hover:bg-foreground/[0.08]",
      },
      size: {
        default: "h-10 px-5 text-[15px]",
        xs: "h-8 px-3 text-[13px]",
        sm: "h-9 px-4 text-sm",
        lg: "min-h-13 px-8 text-[15px] sm:px-10 sm:py-4 sm:text-base",
        icon: "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
