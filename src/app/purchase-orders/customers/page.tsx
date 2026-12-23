"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type PurchaseOrderCustomer = {
  id: string;
  name: string;
  address: string | null;
  email: string | null;
  created_at?: string | null;
};

type PurchaseOrder = {
  id: string;
  po_number?: string | null;
  po_date?: string | null;
  subject?: string | null;
  status?: string | null;
  total?: number | string | null;
  total_amount?: number | string | null;
  grand_total?: number | string | null;
  subtotal?: number | string | null;
  tax_total?: number | string | null;
  [key: string]: unknown;
};

const emptyForm = { name: "", address: "", email: "" };

const money = (value: unknown) => {
  const n = Number(value ?? 0);
  return new Intl.NumberFormat("ar-SA", {
    style: "currency",
    currency: "SAR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(n) ? n : 0);
};

const dateText = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("ar-SA");
};

export default function PurchaseOrderCustomersPage() {
  const [customers, setCustomers] = useState<PurchaseOrderCustomer[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [selected, setSelected] = useState<PurchaseOrderCustomer | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");

    const { data, error: loadError } = await supabase
      .from("purchase_order_customers")
      .select("id, name, address, email, created_at")
      .order("name", { ascending: true });

    if (loadError) {
      setError(`تعذر تحميل عملاء أوامر الشراء: ${loadError.message}`);
      setLoading(false);
      return;
    }

    const rows = (data ?? []) as PurchaseOrderCustomer[];
    setCustomers(rows);
    setSelected((current) =>
      current ? rows.find((customer) => customer.id === current.id) ?? null : null
    );
    setLoading(false);
  }, []);

  const loadPurchaseOrders = useCallback(async (customerId: string) => {
    const { data, error: ordersError } = await supabase
      .from("purchase_orders")
      .select("*")
      .eq("purchase_order_customer_id", customerId)
      .order("po_date", { ascending: false });

    if (ordersError) {
      setError(`تعذر تحميل أوامر شراء العميل: ${ordersError.message}`);
      setPurchaseOrders([]);
      return;
    }

    setPurchaseOrders((data ?? []) as PurchaseOrder[]);
  }, []);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    if (selected?.id) void loadPurchaseOrders(selected.id);
    else setPurchaseOrders([]);
  }, [selected?.id, loadPurchaseOrders]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    if (!q) return customers;

    return customers.filter((customer) =>
      [customer.name, customer.address, customer.email].some((value) =>
        (value ?? "").toLocaleLowerCase().includes(q)
      )
    );
  }, [customers, search]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const beginEdit = (customer: PurchaseOrderCustomer) => {
    setSelected(customer);
    setEditingId(customer.id);
    setForm({
      name: customer.name ?? "",
      address: customer.address ?? "",
      email: customer.email ?? "",
    });
    setNotice("");
    setError("");
  };

  const saveCustomer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = form.name.trim();
    if (!name) {
      setError("يرجى إدخال اسم الشركة.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    let duplicateQuery = supabase
      .from("purchase_order_customers")
      .select("id, name")
      .ilike("name", name);

    if (editingId) duplicateQuery = duplicateQuery.neq("id", editingId);

    const { data: duplicates, error: duplicateError } = await duplicateQuery.limit(1);

    if (duplicateError) {
      setError(`تعذر التحقق من تكرار اسم الشركة: ${duplicateError.message}`);
      setSaving(false);
      return;
    }

    if (duplicates?.length) {
      setError("اسم الشركة مسجل مسبقًا. اختاري الشركة المسجلة بدل إضافة نسخة أخرى.");
      setSaving(false);
      return;
    }

    const payload = {
      name,
      address: form.address.trim() || null,
      email: form.email.trim() || null,
    };

    if (!editingId) {
      setError("اختاري شركة من القائمة أولًا لتعديل بياناتها.");
      setSaving(false);
      return;
    }

    const result = await supabase
      .from("purchase_order_customers")
      .update(payload)
      .eq("id", editingId)
      .select("id, name, address, email, created_at")
      .single();

    if (result.error) {
      setError(`تعذر حفظ بيانات الشركة: ${result.error.message}`);
      setSaving(false);
      return;
    }

    const saved = result.data as PurchaseOrderCustomer;
    setNotice("تم تحديث بيانات الشركة بنجاح.");
    setSelected(saved);
    setForm(emptyForm);
    setEditingId(null);
    await loadCustomers();
    setSelected(saved);
    setSaving(false);
  };

  const orderTotal = (order: PurchaseOrder) => {
    const direct = order.total ?? order.total_amount ?? order.grand_total;
    if (direct !== null && direct !== undefined && direct !== "") {
      return Number(direct);
    }
    return Number(order.subtotal ?? 0) + Number(order.tax_total ?? 0);
  };

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-100 p-4 text-slate-900 sm:p-6 lg:p-8"
    >
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">نظام أوامر الشراء</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">إدارة عملاء أوامر الشراء</h1>
            <p className="mt-2 text-sm text-slate-500">
              عرض الشركات المرتبطة بأوامر الشراء وتحديث بياناتها ومراجعة أوامرها.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadCustomers()}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold transition hover:bg-slate-50"
          >
            تحديث القائمة
          </button>
        </header>

        {(error || notice) && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {error || notice}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.95fr)]">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">الشركات المسجلة</h2>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {filteredCustomers.length} شركة
                </span>
              </div>

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ابحث باسم الشركة أو بياناتها..."
                className="mt-4 w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-500"
              />
            </div>

            <div className="max-h-[620px] overflow-auto">
              {loading ? (
                <p className="p-8 text-center text-sm text-slate-500">جارٍ تحميل الشركات...</p>
              ) : filteredCustomers.length === 0 ? (
                <div className="p-10 text-center">
                  <p className="font-semibold">لا توجد شركات مطابقة</p>
                  <p className="mt-1 text-sm text-slate-500">
                    ستظهر الشركات المرتبطة بأوامر الشراء هنا، أو غيّري كلمات البحث.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {filteredCustomers.map((customer) => (
                    <li key={customer.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(customer);
                          setEditingId(null);
                          setNotice("");
                          setError("");
                        }}
                        className={`w-full p-4 text-right transition hover:bg-slate-50 ${
                          selected?.id === customer.id
                            ? "bg-slate-50 ring-1 ring-inset ring-slate-300"
                            : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-bold">{customer.name}</p>
                            <p className="mt-1 truncate text-sm text-slate-500">
                              {customer.email || customer.address || "لا توجد تفاصيل إضافية"}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold">
                            عرض التفاصيل
                          </span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <div className="space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">بيانات الشركة</h2>
                {selected && !editingId && (
                  <button
                    type="button"
                    onClick={() => beginEdit(selected)}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                  >
                    تعديل البيانات
                  </button>
                )}
              </div>

              {!selected ? (
                <p className="rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-500">
                  اختاري شركة من القائمة لعرض بياناتها وتعديلها.
                </p>
              ) : editingId === selected.id ? (
                <form onSubmit={saveCustomer} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">
                      اسم الشركة <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      value={form.name}
                      onChange={(event) => setForm({ ...form, name: event.target.value })}
                      placeholder="اسم الشركة كما في المستندات الرسمية"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-slate-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">العنوان</label>
                    <input
                      value={form.address}
                      onChange={(event) => setForm({ ...form, address: event.target.value })}
                      placeholder="عنوان الشركة"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-slate-500"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold">البريد الإلكتروني</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(event) => setForm({ ...form, email: event.target.value })}
                      placeholder="name@company.com"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-slate-500"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      disabled={saving}
                      type="submit"
                      className="flex-1 rounded-lg bg-slate-800 px-4 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saving ? "جارٍ الحفظ..." : "حفظ التعديلات"}
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-lg border border-slate-300 px-4 py-3 font-semibold hover:bg-slate-50"
                    >
                      إلغاء
                    </button>
                  </div>
                </form>
              ) : (
                <dl className="space-y-3 text-sm">
                  <div className="flex flex-col gap-1 border-b border-slate-100 pb-3">
                    <dt className="text-slate-500">اسم الشركة</dt>
                    <dd className="font-semibold">{selected.name}</dd>
                  </div>
                  <div className="flex flex-col gap-1 border-b border-slate-100 pb-3">
                    <dt className="text-slate-500">العنوان</dt>
                    <dd className="font-medium">{selected.address || "—"}</dd>
                  </div>
                  <div className="flex flex-col gap-1 border-b border-slate-100 pb-3">
                    <dt className="text-slate-500">البريد الإلكتروني</dt>
                    <dd className="font-medium">{selected.email || "—"}</dd>
                  </div>
                </dl>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div>
                <h2 className="text-lg font-bold">أوامر شراء الشركة</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selected ? selected.name : "اختاري شركة من القائمة لعرض أوامر شرائها."}
                </p>
              </div>

              {!selected ? (
                <p className="mt-6 rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-500">
                  اختاري شركة لعرض أوامر الشراء المرتبطة بها.
                </p>
              ) : purchaseOrders.length === 0 ? (
                <p className="mt-6 rounded-lg bg-slate-50 p-5 text-center text-sm text-slate-500">
                  لا توجد أوامر شراء مرتبطة بهذه الشركة حتى الآن.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {purchaseOrders.map((order, index) => (
                    <button
                      type="button"
                      key={order.id ?? index}
                      onClick={() => {
                        window.location.href = `/purchase-orders?purchaseOrderId=${encodeURIComponent(order.id)}`;
                      }}
                      className="block w-full rounded-lg border border-slate-200 bg-white p-4 text-right transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold">
                            {order.po_number || `أمر شراء ${index + 1}`}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            التاريخ: {dateText(order.po_date)}
                          </p>
                          {order.subject && (
                            <p className="mt-1 text-sm text-slate-600">{order.subject}</p>
                          )}
                        </div>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
                          {String(order.status || "غير محدد")}
                        </span>
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                        <span className="text-slate-500">الإجمالي</span>
                        <span className="font-bold tabular-nums">{money(orderTotal(order))}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
