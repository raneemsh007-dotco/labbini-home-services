import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/site/page-header";
import { supabase } from "@/integrations/supabase/client";
import { companiesQuery } from "@/lib/queries";
import { formatPrice, statusLabels, statusStyles } from "@/lib/format";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/bookings")({
  validateSearch: (s: Record<string, unknown>): { company?: string; service?: string } => ({
    ...(typeof s["company"] === "string" ? { company: s["company"] } : {}),
    ...(typeof s["service"] === "string" ? { service: s["service"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "حجوزاتي — لبّيني" },
      { name: "description", content: "احجز خدمة منزلية وتابع حجوزاتك الحالية والسابقة." },
      { property: "og:title", content: "حجوزاتي — لبّيني" },
      { property: "og:description", content: "إدارة حجوزاتك في لبّيني." },
    ],
  }),
  component: BookingsPage,
});

const times = ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00"];
const today = () => new Date().toISOString().slice(0, 10);

const bookingSchema = z.object({
  company_id: z.string().uuid("اختر الشركة"),
  service_id: z.string().uuid("اختر الخدمة"),
  booking_date: z.string().refine((d) => d >= today(), "اختر تاريخاً من اليوم فصاعداً"),
  booking_time: z.string().refine((t) => times.includes(t), "اختر الوقت"),
  address: z.string().trim().min(5, "أدخل العنوان بالتفصيل").max(300),
  notes: z.string().trim().max(500),
});


function BookingsPage() {
  const search = Route.useSearch();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: companies = [] } = useQuery(companiesQuery);
  const [companyId, setCompanyId] = useState(search.company ?? "");
  const [serviceId, setServiceId] = useState(search.service ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setCompanyId(search.company ?? "");
    setServiceId(search.service ?? "");
  }, [search.company, search.service]);

  const company = companies.find((c) => c.id === companyId);
  const service = company?.services.find((s) => s.id === serviceId);

  const { data: bookings = [] } = useQuery({
    queryKey: ["my-bookings", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*, companies(name), services(name, price)")
        .eq("user_id", user!.id)
        .order("booking_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const [current, past] = useMemo(() => {
    const t = today();
    const isCurrent = (b: (typeof bookings)[number]) => b.booking_date >= t && (b.status === "pending" || b.status === "confirmed");
    return [bookings.filter(isCurrent), bookings.filter((b) => !isCurrent(b))];
  }, [bookings]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!user) return;
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const p = bookingSchema.safeParse({ ...values, company_id: companyId, service_id: serviceId });
    if (!p.success) { toast.error(p.error.issues[0]?.message); return; }
    if (!window.confirm(`تأكيد حجز «${service?.name}» لدى ${company?.name} بتاريخ ${p.data.booking_date} الساعة ${p.data.booking_time}؟`)) return;
    setSaving(true);
    const { error } = await supabase.from("bookings").insert({ ...p.data, user_id: user.id });
    setSaving(false);
    if (error) { toast.error("تعذّر إتمام الحجز"); return; }
    toast.success("تم إرسال حجزك بنجاح، بانتظار تأكيد الشركة");
    form.reset();
    setServiceId("");
    qc.invalidateQueries({ queryKey: ["my-bookings"] });
  }

  async function cancel(id: string) {
    if (!window.confirm("هل تريد إلغاء هذا الحجز؟")) return;
    const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id);
    if (error) { toast.error("تعذّر إلغاء الحجز"); return; }
    toast.success("تم إلغاء الحجز");
    qc.invalidateQueries({ queryKey: ["my-bookings"] });
  }

  const select = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

  return (
    <>
      <PageHeader eyebrow="الحجوزات" title="احجز خدمتك" subtitle="اختر الشركة والخدمة والموعد، وتابع حجوزاتك من هنا." />
      <div className="container-page grid gap-8 py-12 lg:grid-cols-5">
        <form onSubmit={onSubmit} className="h-fit space-y-4 rounded-3xl border border-border bg-card p-7 shadow-card lg:col-span-2">
          <h2 className="text-xl font-bold">حجز جديد</h2>
          <div className="space-y-2">
            <Label htmlFor="company">الشركة</Label>
            <select id="company" className={select} value={companyId} onChange={(e) => { setCompanyId(e.target.value); setServiceId(""); }}>
              <option value="">اختر الشركة</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.categories?.name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="service">الخدمة</Label>
            <select id="service" className={select} value={serviceId} onChange={(e) => setServiceId(e.target.value)} disabled={!company}>
              <option value="">اختر الخدمة</option>
              {company?.services.map((s) => <option key={s.id} value={s.id}>{s.name} — {formatPrice(Number(s.price))}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label htmlFor="booking_date">التاريخ</Label><Input id="booking_date" name="booking_date" type="date" min={today()} required /></div>
            <div className="space-y-2">
              <Label htmlFor="booking_time">الوقت</Label>
              <select id="booking_time" name="booking_time" className={select} required defaultValue="">
                <option value="" disabled>اختر</option>
                {times.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-2"><Label htmlFor="address">العنوان</Label><Input id="address" name="address" required maxLength={300} placeholder="المدينة، الحي، الشارع، البناء" /></div>
          <div className="space-y-2"><Label htmlFor="notes">ملاحظات (اختياري)</Label><Textarea id="notes" name="notes" rows={3} maxLength={500} /></div>
          {service && <p className="rounded-2xl bg-secondary p-3 text-sm">السعر التقديري: <b className="text-primary">{formatPrice(Number(service.price))}</b></p>}
          <Button type="submit" variant="gold" className="w-full rounded-full" disabled={saving}>{saving ? "جارٍ الحجز..." : "تأكيد الحجز"}</Button>
        </form>

        <div className="space-y-10 lg:col-span-3">
          {[{ title: "الحجوزات الحالية", list: current, canCancel: true }, { title: "الحجوزات السابقة", list: past, canCancel: false }].map((g) => (
            <section key={g.title}>
              <h2 className="text-xl font-bold">{g.title} <span className="text-sm font-normal text-muted-foreground">({g.list.length})</span></h2>
              <div className="mt-4 space-y-3">
                {g.list.length === 0 && <p className="rounded-3xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">لا توجد حجوزات</p>}
                {g.list.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-card">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{b.services?.name}</p>
                      <p className="text-sm text-muted-foreground">{b.companies?.name} · {b.booking_date} · {b.booking_time}</p>
                      <p className="text-xs text-muted-foreground">{b.address}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[b.status]}`}>{statusLabels[b.status]}</span>
                    {g.canCancel && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => cancel(b.id)}>إلغاء</Button>}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
