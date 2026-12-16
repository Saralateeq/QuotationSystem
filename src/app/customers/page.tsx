"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Customer = {
  id: string;
  name: string;
  address: string | null;
  email: string | null;
  created_at?: string | null;
};

type Quotation = {
  id: string;
  quote_number?: string | null;
  quote_date?: string | null;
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
  return new Intl.NumberFormat("ar-SA", { style: "currency", currency: "SAR", maximumFractionDigits: 2 }).format(Number.isFinite(n) ? n : 0);
};
const dateText = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString("ar-SA");
};

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [selected, setSelected] = useState<Customer | null>(null);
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
      .from("customers")
      .select("id, name, address, email, created_at")
      .order("name", { ascending: true });
    if (loadError) {
      setError(`تعذر تحميل العملاء: ${loadError.message}`);
      setLoading(false);
      return;
    }
    const rows = (data ?? []) as Customer[];
    setCustomers(rows);
    setSelected((current) => current ? rows.find((c) => c.id === current.id) ?? null : null);
    setLoading(false);
  }, []);

  const loadQuotations = useCallback(async (customerId: string) => {
    const { data, error: quoteError } = await supabase
      .from("quotations")
      .select("*")
      .eq("customer_id", customerId)
      .order("quote_date", { ascending: false });
    if (quoteError) {
      setError(`تعذر تحميل عروض أسعار العميل: ${quoteError.message}`);
      setQuotations([]);
      return;
    }
    setQuotations((data ?? []) as Quotation[]);
  }, []);

  useEffect(() => { void loadCustomers(); }, [loadCustomers]);
  useEffect(() => {
    if (selected?.id) void loadQuotations(selected.id);
    else setQuotations([]);
  }, [selected?.id, loadQuotations]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    if (!q) return customers;
    return customers.filter((c) => [c.name, c.address, c.email].some((v) => (v ?? "").toLocaleLowerCase().includes(q)));
  }, [customers, search]);

  const resetForm = () => { setForm(emptyForm); setEditingId(null); };

  const beginEdit = (customer: Customer) => {
    setSelected(customer);
    setEditingId(customer.id);
    setForm({ name: customer.name ?? "", address: customer.address ?? "", email: customer.email ?? "" });
    setNotice("");
    setError("");
  };

  const saveCustomer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) { setError("يرجى إدخال اسم الشركة."); return; }
    setSaving(true); setError(""); setNotice("");
    let duplicateQuery = supabase.from("customers").select("id, name").ilike("name", name);
    if (editingId) duplicateQuery = duplicateQuery.neq("id", editingId);
    const { data: duplicates, error: duplicateError } = await duplicateQuery.limit(1);
    if (duplicateError) {
      setError(`تعذر التحقق من تكرار اسم الشركة: ${duplicateError.message}`);
      setSaving(false); return;
    }
    if (duplicates?.length) {
      setError("اسم الشركة مسجل مسبقًا. اختر الشركة المسجلة بدل إضافة نسخة أخرى.");
      setSaving(false); return;
    }
    const payload = {
      name,
      address: form.address.trim() || null,
      email: form.email.trim() || null,
    };
    if (!editingId) {
      setError("اختر شركة من القائمة أولًا لتعديل بياناتها.");
      setSaving(false); return;
    }
    const result = await supabase.from("customers").update(payload).eq("id", editingId).select("id, name, address, email, created_at").single();
    if (result.error) {
      setError(`تعذر حفظ بيانات الشركة: ${result.error.message}`);
      setSaving(false); return;
    }
    const saved = result.data as Customer;
    setNotice("تم تحديث بيانات الشركة بنجاح.");
    setSelected(saved);
    setForm(emptyForm); setEditingId(null);
    await loadCustomers();
    setSelected(saved);
    setSaving(false);
  };

  const quoteTotal = (q: Quotation) => {
    const direct = q.total ?? q.total_amount ?? q.grand_total;
    if (direct !== null && direct !== undefined && direct !== "") return Number(direct);
    return Number(q.subtotal ?? 0) + Number(q.tax_total ?? 0);
  };

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 p-4 text-slate-800 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">نظام عروض الأسعار</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">إدارة العملاء</h1>
            <p className="mt-2 text-sm text-slate-600">تُسجَّل الشركة تلقائيًا عند حفظ أول عرض سعر، ومن هنا يمكنك مراجعة بياناتها وعروضها وتعديل بياناتها.</p>
          </div>
        </header>

        {(error || notice) && <div role="status" className={`rounded-xl border px-4 py-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{error || notice}</div>}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.95fr)]">
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">الشركات المسجلة</h2>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{customers.length} شركة</span>
              </div>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث باسم الشركة أو بياناتها..." className="mt-4 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:bg-white" />
            </div>
            <div className="max-h-[620px] overflow-auto">
              {loading ? <p className="p-8 text-center text-sm text-slate-500">جارٍ تحميل الشركات...</p> : filteredCustomers.length === 0 ? <div className="p-10 text-center"><p className="font-semibold">لا توجد شركات مطابقة</p><p className="mt-1 text-sm text-slate-500">ستظهر الشركة هنا تلقائيًا بعد حفظ أول عرض سعر لها، أو غيّر كلمات البحث.</p></div> : <ul className="divide-y divide-slate-100">
                {filteredCustomers.map((customer) => <li key={customer.id}>
                  <button type="button" onClick={() => { setSelected(customer); setEditingId(null); setNotice(""); setError(""); }} className={`w-full p-4 text-right transition hover:bg-slate-50 ${selected?.id === customer.id ? "bg-slate-50 ring-1 ring-inset ring-slate-300" : ""}`}>
                    <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate font-bold">{customer.name}</p><p className="mt-1 truncate text-sm text-slate-500">{customer.email || customer.address || "لا توجد تفاصيل إضافية"}</p></div><span className="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold">عرض التفاصيل</span></div>
                  </button>
                </li>)}
              </ul>}
            </div>
          </section>

          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">بيانات الشركة</h2>
                {selected && !editingId && <button type="button" onClick={() => beginEdit(selected)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-50">تعديل البيانات</button>}
              </div>
              {!selected ? <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">اختر شركة من القائمة لعرض بياناتها وتعديلها.</p> : editingId === selected.id ? (
                <form onSubmit={saveCustomer} className="space-y-4">
                  <div><label className="mb-1.5 block text-sm font-semibold">اسم الشركة <span className="text-red-500">*</span></label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="اسم الشركة كما في المستندات الرسمية" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-slate-400" /></div>
                  <div><label className="mb-1.5 block text-sm font-semibold">العنوان</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="عنوان الشركة" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-slate-400" /></div>
                  <div><label className="mb-1.5 block text-sm font-semibold">البريد الإلكتروني</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none focus:border-slate-400" /></div>
                  
                  <div className="flex gap-3"><button disabled={saving} type="submit" className="flex-1 rounded-xl bg-slate-900 px-4 py-3 font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60">{saving ? "جارٍ الحفظ..." : "حفظ التعديلات"}</button><button type="button" onClick={resetForm} className="rounded-xl border border-slate-200 px-4 py-3 font-semibold hover:bg-slate-50">إلغاء</button></div>
                </form>
              ) : (
                <dl className="space-y-3 text-sm">
                  <div className="flex flex-col gap-1 border-b border-slate-100 pb-3"><dt className="text-slate-500">اسم الشركة</dt><dd className="font-semibold">{selected.name}</dd></div>
                  <div className="flex flex-col gap-1 border-b border-slate-100 pb-3"><dt className="text-slate-500">العنوان</dt><dd className="font-medium">{selected.address || "—"}</dd></div>
                  <div className="flex flex-col gap-1 border-b border-slate-100 pb-3"><dt className="text-slate-500">البريد الإلكتروني</dt><dd className="font-medium">{selected.email || "—"}</dd></div>
                </dl>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div><h2 className="text-lg font-bold">عروض أسعار الشركة</h2><p className="mt-1 text-sm text-slate-500">{selected ? selected.name : "اختر شركة من القائمة لعرض عروض أسعارها."}</p></div></div>
              {!selected ? <p className="mt-6 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">اختر شركة من القائمة لعرض تفاصيلها وعروض الأسعار المرتبطة بها.</p> : quotations.length === 0 ? <p className="mt-6 rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">لا توجد عروض أسعار مرتبطة بهذه الشركة حتى الآن.</p> : <div className="mt-4 space-y-3">{quotations.map((quote, index) => <button type="button" key={quote.id ?? index} onClick={() => { window.location.href = `/quotations?quoteId=${encodeURIComponent(quote.id)}`; }} className="block w-full rounded-xl border border-slate-100 bg-white p-4 text-right transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"><div className="flex items-start justify-between gap-3"><div><p className="font-bold">{quote.quote_number || `عرض سعر ${index + 1}`}</p><p className="mt-1 text-xs text-slate-500">التاريخ: {dateText(quote.quote_date)}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{String(quote.status || "غير محدد")}</span></div><div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm"><span className="text-slate-500">الإجمالي شامل الضريبة</span><span className="font-bold tabular-nums">{money(quoteTotal(quote))}</span></div></button>)}</div>}
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
