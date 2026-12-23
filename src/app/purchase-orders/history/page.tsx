
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type PurchaseOrder = {
  id: string;
  po_number: string | null;
  po_date: string;
  subject: string | null;
  status: string | null;
  total: number | null;
  customer_id: string | null;
  purchase_order_customer_id: string | null;
};

type Customer = {
  id: string;
  name: string;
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

function money(value: number | null) {
  return new Intl.NumberFormat("ar-SA", {
    style: "currency",
    currency: "SAR",
    minimumFractionDigits: 2,
  }).format(Number(value ?? 0));
}

function dateLabel(value: string) {
  if (!value) return "—";
  return new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(
    "ar-SA"
  );
}

export default function PurchaseOrdersHistoryPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [customers, setCustomers] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    try {
      const { data, error } = await supabase
        .from("purchase_orders")
        .select(
          "id, po_number, po_date, subject, status, total, customer_id, purchase_order_customer_id"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      const rows = (data ?? []) as PurchaseOrder[];
      setOrders(rows);

      const separateIds = [
        ...new Set(
          rows
            .map((order) => order.purchase_order_customer_id)
            .filter((id): id is string => Boolean(id))
        ),
      ];

      const legacyIds = [
        ...new Set(
          rows
            .filter((order) => !order.purchase_order_customer_id)
            .map((order) => order.customer_id)
            .filter((id): id is string => Boolean(id))
        ),
      ];

      const names: Record<string, string> = {};

      if (separateIds.length > 0) {
        const { data: separateCustomers, error: customerError } =
          await supabase
            .from("purchase_order_customers")
            .select("id, name")
            .in("id", separateIds);

        if (customerError) throw customerError;

        for (const customer of (separateCustomers ?? []) as Customer[]) {
          names[customer.id] = customer.name;
        }
      }

      if (legacyIds.length > 0) {
        const { data: oldCustomers, error: oldCustomerError } = await supabase
          .from("customers")
          .select("id, name")
          .in("id", legacyIds);

        if (oldCustomerError) throw oldCustomerError;

        for (const customer of (oldCustomers ?? []) as Customer[]) {
          names[customer.id] = customer.name;
        }
      }

      setCustomers(names);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "تعذر تحميل سجل أوامر الشراء."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return orders;

    return orders.filter((order) => {
      const customerId =
        order.purchase_order_customer_id || order.customer_id || "";
      const customerName = customers[customerId] ?? "";

      return [
        order.po_number ?? "",
        order.subject ?? "",
        customerName,
        statusLabel(order.status),
        order.po_date ?? "",
      ].some((value) => value.toLowerCase().includes(term));
    });
  }, [orders, customers, search]);

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-100 p-4 text-slate-900 md:p-8"
    >
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">سجل أوامر الشراء</h1>
            <p className="mt-2 text-sm text-slate-500">
              عرض أوامر الشراء المحفوظة والبحث عنها وفتحها.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              الرئيسية
            </Link>

            <Link
              href="/purchase-orders"
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
            >
              + أمر شراء جديد
            </Link>

            <button
              type="button"
              onClick={() => void loadOrders()}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50"
            >
              تحديث السجل
            </button>
          </div>
        </header>

        <section className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <label
            htmlFor="purchase-order-search"
            className="mb-2 block text-sm font-semibold"
          >
            البحث في السجل
          </label>

          <input
            id="purchase-order-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ابحث برقم الأمر أو اسم العميل أو الموضوع..."
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-slate-500"
          />

          <p className="mt-3 text-sm text-slate-500">
            عدد الأوامر: {filteredOrders.length}
          </p>
        </section>

        {errorMessage && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            تعذر تحميل السجل: {errorMessage}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center text-slate-500">
            جاري تحميل أوامر الشراء...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <h2 className="font-bold">لا توجد أوامر شراء مطابقة</h2>
            <p className="mt-2 text-sm text-slate-500">
              إذا حفظتِ أمر شراء سابقًا، اضغطي على «تحديث السجل».
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[850px] text-right text-sm">
              <thead className="bg-slate-800 text-white">
                <tr>
                  <th className="px-4 py-4">رقم أمر الشراء</th>
                  <th className="px-4 py-4">التاريخ</th>
                  <th className="px-4 py-4">العميل</th>
                  <th className="px-4 py-4">الموضوع</th>
                  <th className="px-4 py-4">الإجمالي</th>
                  <th className="px-4 py-4">الحالة</th>
                  <th className="px-4 py-4">الإجراء</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => {
                  const customerId =
                    order.purchase_order_customer_id ||
                    order.customer_id ||
                    "";

                  return (
                    <tr
                      key={order.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-4 py-4 font-bold">
                        {order.po_number || "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        {dateLabel(order.po_date)}
                      </td>

                      <td className="px-4 py-4">
                        {customers[customerId] || "غير محدد"}
                      </td>

                      <td className="px-4 py-4">
                        {order.subject || "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 font-semibold">
                        {money(order.total)}
                      </td>

                      <td className="px-4 py-4">
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
                          {statusLabel(order.status)}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <Link
                          href={`/purchase-orders?purchaseOrderId=${encodeURIComponent(order.id)}`}
                          className="inline-block whitespace-nowrap rounded-lg bg-blue-800 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          فتح / تعديل / طباعة
                        </Link>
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
