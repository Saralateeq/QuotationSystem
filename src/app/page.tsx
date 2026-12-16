import Link from "next/link";
import { supabase } from "@/lib/supabase";
import LogoutButton from "@/components/LogoutButton";
const shortcuts = [
  {
    title: "عرض سعر جديد",
    description: "إنشاء عرض سعر جديد وإدخال بيانات العميل والبنود.",
    icon: "+",
    href: "/quotations",
    action: "إنشاء عرض",
  },
  {
    title: "سجل عروض الأسعار",
    description: "عرض جميع عروض الأسعار والبحث عنها ومتابعة حالتها.",
    icon: "▤",
    href: "/quotations/history",
    action: "عرض السجل",
  },
  {
    title: "العملاء",
    description: "عرض بيانات العملاء والوصول إلى معلوماتهم.",
    icon: "♙",
    href: "/customers",
    action: "عرض العملاء",
  },
];

const navigation = [
  {
    title: "الرئيسية",
    href: "/",
    icon: "⌂",
  },
  {
    title: "عرض سعر جديد",
    href: "/quotations",
    icon: "+",
  },
  {
    title: "سجل عروض الأسعار",
    href: "/quotations/history",
    icon: "▤",
  },
  {
    title: "العملاء",
    href: "/customers",
    icon: "♙",
  },
];

export default function HomePage() {
  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-50 text-slate-800"
    >
      <div className="flex min-h-screen">
        {/* القائمة الجانبية */}
        <aside className="hidden w-64 shrink-0 border-l border-slate-200 bg-white lg:flex lg:flex-col">
          <div className="border-b border-slate-100 px-6 py-7">
            <div className="flex items-center gap-3">
              
 
<div className="flex h-12 w-12 shrink-0 items-center justify-center">
  <img
    src="/images/company-certificates/شعار الشركه.jpeg"
    width={20}
  height={20}
  className="h-20 w-20 object-contain"
  />
</div>

              <div>
                <h2 className="font-bold text-slate-900">
                  نظام عروض الأسعار
                </h2>
                <p className="mt-1 text-xs text-slate-500">
شركة عبدالله العزاز وشريكه المحدودة                </p>
              </div>
            </div>
          </div>

          <nav className="flex-1 space-y-2 px-4 py-6">
            <p className="mb-4 px-3 text-xs font-bold text-slate-400">
              القائمة الرئيسية
            </p>

            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  item.href === "/"
                    ? "bg-blue-950 text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-blue-950"
                }`}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg text-lg">
                  {item.icon}
                </span>

                {item.title}
              </Link>
            ))}
          </nav>

          <div className="border-t border-slate-100 p-5">
  <LogoutButton />

            
          </div>
        </aside>

        {/* المحتوى الرئيسي */}
        <div className="min-w-0 flex-1">
          {/* الشريط العلوي */}
          <header className="border-b border-slate-200 bg-white px-5 py-5 sm:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">
                  شركة عبدالله العزاز وشريكه المحدودة
                </p>

                <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                  الرئيسية
                </h1>
              </div>

              <Link
                href="/quotations"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-950 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-900"
              >
                <span className="text-lg">+</span>
                عرض سعر جديد
              </Link>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8">
            {/* الترحيب */}
            <section className="overflow-hidden rounded-2xl bg-gradient-to-l from-blue-950 to-slate-800 p-6 text-white shadow-sm sm:p-9">
              <div className="max-w-3xl">
                <p className="text-sm font-semibold text-blue-200">
                  ABDULLAH AL AZZAZ & PARTNER LTD
                </p>

                <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
                  أهلًا بك في نظام عروض الأسعار
                </h2>

                <p className="mt-3 text-sm leading-7 text-slate-200 sm:text-base">
                  إنشاء عروض الأسعار، ومراجعة العروض السابقة، وإدارة بيانات العملاء من مكان واحد.
                </p>

                
              </div>
            </section>

            {/* الاختصارات */}
            <section>
              <div className="mb-5">
                <h2 className="text-xl font-extrabold text-slate-900">
                  ابدأ العمل
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  اختار القسم الذي تريد الانتقال إليه.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {shortcuts.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex h-30 w-30 items-center justify-center rounded-xl bg-blue-50 text-2xl font-bold text-blue-950 transition group-hover:bg-blue-950 group-hover:text-white">
                        {item.icon}
                      </div>

                      <span className="text-xl text-slate-400 transition group-hover:-translate-x-1 group-hover:text-blue-950">
                        ←
                      </span>
                    </div>

                    <h3 className="mt-5 text-lg font-bold text-slate-900">
                      {item.title}
                    </h3>

                    <p className="mt-2 min-h-12 text-sm leading-6 text-slate-500">
                      {item.description}
                    </p>

                    <div className="mt-5 border-t border-slate-100 pt-4">
                      <span className="text-sm font-bold text-blue-950">
                        {item.action} ←
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>

           
            {/* تذييل الصفحة */}
            <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-400">
              نظام عروض الأسعار — شركة عبدالله العزاز وشريكه المحدودة
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}