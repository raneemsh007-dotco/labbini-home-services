import { Link } from "@tanstack/react-router";

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="لبّيني - الرئيسية">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-gold-gradient font-display text-xl font-bold text-accent-foreground shadow-soft">
        ل
      </span>
      <span className={`font-display text-2xl font-bold ${inverted ? "text-deep-foreground" : "text-primary"}`}>لبّيني</span>
    </Link>
  );
}

export function CompanyMark({ name }: { name: string }) {
  return (
    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-accent/40 bg-secondary font-display text-2xl font-bold text-primary">
      {name.trim().charAt(0)}
    </span>
  );
}
