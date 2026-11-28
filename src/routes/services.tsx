import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CategoryIcon } from "@/components/site/category-icon";
import { PageHeader } from "@/components/site/page-header";
import { categoriesQuery, companiesQuery } from "@/lib/queries";
import { formatPrice } from "@/lib/format";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "الخدمات — لبّيني" },
      { name: "description", content: "جميع الخدمات المنزلية المتاحة مع أسعارها والشركات التي تقدمها." },
      { property: "og:title", content: "الخدمات — لبّيني" },
      { property: "og:description", content: "تنظيف، كهرباء، صيانة، وتكييف بأسعار واضحة." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(categoriesQuery), context.queryClient.ensureQueryData(companiesQuery)]),
  component: ServicesPage,
});

function ServicesPage() {
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: companies } = useSuspenseQuery(companiesQuery);

  return (
    <>
      <PageHeader eyebrow="الخدمات" title="كل ما يحتاجه بيتك" subtitle="أسعار واضحة لكل خدمة، اختر ما يناسبك واحجز مباشرة." />
      <div className="container-page space-y-14 py-12">
        {categories.map((cat) => {
          const items = companies.filter((c) => c.category_id === cat.id).flatMap((c) => c.services.map((s) => ({ ...s, company: c })));
          return (
            <section key={cat.id}>
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-gold-gradient text-accent-foreground"><CategoryIcon name={cat.icon} className="h-6 w-6" /></span>
                <div>
                  <h2 className="text-2xl font-bold">{cat.name}</h2>
                  <p className="text-sm text-muted-foreground">{cat.description}</p>
                </div>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((s) => (
                  <div key={s.id} className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-card">
                    <h3 className="font-bold">{s.name}</h3>
                    <Link to="/companies/$id" params={{ id: s.company.id }} className="text-sm text-muted-foreground hover:text-primary">{s.company.name}</Link>
                    <p className="mt-2 text-sm text-muted-foreground">{s.description}</p>
                    <div className="mt-auto flex items-center justify-between pt-4">
                      <span className="font-bold text-primary">{formatPrice(Number(s.price))}</span>
                      <Link to="/bookings" search={{ company: s.company.id, service: s.id }} className="rounded-full bg-primary px-4 py-1.5 text-sm text-primary-foreground hover:bg-primary/90">احجز</Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
