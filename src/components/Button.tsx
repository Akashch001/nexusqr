import { Button as KobalteButton } from "@kobalte/core/button";
import { type JSX, type Ref } from "solid-js";

/**
 * Button Variants
 * - primary: Main CTA, brand primary color
 * - secondary: Secondary actions, brand secondary color
 * - accent: Creative/playful actions, brand accent color
 * - outline: Subtle actions, border only
 * - ghost: Minimal actions, no border
 * - destructive: Dangerous actions, error color
 */
type Variant = "primary" | "secondary" | "accent" | "outline" | "ghost" | "destructive";

/**
 * Button Sizes
 * - sm: Compact, for dense UIs
 * - md: Default, standard touch target
 * - lg: Prominent, for hero CTAs
 */
type Size = "sm" | "md" | "lg";

type BaseProps = {
  class?: string;
  onClick?: () => void;
  onMouseDown?: () => void;
  children: JSX.Element;
  title?: string;
  disabled?: boolean;
  ref?: Ref<HTMLButtonElement>;
  "aria-label"?: string;
  "aria-expanded"?: boolean;
  "aria-haspopup"?: boolean;
  "aria-controls"?: string;
};

export type ButtonProps = BaseProps & {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  loading?: boolean;
  leftIcon?: JSX.Element;
  rightIcon?: JSX.Element;
};

const variantClasses: Record<Variant, string> = {
  primary: "bg-brand-primary text-white hover:bg-brand-primary-hover active:bg-brand-primary-hover/90 focus-visible:ring-brand-primary/40",
  secondary: "bg-brand-secondary text-white hover:bg-brand-secondary-hover active:bg-brand-secondary-hover/90 focus-visible:ring-brand-secondary/40",
  accent: "bg-brand-accent text-neutral-900 hover:bg-brand-accent-hover active:bg-brand-accent-hover/90 focus-visible:ring-brand-accent/40 dark:text-neutral-0",
  outline: "bg-transparent border-2 border-border hover:bg-neutral-50 dark:hover:bg-neutral-800 active:bg-neutral-100 dark:active:bg-neutral-700 focus-visible:ring-brand-primary/40",
  ghost: "bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800 active:bg-neutral-200 dark:active:bg-neutral-700 focus-visible:ring-brand-primary/40",
  destructive: "bg-semantic-error text-white hover:bg-red-600 active:bg-red-700 focus-visible:ring-semantic-error/40",
};

const sizeClasses: Record<Size, string> = {
  sm: "px-3 py-1.5 text-body-sm gap-1.5",
  md: "px-4 py-2 text-body gap-2",
  lg: "px-6 py-3 text-body-lg gap-2.5",
};

const baseClasses = "inline-flex items-center justify-center font-medium rounded-lg transition-all duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:(opacity-50 pointer-events-none cursor-not-allowed) active:scale-[0.98]";

export function Button(props: ButtonProps) {
  const {
    variant = "primary",
    size = "md",
    fullWidth = false,
    loading = false,
    leftIcon,
    rightIcon,
    class: className = "",
    disabled,
    children,
    ...rest
  } = props;

  const isDisabled = disabled || loading;

  return (
    <KobalteButton
      classList={{
        [baseClasses]: true,
        [variantClasses[variant]]: true,
        [sizeClasses[size]]: true,
        "w-full": fullWidth,
        "opacity-50 cursor-wait": loading,
      }}
      disabled={isDisabled}
      onMouseDown={props.onMouseDown}
      onClick={props.onClick}
      ref={props.ref}
      title={props.title}
      aria-label={props["aria-label"]}
      aria-expanded={props["aria-expanded"]}
      aria-haspopup={props["aria-haspopup"]}
      aria-controls={props["aria-controls"]}
      {...rest}
    >
      {loading && (
        <svg class="animate-spin h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" fill="none" />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      )}
      {!loading && leftIcon && <span class="flex-shrink-0" aria-hidden="true">{leftIcon}</span>}
      <span class="flex-1 text-center">{children}</span>
      {!loading && rightIcon && <span class="flex-shrink-0" aria-hidden="true">{rightIcon}</span>}
    </KobalteButton>
  );
}

/**
 * Legacy FlatButton - kept for backward compatibility
 * @deprecated Use Button with variant="outline"
 */
export function FlatButton(props: BaseProps) {
  return (
    <Button variant="outline" size="md" {...props} />
  );
}

/**
 * Legacy FillButton - kept for backward compatibility
 * @deprecated Use Button with variant="primary"
 */
export function FillButton(props: BaseProps) {
  return (
    <Button variant="primary" size="md" {...props} />
  );
}

export type ToggleProps = {
  value: boolean;
  onClick?: () => void;
  onMouseDown?: () => void;
  children: JSX.Element;
  class?: string;
  disabled?: boolean;
};

export function ToggleButton(props: ToggleProps) {
  const { value, class: className = "", disabled, children, ...rest } = props;

  return (
    <Button
      variant={value ? "primary" : "outline"}
      size="md"
      class={className}
      disabled={disabled}
      aria-pressed={value}
      onClick={props.onClick}
      onMouseDown={props.onMouseDown}
      {...rest}
    >
      {children}
    </Button>
  );
}