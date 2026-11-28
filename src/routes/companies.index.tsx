import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CompanyCard } from "@/components/site/company-card";
import { PageHeader } from "@/components/site/page-header";
import { categoriesQuery, companiesQuery } from "@/lib/queries";

export const Route = createFileRoute("/companies/")({
  validateSearch: (s: Record<string, unknown>): { category?: string } =>
    typeof s["category"] === "string" ? { category: s["category"] } : {},
  head: () => ({
    meta: [
      { title: "الشركات — لبّيني" },
      { name: "description", content: "تصفح شركات الخدمات المنزلية حسب نوع الخدمة مع الأسعار ومعلومات التواصل." },
      { property: "og:title", content: "الشركات — لبّيني" },
      { property: "og:description", content: "شركات تنظيف وكهرباء وصيانة وتكييف موثوقة." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(categoriesQuery), context.queryClient.ensureQueryData(companiesQuery)]),
  component: CompaniesPage,
});

function CompaniesPage() {
  const { category } = Route.useSearch();
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const list = category ? companies.filter((c) => c.categories?.slug === category) : companies;
  const chip = "rounded-full border px-5 py-2 text-sm transition";

  return (
    <>
      <PageHeader eyebrow="الشركات" title="شركات نثق بها" subtitle="اختر نوع الخدمة لعرض الشركات المتخصصة وأسعارها." />
      <div className="container-page py-12">
        <div className="flex flex-wrap justify-center gap-2">
          <Link to="/companies" search={{}} className={`${chip} ${!category ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-secondary"}`}>الكل</Link>
          {categories.map((c) => (
            <Link key={c.id} to="/companies" search={{ category: c.slug }} className={`${chip} ${category === c.slug ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-secondary"}`}>
              {c.name}
            </Link>
          ))}
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {list.map((c) => <CompanyCard key={c.id} company={c} />)}
        </div>
        {list.length === 0 && <p className="mt-10 text-center text-muted-foreground">لا توجد شركات في هذا التصنيف حالياً.</p>}
      </div>
    </>
  );
}
