import { createFileRoute } from "@tanstack/react-router";
import { HeartHandshake, ShieldCheck, Timer } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "من نحن — لبّيني" },
      { name: "description", content: "تعرّف على لبّيني، المنصة التي تربط أصحاب المنازل بشركات الخدمات المنزلية الموثوقة." },
      { property: "og:title", content: "من نحن — لبّيني" },
      { property: "og:description", content: "قصة لبّيني ورسالتها." },
    ],
  }),
  component: About,
});

const values = [
  { icon: ShieldCheck, title: "الثقة", text: "نختار الشركات بعناية ونعرض تقييماتها بشفافية." },
  { icon: Timer, title: "السهولة", text: "حجز خدمتك يستغرق دقائق من هاتفك أو حاسوبك." },
  { icon: HeartHandshake, title: "الاهتمام", text: "نتابع حجزك حتى تنتهي الخدمة كما تتمنى." },
];

function About() {
  return (
    <>
      <PageHeader eyebrow="من نحن" title="نلبّي احتياجات بيتك" />
      <div className="container-page max-w-3xl py-14 text-center">
        <p className="text-lg leading-9 text-muted-foreground">
          «لبّيني» منصة عربية تسهّل على أصحاب المنازل وربات البيوت الوصول إلى شركات الخدمات المنزلية:
          التنظيف، الكهرباء، الصيانة، والتكييف. نجمع الشركات في مكان واحد مع خدماتها وأسعارها،
          لتختار الأنسب وتحجز إلكترونياً بطريقة منظمة وموثوقة.
        </p>
      </div>
      <div className="container-page grid gap-6 md:grid-cols-3">
        {values.map((v) => (
          <div key={v.title} className="rounded-3xl border border-border bg-card p-8 text-center shadow-card">
            <v.icon className="mx-auto h-10 w-10 text-accent" strokeWidth={1.5} />
            <h3 className="mt-4 text-xl font-bold">{v.title}</h3>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">{v.text}</p>
          </div>
        ))}
      </div>
    </>
  );
}
