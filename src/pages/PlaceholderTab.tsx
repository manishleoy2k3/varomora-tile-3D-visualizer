interface PlaceholderTabProps {
  title: string;
  description: string;
}

export function PlaceholderTab({ title, description }: PlaceholderTabProps) {
  return (
    <section className="mx-auto max-w-4xl px-4 py-12 pb-24 text-center sm:px-6">
      <div className="rounded-card border border-border bg-surface-elevated p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-ink sm:text-2xl">{title}</h1>
        <p className="mt-2 text-sm text-ink-muted sm:text-base">{description}</p>
      </div>
    </section>
  );
}
