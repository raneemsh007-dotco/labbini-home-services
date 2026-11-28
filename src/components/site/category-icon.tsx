import { Home, Snowflake, Sparkles, Wrench, Zap, type LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = { sparkles: Sparkles, zap: Zap, wrench: Wrench, snowflake: Snowflake, home: Home };

export function CategoryIcon({ name, className }: { name: string | undefined; className?: string }) {
  const Icon = icons[name ?? "home"] ?? Home;
  return <Icon className={className} strokeWidth={1.5} />;
}
