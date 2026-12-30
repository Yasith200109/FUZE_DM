import type { ButtonHTMLAttributes } from "react";

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: "md" | "sm";
}

export function IconButton({
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}: IconButtonProps) {
  const classes = [
    "icon-button",
    "fuze-icon-button",
    size === "sm" ? "tiny" : "",
    className,
  ].filter(Boolean).join(" ");

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
