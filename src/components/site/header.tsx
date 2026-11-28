import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Logo } from "./logo";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

const links = [
  { to: "/", label: "الرئيسية" },
  { to: "/companies", label: "الشركات" },
  { to: "/services", label: "الخدمات" },
  { to: "/about", label: "من نحن" },
  { to: "/contact", label: "تواصل معنا" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { user, isAdmin, fullName } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.removeQueries({ queryKey: ["my-bookings"] });
    queryClient.removeQueries({ queryKey: ["admin"] });
    await supabase.auth.signOut();
    setOpen(false);
    navigate({ to: "/auth", replace: true });
  }

  const linkCls = "rounded-full px-4 py-2 text-sm transition hover:bg-secondary";
  const active = { className: "bg-secondary font-semibold text-primary" };

  const account = user ? (
    <>
      <Link to="/bookings" search={{}} onClick={() => setOpen(false)} className={linkCls} activeProps={active}>حجوزاتي</Link>
      {isAdmin && <Link to="/admin" onClick={() => setOpen(false)} className={linkCls} activeProps={active}>لوحة التحكم</Link>}
      <button onClick={signOut} className="rounded-full border border-border px-4 py-2 text-sm hover:bg-secondary" title={fullName}>
        تسجيل الخروج
      </button>
    </>
  ) : (
    <Link to="/auth" onClick={() => setOpen(false)} className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
      تسجيل الدخول
    </Link>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="container-page flex h-18 items-center justify-between py-3">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.to} to={l.to} className={linkCls} activeProps={active} activeOptions={{ exact: l.to === "/" }}>{l.label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">{account}</div>
        <button className="rounded-full p-2 hover:bg-secondary lg:hidden" onClick={() => setOpen(!open)} aria-label="القائمة">
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && (
        <div className="container-page flex flex-col gap-1 pb-4 lg:hidden">
          {links.map((l) => (
            <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className={linkCls} activeProps={active} activeOptions={{ exact: l.to === "/" }}>{l.label}</Link>
          ))}
          <div className="mt-2 flex flex-wrap gap-2 border-t border-border pt-3">{account}</div>
        </div>
      )}
    </header>
  );
}
