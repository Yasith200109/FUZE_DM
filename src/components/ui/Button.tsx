import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "quiet";
export type ButtonSize = "md" | "sm";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
}

const variantClass: Record<ButtonVariant, string> = {
  primary: "primary-button",
  secondary: "secondary-button",
  quiet: "text-button",
};

export function Button({
  variant = "primary",
  size = "md",
  leadingIcon,
  trailingIcon,
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  const classes = [
    "fuze-button",
    `fuze-button--${variant}`,
    variantClass[variant],
    size === "sm" ? "small" : "",
    className,
  ].filter(Boolean).join(" ");

  return (
    <button type={type} className={classes} {...props}>
      {leadingIcon && <span className="fuze-button__icon" aria-hidden="true">{leadingIcon}</span>}
      {children}
      {trailingIcon && <span className="fuze-button__icon" aria-hidden="true">{trailingIcon}</span>}
    </button>
  );
}
