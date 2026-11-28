import { Link } from "@tanstack/react-router";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 bg-deep text-deep-foreground">
      <div className="container-page grid gap-10 py-14 md:grid-cols-3">
        <div>
          <Logo inverted />
          <p className="mt-4 max-w-xs text-sm leading-7 opacity-75">
            منصتك الموثوقة للوصول إلى أفضل شركات الخدمات المنزلية وحجزها بسهولة.
          </p>
        </div>
        <div>
          <h4 className="mb-4 text-lg text-gold">روابط سريعة</h4>
          <ul className="space-y-2 text-sm opacity-80">
            <li><Link to="/companies">الشركات</Link></li>
            <li><Link to="/services">الخدمات</Link></li>
            <li><Link to="/about">من نحن</Link></li>
            <li><Link to="/contact">تواصل معنا</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-lg text-gold">تواصل معنا</h4>
          <ul className="space-y-3 text-sm opacity-80">
            <li className="flex items-center gap-2"><Phone className="h-4 w-4" /><span dir="ltr">+963 11 555 0100</span></li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4" />hello@labbini.sy</li>
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4" />دمشق، سوريا</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-deep-foreground/10 py-5 text-center text-xs opacity-60">
        © {new Date().getFullYear()} لبّيني — جميع الحقوق محفوظة
      </div>
    </footer>
  );
}
