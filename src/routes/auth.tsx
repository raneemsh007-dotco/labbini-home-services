import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { isValidPhone, normalizePhone, phoneToEmail } from "@/lib/phone";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول — لبّيني" },
      { name: "description", content: "سجّل دخولك أو أنشئ حساباً في لبّيني لحجز الخدمات المنزلية." },
      { property: "og:title", content: "تسجيل الدخول — لبّيني" },
      { property: "og:description", content: "أنشئ حسابك برقم هاتفك." },
    ],
  }),
  component: AuthPage,
});

const phoneField = z.string().refine(isValidPhone, "رقم الهاتف يجب أن يبدأ بـ 09 ويتكون من 10 أرقام");
const passwordField = z.string().min(6, "كلمة المرور 6 أحرف على الأقل").max(72);
const signupSchema = z.object({ fullName: z.string().trim().min(3, "أدخل الاسم الكامل").max(100), phone: phoneField, password: passwordField });
const loginSchema = z.object({ phone: phoneField, password: passwordField });

function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate({ to: "/bookings", search: {} });
  }, [user, navigate]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setLoading(true);
    try {
      if (mode === "signup") {
        const p = signupSchema.safeParse(values);
        if (!p.success) { toast.error(p.error.issues[0]?.message); return; }
        const { error } = await supabase.auth.signUp({
          email: phoneToEmail(p.data.phone),
          password: p.data.password,
          options: { data: { full_name: p.data.fullName, phone: normalizePhone(p.data.phone) } },
        });
        if (error) {
          toast.error(
            error.code === "weak_password"
              ? "كلمة المرور ضعيفة أو شائعة، اختر كلمة مرور أقوى"
              : error.message.includes("registered")
                ? "هذا الرقم مسجّل مسبقاً"
                : "تعذّر إنشاء الحساب",
          );
          return;
        }
        toast.success("تم إنشاء حسابك بنجاح");
      } else {
        const p = loginSchema.safeParse(values);
        if (!p.success) { toast.error(p.error.issues[0]?.message); return; }
        const { error } = await supabase.auth.signInWithPassword({ email: phoneToEmail(p.data.phone), password: p.data.password });
        if (error) { toast.error("رقم الهاتف أو كلمة المرور غير صحيحة"); return; }
        toast.success("أهلاً بعودتك");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-page grid min-h-[70vh] place-items-center py-14">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-card animate-rise">
        <h1 className="text-center text-3xl font-bold">{mode === "login" ? "تسجيل الدخول" : "إنشاء حساب"}</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">{mode === "login" ? "أهلاً بك مجدداً في لبّيني" : "انضم إلى لبّيني واحجز خدماتك بسهولة"}</p>
        <div className="mt-6 grid grid-cols-2 rounded-full bg-secondary p-1 text-sm">
          {(["login", "signup"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-full py-2 transition ${mode === m ? "bg-card font-semibold shadow-soft" : "text-muted-foreground"}`}>
              {m === "login" ? "دخول" : "حساب جديد"}
            </button>
          ))}
        </div>
        <form onSubmit={onSubmit} className="mt-6 space-y-4" key={mode}>
          {mode === "signup" && (
            <div className="space-y-2"><Label htmlFor="fullName">الاسم الكامل</Label><Input id="fullName" name="fullName" required maxLength={100} /></div>
          )}
          <div className="space-y-2"><Label htmlFor="phone">رقم الهاتف</Label><Input id="phone" name="phone" type="tel" placeholder="09xxxxxxxx" required dir="ltr" className="text-right" maxLength={14} /></div>
          <div className="space-y-2"><Label htmlFor="password">كلمة المرور</Label><Input id="password" name="password" type="password" required minLength={6} dir="ltr" className="text-right" /></div>
          <Button type="submit" variant="gold" className="w-full rounded-full" disabled={loading}>
            {loading ? "يرجى الانتظار..." : mode === "login" ? "دخول" : "إنشاء الحساب"}
          </Button>
        </form>
      </div>
    </div>
  );
}
