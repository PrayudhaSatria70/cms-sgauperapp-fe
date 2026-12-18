import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/utils/cn";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "outline";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", loading, icon, children, className, disabled, type = "button", ...props }, ref) => {
    const variantStyles: Record<ButtonVariant, string> = {
      primary: "bg-teal text-white hover:bg-teal-hover shadow-sm shadow-teal/15",
      secondary:
        "bg-white text-navy border border-border hover:bg-cyan/60 hover:border-teal/30 dark:bg-[#0D252E] dark:text-[#E6F4F7] dark:hover:bg-[#133440]",
      outline:
        "bg-transparent text-navy border border-border hover:bg-white dark:text-[#E6F4F7] dark:hover:bg-[#0D252E]",
      danger: "bg-danger text-white hover:bg-red-500 shadow-sm",
      ghost:
        "bg-transparent text-navy/80 hover:bg-navy/5 hover:text-navy dark:text-[#CBE3EA] dark:hover:bg-white/10 dark:hover:text-white",
    };
    const sizeStyles: Record<ButtonSize, string> = {
      sm: "h-8 px-2.5 text-xs gap-1.5 rounded-lg",
      md: "h-9 px-3.5 text-sm gap-2 rounded-lg",
      lg: "h-11 px-5 text-sm gap-2 rounded-xl",
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          "inline-flex items-center justify-center font-semibold transition-all duration-150 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon ? <span className="shrink-0">{icon}</span> : null}
        {children}
      </button>
    );
  },
);
Button.displayName = "Button";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-navy placeholder:text-navy/40 outline-none transition focus:border-teal focus:ring-2 focus:ring-cyan disabled:bg-surface disabled:text-navy/50 dark:bg-[#0A1F27] dark:text-[#E6F4F7] dark:placeholder:text-white/35",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-navy placeholder:text-navy/40 outline-none transition focus:border-teal focus:ring-2 focus:ring-cyan disabled:bg-surface disabled:text-navy/50 dark:bg-[#0A1F27] dark:text-[#E6F4F7] dark:placeholder:text-white/35",
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-navy outline-none transition focus:border-teal focus:ring-2 focus:ring-cyan disabled:bg-surface disabled:text-navy/50 dark:bg-[#0A1F27] dark:text-[#E6F4F7]",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = "Select";

export function Label({
  children,
  required,
  htmlFor,
  className,
}: {
  children: ReactNode;
  required?: boolean;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-navy/70 dark:text-[#A9CCD4]",
        className,
      )}
    >
      {children}
      {required ? <span className="ml-0.5 text-danger">*</span> : null}
    </label>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-danger">{message}</p>;
}

export function Card({ children, className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-white p-5 shadow-xs transition-all dark:bg-[#0D232B] dark:text-[#E6F4F7]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info" | "navy";

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  const toneMap: Record<BadgeTone, string> = {
    neutral: "bg-surface text-navy/80 border-border dark:bg-[#13313B] dark:text-[#D5EDF2]",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60",
    warning: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60",
    danger: "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60",
    info: "bg-cyan text-teal border-teal/20 dark:bg-[#0E3F4D] dark:text-[#7CD7E8] dark:border-teal/40",
    navy: "bg-navy/10 text-navy border-navy/15 dark:bg-teal/25 dark:text-[#DCF2F6] dark:border-teal/40",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        toneMap[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  badge,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-navy dark:text-white">{title}</h1>
          {badge}
        </div>
        {subtitle ? <p className="mt-1 text-sm text-navy/60 dark:text-[#9FC3CC]">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  hint,
  action,
}: {
  icon?: ReactNode;
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-white/80 px-6 py-12 text-center dark:bg-[#0D232B]/80">
      {icon ? (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-cyan/70 text-teal dark:bg-[#133C48] dark:text-[#7CD7E8]">
          {icon}
        </div>
      ) : null}
      <p className="font-display text-base font-semibold text-navy dark:text-white">{title}</p>
      {hint ? <p className="mt-1 max-w-md text-sm text-navy/60 dark:text-[#9FC3CC]">{hint}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
