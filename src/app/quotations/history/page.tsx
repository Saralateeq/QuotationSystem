
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Quotation = {
  id: string;
  quote_number: string;
  quote_date: string;
  subject: string | null;
  status: string | null;
  total: number | null;
  customers:
    | { name: string }
    | { name: string }[]
    | null;
};

export default function QuotationHistoryPage() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function loadQuotations() {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("quotations")
        .select(`
          id,
          quote_number,
          quote_date,
          subject,
          status,
          total,
          customers(name)
        `)
        .order("created_at", { ascending: false });

      if (error) {
        setError("تعذر تحميل العروض: " + error.message);
      } else {
        setQuotations((data ?? []) as Quotation[]);
      }

      setLoading(false);
    }

    void loadQuotations();
  }, []);

  const filtered = quotations.filter((quote) => {
    const customer = Array.isArray(quote.customers)
      ? quote.customers[0]?.name
      : quote.customers?.name;

    const text = [
      quote.quote_number,
      quote.subject,
      customer,
      quote.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return text.includes(search.trim().toLowerCase());
  });

  const openQuotation = (quoteId: string) => {
    window.location.href = `/quotations?quoteId=${encodeURIComponent(quoteId)}`;
  };

  const money = (value: number | null) =>
    `${Number(value ?? 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ر.س`;

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-50 p-5 text-slate-800 md:p-10"
    >
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/"
              className="text-sm text-slate-500 hover:text-[#173d5b]"
            >
              الرئيسية
            </Link>

            <h1 className="mt-3 text-2xl font-bold text-[#173d5b]">
              سجل عروض الأسعار
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              جميع العروض المحفوظة في النظام، مرتبة من الأحدث إلى الأقدم.
            </p>
          </div>

          <Link
            href="/quotations"
            className="rounded-xl bg-[#173d5b] px-5 py-3 text-sm font-semibold text-white hover:bg-[#245779]"
          >
            + عرض سعر جديد
          </Link>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold">جميع العروض ({filtered.length})</h2>

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحثي برقم العرض أو اسم العميل..."
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#173d5b] sm:max-w-sm"
            />
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm text-slate-500">
              جارٍ تحميل العروض...
            </p>
          ) : error ? (
            <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-semibold text-slate-700">
                لا توجد عروض لعرضها
              </p>
              <p className="mt-2 text-sm text-slate-500">
                {search
                  ? "جرّبي البحث بكلمة أخرى."
                  : "ستظهر هنا العروض المحفوظة في قاعدة البيانات."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-right text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <th className="px-4 py-4 font-medium">رقم العرض</th>
                    <th className="px-4 py-4 font-medium">التاريخ</th>
                    <th className="px-4 py-4 font-medium">العميل</th>
                    <th className="px-4 py-4 font-medium">الموضوع</th>
                    <th className="px-4 py-4 font-medium">الإجمالي</th>
                    <th className="px-4 py-4 font-medium">الحالة</th>
                  </tr>
                </thead>

                <tbody>
                  {filtered.map((quote) => {
                    const customer = Array.isArray(quote.customers)
                      ? quote.customers[0]?.name
                      : quote.customers?.name;

                    return (
                      <tr
                        key={quote.id}
                        onClick={() => openQuotation(quote.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            openQuotation(quote.id);
                          }
                        }}
                        role="link"
                        tabIndex={0}
                        title="اضغطي لفتح عرض السعر كاملًا"
                        className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-blue-50 focus:bg-blue-50 focus:outline-none"
                      >
                        <td className="px-4 py-4 font-semibold text-[#173d5b]">
                          {quote.quote_number}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4">
                          {quote.quote_date || "—"}
                        </td>
                        <td className="px-4 py-4">{customer || "—"}</td>
                        <td className="px-4 py-4">{quote.subject || "—"}</td>
                        <td className="whitespace-nowrap px-4 py-4 font-semibold">
                          {money(quote.total)}
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs">
                            {quote.status || "غير محدد"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="mt-5">
          <Link
            href="/quotations"
            className="text-sm font-semibold text-[#173d5b] hover:underline"
          >
            ← العودة إلى نموذج عرض السعر
          </Link>
        </div>
      </div>
    </main>
  );
}
