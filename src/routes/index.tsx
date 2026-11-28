import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarCheck, Search, ShieldCheck, Sparkle } from "lucide-react";
import heroImg from "@/assets/hero-home.jpg";
import { Button } from "@/components/ui/button";
import { CategoryIcon } from "@/components/site/category-icon";
import { CompanyCard } from "@/components/site/company-card";
import { categoriesQuery, companiesQuery } from "@/lib/queries";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "لبّيني — احجز خدماتك المنزلية بثقة" },
      { name: "description", content: "لبّيني يربطك بأفضل شركات التنظيف والكهرباء والصيانة والتكييف، احجز خدمتك في دقائق." },
      { property: "og:title", content: "لبّيني — احجز خدماتك المنزلية بثقة" },
      { property: "og:description", content: "أفضل شركات الخدمات المنزلية في مكان واحد." },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([context.queryClient.ensureQueryData(categoriesQuery), context.queryClient.ensureQueryData(companiesQuery)]),
  component: Index,
});

const steps = [
  { icon: Search, title: "تصفّح", text: "اختر نوع الخدمة واستعرض الشركات وأسعارها." },
  { icon: ShieldCheck, title: "قارن واختر", text: "اطّلع على تفاصيل الشركة وتقييمها وخدماتها." },
  { icon: CalendarCheck, title: "احجز", text: "حدّد الموعد المناسب وأكّد حجزك إلكترونياً." },
  { icon: Sparkle, title: "استمتع", text: "تابع حالة حجزك واستقبل الفريق في موعده." },
];

function Index() {
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: companies } = useSuspenseQuery(companiesQuery);
  const featured = companies.filter((c) => c.featured).slice(0, 3);

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <img src={heroImg} alt="صالة منزلية أنيقة ونظيفة" width={1600} height={1008} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="container-page flex min-h-[560px] flex-col justify-end pb-16 pt-28 text-deep-foreground md:min-h-[640px]">
          <div className="max-w-2xl animate-rise">
            <p className="eyebrow">منصة الخدمات المنزلية</p>
            <h1 className="mt-4 text-6xl font-bold leading-tight md:text-8xl">لبّيني</h1>
            <p className="mt-4 text-xl leading-9 opacity-90 md:text-2xl">
              بيتك يستحق الأفضل. نلبّي طلبك بأمهر شركات التنظيف والكهرباء والصيانة والتكييف.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="gold" size="lg" className="rounded-full px-8">
                <Link to="/services">استكشف الخدمات</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-full border-deep-foreground/40 bg-transparent px-8 text-deep-foreground hover:bg-deep-foreground/10 hover:text-deep-foreground">
                <Link to="/companies">تصفح الشركات</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <div className="text-center">
          <p className="eyebrow">التصنيفات</p>
          <h2 className="mt-2 text-3xl font-bold md:text-4xl">ماذا يحتاج بيتك اليوم؟</h2>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.map((c) => (
            <Link key={c.id} to="/companies" search={{ category: c.slug }} className="group rounded-3xl border border-border bg-card p-6 text-center shadow-card transition hover:-translate-y-1 hover:border-accent">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-secondary text-primary transition group-hover:bg-gold-gradient group-hover:text-accent-foreground">
                <CategoryIcon name={c.icon} className="h-7 w-7" />
              </span>
              <h3 className="mt-4 text-lg font-bold">{c.name}</h3>
              <p className="mt-1 text-xs leading-6 text-muted-foreground">{c.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-secondary/50 py-20">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">شركات مميزة</p>
              <h2 className="mt-2 text-3xl font-bold md:text-4xl">الأعلى تقييماً لدى عملائنا</h2>
            </div>
            <Link to="/companies" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">عرض كل الشركات ←</Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((c) => <CompanyCard key={c.id} company={c} />)}
          </div>
        </div>
      </section>

      <section className="container-page py-20">
        <div className="text-center">
          <p className="eyebrow">طريقة الاستخدام</p>
          <h2 className="mt-2 text-3xl font-bold md:text-4xl">أربع خطوات بسيطة</h2>
        </div>
        <ol className="mt-12 grid gap-6 md:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-3xl border border-border bg-card p-6 shadow-card">
              <span className="absolute left-5 top-4 font-display text-4xl font-bold text-accent/40">{i + 1}</span>
              <s.icon className="h-8 w-8 text-primary" strokeWidth={1.5} />
              <h3 className="mt-4 text-xl font-bold">{s.title}</h3>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
