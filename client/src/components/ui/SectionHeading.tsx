interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
}

export function SectionHeading({ eyebrow, title, description }: SectionHeadingProps) {
  return (
    <div className="mb-5 max-w-2xl animate-fade-up">
      <p className="section-eyebrow">{eyebrow}</p>
      <h2 className="mt-1.5 font-display text-2xl font-semibold text-ink sm:text-3xl">{title}</h2>
      {description ? <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p> : null}
    </div>
  );
}
