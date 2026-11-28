import { Link } from "@tanstack/react-router";
import { MapPin, Phone, Star } from "lucide-react";
import { CompanyMark } from "./logo";
import { formatPrice } from "@/lib/format";
import type { CompanyWithRelations } from "@/lib/queries";

export function CompanyCard({ company }: { company: CompanyWithRelations }) {
  const prices = company.services.map((s) => Number(s.price));
  const minPrice = prices.length ? Math.min(...prices) : 0;
  return (
    <article className="flex flex-col rounded-3xl border border-border bg-card p-6 shadow-card transition hover:-translate-y-1">
      <div className="flex items-start gap-4">
        <CompanyMark name={company.name} />
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-bold">{company.name}</h3>
          <p className="text-sm text-muted-foreground">{company.categories?.name}</p>
        </div>
        <span className="flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-sm font-semibold">
          <Star className="h-4 w-4 fill-gold text-gold" /> {company.rating}
        </span>
      </div>
      <p className="mt-4 line-clamp-2 text-sm leading-7 text-muted-foreground">{company.description}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {company.services.slice(0, 3).map((s) => (
          <span key={s.id} className="rounded-full border border-border px-3 py-1 text-xs">{s.name}</span>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{company.city}</span>
        <span className="flex items-center gap-1" dir="ltr"><Phone className="h-3.5 w-3.5" />{company.phone}</span>
      </div>
      <div className="mt-auto flex items-end justify-between border-t border-border pt-4 mt-6">
        <div>
          <p className="text-xs text-muted-foreground">تبدأ الأسعار من</p>
          <p className="font-bold text-primary">{formatPrice(minPrice)}</p>
        </div>
        <Link to="/companies/$id" params={{ id: company.id }} className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90">
          التفاصيل
        </Link>
      </div>
    </article>
  );
}
