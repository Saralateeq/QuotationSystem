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

function statusLabel(status: string | null) {
  switch (status) {
    case "sent":
      return "مرسل";
    case "accepted":
      return "مقبول";
    case "rejected":
      return "مرفوض";
    case "draft":
    case null:
      return "مسودة";
    default:
      return status;
  }
}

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
      statusLabel(quote.status),
      quote.quote_date,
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
    new Intl.NumberFormat("ar-SA", {
      style: "currency",
      currency: "SAR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value ?? 0));

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-100 p-4 text-slate-900 md:p-8"
    >
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">سجل عروض الأسعار</h1>
            <p className="mt-2 text-sm text-slate-500">
              عرض عروض الأسعار المحفوظة والبحث عنها وفتحها.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
            >
              الرئيسية
            </Link>

            <Link
              href="/quotations"
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400"
            >
              + عرض سعر جديد
            </Link>
          </div>
        </header>

        <section className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <label
            htmlFor="quotation-history-search"
            className="mb-2 block text-sm font-semibold"
          >
            البحث في السجل
          </label>

          <input
            id="quotation-history-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث برقم العرض أو اسم العميل أو الموضوع..."
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100"
          />

          <p className="mt-3 text-sm text-slate-500">
            عدد العروض: {filtered.length}
          </p>
        </section>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500 shadow-sm">
            جارٍ تحميل العروض...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <h2 className="font-bold">لا توجد عروض أسعار مطابقة</h2>
            <p className="mt-2 text-sm text-slate-500">
              {search.trim()
                ? "جرّبي البحث بكلمة أخرى."
                : "ستظهر هنا العروض المحفوظة في قاعدة البيانات."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[950px] text-right text-sm">
              <thead className="bg-slate-800 text-white">
                <tr>
                  <th className="px-4 py-4 font-semibold">رقم العرض</th>
                  <th className="px-4 py-4 font-semibold">التاريخ</th>
                  <th className="px-4 py-4 font-semibold">العميل</th>
                  <th className="px-4 py-4 font-semibold">الموضوع</th>
                  <th className="px-4 py-4 font-semibold">الإجمالي</th>
                  <th className="px-4 py-4 font-semibold">الحالة</th>
                  <th className="px-4 py-4 font-semibold">الإجراء</th>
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
                      className="border-b border-slate-100 last:border-0 transition hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-4 py-4 font-bold">
                        {quote.quote_number || "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        {quote.quote_date || "—"}
                      </td>

                      <td className="px-4 py-4">
                        {customer || "غير محدد"}
                      </td>

                      <td className="px-4 py-4">
                        {quote.subject || "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 font-semibold">
                        {money(quote.total)}
                      </td>

                      <td className="px-4 py-4">
                        <span className="inline-block rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
                          {statusLabel(quote.status) || "غير محدد"}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => openQuotation(quote.id)}
                          className="whitespace-nowrap rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400"
                        >
                          فتح / تعديل / طباعة
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
