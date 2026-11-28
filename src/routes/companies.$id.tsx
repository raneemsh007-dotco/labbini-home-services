import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock, Mail, MapPin, Phone, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CompanyMark } from "@/components/site/logo";
import { companyQuery } from "@/lib/queries";
import { formatPrice } from "@/lib/format";

export const Route = createFileRoute("/companies/$id")({
  loader: async ({ context, params }) => {
    const company = await context.queryClient.ensureQueryData(companyQuery(params.id));
    if (!company) throw notFound();
    return { name: company.name, description: company.description };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} — لبّيني` },
          { name: "description", content: loaderData.description },
          { property: "og:title", content: `${loaderData.name} — لبّيني` },
          { property: "og:description", content: loaderData.description },
        ]
      : [{ title: "غير متاح — لبّيني" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl font-bold">الشركة غير موجودة</h1>
      <Link to="/companies" search={{}} className="mt-4 inline-block text-primary underline">العودة للشركات</Link>
    </div>
  ),
  component: CompanyPage,
});

function CompanyPage() {
  const { id } = Route.useParams();
  const { data: company } = useSuspenseQuery(companyQuery(id));
  if (!company) return null;

  return (
    <div className="container-page py-12">
      <Link to="/companies" search={{}} className="text-sm text-muted-foreground hover:text-primary">→ كل الشركات</Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <aside className="h-fit rounded-3xl border border-border bg-card p-7 shadow-card lg:sticky lg:top-24">
          <CompanyMark name={company.name} />
          <h1 className="mt-4 text-3xl font-bold">{company.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{company.categories?.name}</p>
          <p className="mt-2 flex items-center gap-1 text-sm font-semibold"><Star className="h-4 w-4 fill-gold text-gold" />{company.rating} من 5</p>
          <p className="mt-5 leading-8 text-muted-foreground">{company.description}</p>
          <ul className="mt-6 space-y-3 border-t border-border pt-5 text-sm">
            <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-primary" /><a href={`tel:${company.phone.replace(/\s/g, "")}`} dir="ltr">{company.phone}</a></li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-primary" />{company.email}</li>
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" />{company.city}، {company.address}</li>
          </ul>
        </aside>
        <section className="lg:col-span-2">
          <h2 className="text-2xl font-bold">الخدمات والأسعار</h2>
          <div className="mt-6 space-y-4">
            {company.services.map((s) => (
              <div key={s.id} className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 shadow-card sm:flex-row sm:items-center">
                <div className="flex-1">
                  <h3 className="text-lg font-bold">{s.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>
                  <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3.5 w-3.5" />{s.duration}</p>
                </div>
                <div className="flex items-center gap-4 sm:flex-col sm:items-end">
                  <span className="text-lg font-bold text-primary">{formatPrice(Number(s.price))}</span>
                  <Button asChild variant="gold" className="rounded-full px-6">
                    <Link to="/bookings" search={{ company: company.id, service: s.id }}>احجز الآن</Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
