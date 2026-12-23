
import Link from "next/link";

const sections = [
  {
    title: "عروض الأسعار",
    description: "إنشاء عروض الأسعار وإدارة العروض والعملاء.",
    items: [
      {
        title: "عرض سعر جديد",
        description: "إنشاء عرض سعر وحفظه وطباعته.",
        href: "/quotations",
      },
      {
        title: "سجل عروض الأسعار",
        description: "عرض العروض السابقة ومتابعتها.",
        href: "/quotations/history",
      },
      {
        title: "عملاء عروض الأسعار",
        description: "إدارة قائمة عملاء عروض الأسعار.",
        href: "/customers",
      },
    ],
  },
  {
    title: "أوامر الشراء",
    description: "قسم مستقل لإنشاء أوامر الشراء وإدارة عملائها.",
    items: [
      {
        title: "أمر شراء جديد",
        description: "إنشاء أمر شراء وحفظه وطباعته.",
        href: "/purchase-orders",
      },
      {
        title: "سجل أوامر الشراء",
        description: "عرض أوامر الشراء المحفوظة والرجوع إليها وطباعتها.",
        href: "/purchase-orders/history",
      },
      {
        title: "عملاء أوامر الشراء",
        description: "إضافة عملاء أوامر الشراء وإدارة بياناتهم بشكل مستقل.",
        href: "/purchase-orders/customers",
      },
    ],
  },
];

export default function HomePage() {
  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-100 text-slate-900"
    >
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">
              شركة عبدالله العزاز وشريكه المحدودة
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              نظام إدارة عروض الأسعار وأوامر الشراء
            </p>
          </div>

          <Link
            href="/"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            الرئيسية
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-5 py-8">
        <section className="rounded-2xl bg-slate-800 p-6 text-white sm:p-8">
          <p className="text-sm text-slate-300">
            النظام الداخلي للشركة
          </p>
          <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
            أهلاً بك في لوحة التحكم
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
            اختار القسم المطلوب للوصول إلى خدمات الشركة وإدارة
            المستندات والعملاء.
          </p>
        </section>

        {sections.map((section) => (
          <section key={section.title}>
            <div className="mb-4">
              <h2 className="text-xl font-bold">
                {section.title}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {section.description}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {section.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-bold">
                      {item.title}
                    </h3>
                    <span
                      aria-hidden="true"
                      className="text-lg text-slate-400 transition group-hover:text-slate-800"
                    >
                      ←
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-6 text-slate-500">
                    {item.description}
                  </p>

                  <span className="mt-5 inline-block text-sm font-semibold text-slate-700">
                    فتح القسم
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}

        <footer className="border-t border-slate-200 pt-5 text-center text-xs text-slate-500">
          شركة عبدالله العزاز وشريكه المحدودة
        </footer>
      </div>
    </main>
  );
}
