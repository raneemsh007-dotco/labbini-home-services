import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/site/page-header";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "تواصل معنا — لبّيني" },
      { name: "description", content: "راسل فريق لبّيني لأي استفسار أو اقتراح أو لإضافة شركتك." },
      { property: "og:title", content: "تواصل معنا — لبّيني" },
      { property: "og:description", content: "نسعد بتواصلك معنا." },
    ],
  }),
  component: Contact,
});

const schema = z.object({
  name: z.string().trim().min(2, "الاسم قصير جداً").max(100),
  phone: z.string().trim().regex(/^[\d\s+]{6,20}$/, "رقم الهاتف غير صحيح"),
  message: z.string().trim().min(5, "الرسالة قصيرة جداً").max(1000),
});

function Contact() {
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const parsed = schema.safeParse(Object.fromEntries(new FormData(form)));
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "تحقق من البيانات"); return; }
    setLoading(true);
    const { error } = await supabase.from("contact_messages").insert(parsed.data);
    setLoading(false);
    if (error) { toast.error("تعذّر إرسال الرسالة، حاول لاحقاً"); return; }
    toast.success("تم إرسال رسالتك، سنتواصل معك قريباً");
    form.reset();
  }

  return (
    <>
      <PageHeader eyebrow="تواصل معنا" title="يسعدنا سماعك" subtitle="لأي استفسار أو اقتراح، أو لإضافة شركتك إلى لبّيني." />
      <div className="container-page grid gap-8 py-12 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          {[
            { icon: Phone, t: "الهاتف", v: "+963 11 555 0100" },
            { icon: Mail, t: "البريد", v: "hello@labbini.sy" },
            { icon: MapPin, t: "العنوان", v: "دمشق، سوريا" },
          ].map((i) => (
            <div key={i.t} className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-card">
              <i.icon className="h-6 w-6 text-accent" />
              <div><p className="text-sm text-muted-foreground">{i.t}</p><p className="font-semibold" dir="auto">{i.v}</p></div>
            </div>
          ))}
        </div>
        <form onSubmit={onSubmit} className="space-y-5 rounded-3xl border border-border bg-card p-7 shadow-card lg:col-span-3">
          <div className="space-y-2"><Label htmlFor="name">الاسم</Label><Input id="name" name="name" required maxLength={100} /></div>
          <div className="space-y-2"><Label htmlFor="phone">رقم الهاتف</Label><Input id="phone" name="phone" required dir="ltr" className="text-right" maxLength={20} /></div>
          <div className="space-y-2"><Label htmlFor="message">الرسالة</Label><Textarea id="message" name="message" required rows={5} maxLength={1000} /></div>
          <Button type="submit" variant="gold" className="w-full rounded-full" disabled={loading}>{loading ? "جارٍ الإرسال..." : "إرسال"}</Button>
        </form>
      </div>
    </>
  );
}
