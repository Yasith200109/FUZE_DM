import type { ReactNode } from "react";

export interface SectionHeadingProps {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
  className?: string;
}

export function SectionHeading({
  title,
  description,
  eyebrow,
  actions,
  className = "",
}: SectionHeadingProps) {
  const classes = ["fuze-section-heading", className].filter(Boolean).join(" ");

  return (
    <div className={classes}>
      <div className="fuze-section-heading__copy">
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="fuze-section-heading__actions">{actions}</div>}
    </div>
  );
}
