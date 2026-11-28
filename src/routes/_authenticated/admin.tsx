import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { categoriesQuery, companiesQuery } from "@/lib/queries";
import { formatPrice, statusLabels, statusStyles } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "لوحة التحكم — لبّيني" },
      { name: "description", content: "إدارة الشركات والخدمات والمستخدمين والحجوزات في لبّيني." },
      { property: "og:title", content: "لوحة التحكم — لبّيني" },
      { property: "og:description", content: "لوحة تحكم المدير." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const tabs = { bookings: "الحجوزات", companies: "الشركات", services: "الخدمات", users: "المستخدمون", messages: "الرسائل" } as const;
type Tab = keyof typeof tabs;

function AdminPage() {
  const { isAdmin, loading } = useAuth();
  const [tab, setTab] = useState<Tab>("bookings");

  if (loading) return <p className="container-page py-20 text-center text-muted-foreground">جارٍ التحميل...</p>;
  if (!isAdmin)
    return (
      <div className="container-page py-24 text-center">
        <h1 className="text-3xl font-bold">هذه الصفحة للمدير فقط</h1>
        <Link to="/" className="mt-4 inline-block text-primary underline">العودة للرئيسية</Link>
      </div>
    );

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-bold">لوحة التحكم</h1>
      <div className="mt-6 flex flex-wrap gap-2">
        {(Object.keys(tabs) as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-full border px-5 py-2 text-sm ${tab === t ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-secondary"}`}>
            {tabs[t]}
          </button>
        ))}
      </div>
      <div className="mt-8">
        {tab === "bookings" && <BookingsAdmin />}
        {tab === "companies" && <CompaniesAdmin />}
        {tab === "services" && <ServicesAdmin />}
        {tab === "users" && <UsersAdmin />}
        {tab === "messages" && <MessagesAdmin />}
      </div>
    </div>
  );
}

const panel = "rounded-3xl border border-border bg-card p-5 shadow-card";
const select = "h-10 rounded-md border border-input bg-background px-3 text-sm";

function BookingsAdmin() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin", "bookings"],
    queryFn: async () => {
      const [{ data: b, error }, { data: p }] = await Promise.all([
        supabase.from("bookings").select("*, companies(name), services(name, price)").order("created_at", { ascending: false }),
        supabase.from("profiles").select("id, full_name, phone"),
      ]);
      if (error) throw error;
      return (b ?? []).map((x) => ({ ...x, profile: p?.find((u) => u.id === x.user_id) }));
    },
  });
  async function setStatus(id: string, status: "pending" | "confirmed" | "completed" | "cancelled") {
    const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
    if (error) { toast.error("تعذّر التحديث"); return; }
    toast.success("تم تحديث الحالة");
    qc.invalidateQueries({ queryKey: ["admin", "bookings"] });
  }
  return (
    <div className="space-y-3">
      {data.length === 0 && <p className="text-muted-foreground">لا توجد حجوزات بعد.</p>}
      {data.map((b) => (
        <div key={b.id} className={`${panel} flex flex-wrap items-center gap-4`}>
          <div className="min-w-0 flex-1">
            <p className="font-bold">{b.services?.name} — {b.companies?.name}</p>
            <p className="text-sm text-muted-foreground">{b.profile?.full_name} · <span dir="ltr">{b.profile?.phone}</span> · {b.booking_date} {b.booking_time}</p>
            <p className="text-xs text-muted-foreground">{b.address}{b.notes ? ` — ${b.notes}` : ""}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[b.status]}`}>{statusLabels[b.status]}</span>
          <select className={select} value={b.status} onChange={(e) => setStatus(b.id, e.target.value as typeof b.status)}>
            {Object.entries(statusLabels).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      ))}
    </div>
  );
}

const companySchema = z.object({
  name: z.string().trim().min(2, "أدخل اسم الشركة").max(100),
  category_id: z.string().uuid("اختر التصنيف"),
  description: z.string().trim().min(10, "النبذة قصيرة").max(500),
  phone: z.string().trim().min(6, "أدخل الهاتف").max(20),
  email: z.string().trim().email("بريد غير صحيح").max(255),
  city: z.string().trim().min(2, "أدخل المدينة").max(50),
  address: z.string().trim().max(200),
});

function CompaniesAdmin() {
  const qc = useQueryClient();
  const { data: companies = [] } = useQuery(companiesQuery);
  const { data: categories = [] } = useQuery(categoriesQuery);
  const refresh = () => qc.invalidateQueries({ queryKey: ["companies"] });

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const p = companySchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!p.success) { toast.error(p.error.issues[0]?.message); return; }
    const { error } = await supabase.from("companies").insert(p.data);
    if (error) { toast.error("تعذّرت الإضافة"); return; }
    toast.success("تمت إضافة الشركة");
    form.reset();
    refresh();
  }
  async function toggleFeatured(id: string, featured: boolean) {
    await supabase.from("companies").update({ featured }).eq("id", id);
    refresh();
  }
  async function remove(id: string) {
    if (!window.confirm("حذف الشركة وكل خدماتها وحجوزاتها؟")) return;
    const { error } = await supabase.from("companies").delete().eq("id", id);
    if (error) { toast.error("تعذّر الحذف"); return; }
    toast.success("تم الحذف");
    refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form onSubmit={add} className={`${panel} h-fit space-y-3`}>
        <h2 className="text-lg font-bold">إضافة شركة</h2>
        <Input name="name" placeholder="اسم الشركة" required />
        <select name="category_id" className={`${select} w-full`} required defaultValue="">
          <option value="" disabled>التصنيف</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Textarea name="description" placeholder="نبذة تعريفية" required rows={3} />
        <Input name="phone" placeholder="الهاتف" required dir="ltr" className="text-right" />
        <Input name="email" type="email" placeholder="البريد الإلكتروني" required dir="ltr" className="text-right" />
        <Input name="city" placeholder="المدينة" required />
        <Input name="address" placeholder="العنوان" />
        <Button type="submit" className="w-full rounded-full">إضافة</Button>
      </form>
      <div className="space-y-3 lg:col-span-2">
        {companies.map((c) => (
          <div key={c.id} className={`${panel} flex flex-wrap items-center gap-3`}>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{c.name}</p>
              <p className="text-sm text-muted-foreground">{c.categories?.name} · {c.city} · {c.services.length} خدمات</p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={c.featured} onChange={(e) => toggleFeatured(c.id, e.target.checked)} /> مميزة
            </label>
            <Button size="icon" variant="ghost" className="text-destructive" onClick={() => remove(c.id)} aria-label="حذف"><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}
      </div>
    </div>
  );
}

const serviceSchema = z.object({
  company_id: z.string().uuid("اختر الشركة"),
  name: z.string().trim().min(2, "أدخل اسم الخدمة").max(100),
  description: z.string().trim().max(300),
  price: z.coerce.number().int().positive("أدخل سعراً صحيحاً"),
  duration: z.string().trim().max(50),
});

function ServicesAdmin() {
  const qc = useQueryClient();
  const { data: companies = [] } = useQuery(companiesQuery);
  const refresh = () => qc.invalidateQueries({ queryKey: ["companies"] });

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const p = serviceSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!p.success) { toast.error(p.error.issues[0]?.message); return; }
    const { error } = await supabase.from("services").insert(p.data);
    if (error) { toast.error("تعذّرت الإضافة"); return; }
    toast.success("تمت إضافة الخدمة");
    form.reset();
    refresh();
  }
  async function remove(id: string) {
    if (!window.confirm("حذف هذه الخدمة؟")) return;
    const { error } = await supabase.from("services").delete().eq("id", id);
    if (error) { toast.error("تعذّر الحذف"); return; }
    refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form onSubmit={add} className={`${panel} h-fit space-y-3`}>
        <h2 className="text-lg font-bold">إضافة خدمة</h2>
        <select name="company_id" className={`${select} w-full`} required defaultValue="">
          <option value="" disabled>الشركة</option>
          {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Input name="name" placeholder="اسم الخدمة" required />
        <Input name="description" placeholder="الوصف" />
        <Input name="price" type="number" min={1} placeholder="السعر (ل.س)" required />
        <Input name="duration" placeholder="المدة (مثال: ساعتان)" />
        <Button type="submit" className="w-full rounded-full">إضافة</Button>
      </form>
      <div className="space-y-6 lg:col-span-2">
        {companies.map((c) => (
          <div key={c.id} className={panel}>
            <p className="font-bold">{c.name}</p>
            <ul className="mt-3 divide-y divide-border">
              {c.services.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2 text-sm">
                  <span className="flex-1">{s.name}</span>
                  <span className="text-primary">{formatPrice(Number(s.price))}</span>
                  <Button size="icon" variant="ghost" className="text-destructive" onClick={() => remove(s.id)} aria-label="حذف"><Trash2 className="h-4 w-4" /></Button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function UsersAdmin() {
  const { data = [] } = useQuery({
    queryKey: ["admin", "users"],
    queryFn: async () => {
      const [{ data: p, error }, { data: r }, { data: b }] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("bookings").select("user_id"),
      ]);
      if (error) throw error;
      return (p ?? []).map((u) => ({
        ...u,
        admin: !!r?.some((x) => x.user_id === u.id && x.role === "admin"),
        count: b?.filter((x) => x.user_id === u.id).length ?? 0,
      }));
    },
  });
  return (
    <div className="space-y-3">
      {data.map((u) => (
        <div key={u.id} className={`${panel} flex flex-wrap items-center gap-4`}>
          <div className="flex-1">
            <p className="font-bold">{u.full_name || "—"}</p>
            <p className="text-sm text-muted-foreground" dir="ltr">{u.phone}</p>
          </div>
          <span className="text-sm text-muted-foreground">{u.count} حجوزات</span>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${u.admin ? "bg-accent/20" : "bg-secondary"}`}>{u.admin ? "مدير" : "عميل"}</span>
        </div>
      ))}
    </div>
  );
}

function MessagesAdmin() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["admin", "messages"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contact_messages").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  async function remove(id: string) {
    await supabase.from("contact_messages").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin", "messages"] });
  }
  return (
    <div className="space-y-3">
      {data.length === 0 && <p className="text-muted-foreground">لا توجد رسائل.</p>}
      {data.map((m) => (
        <div key={m.id} className={`${panel} flex gap-4`}>
          <div className="flex-1">
            <p className="font-bold">{m.name} <span className="text-sm font-normal text-muted-foreground" dir="ltr">{m.phone}</span></p>
            <p className="mt-1 text-sm leading-7">{m.message}</p>
            <p className="mt-1 text-xs text-muted-foreground">{new Date(m.created_at).toLocaleString("ar-SY")}</p>
          </div>
          <Button size="icon" variant="ghost" className="text-destructive" onClick={() => remove(m.id)} aria-label="حذف"><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}
    </div>
  );
}
