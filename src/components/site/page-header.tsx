export function PageHeader({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return (
    <section className="border-b border-border bg-secondary/50">
      <div className="container-page py-14 text-center animate-rise">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-3 text-4xl font-bold md:text-5xl">{title}</h1>
        {subtitle && <p className="mx-auto mt-4 max-w-2xl leading-8 text-muted-foreground">{subtitle}</p>}
      </div>
    </section>
  );
}
