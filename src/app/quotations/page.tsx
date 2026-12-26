"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import Image from "next/image";
type Item = {
  name: string;
  unit: string;
  barcode: string;
  quantity: string;
  unitPrice: string;
  salePrice: string;
  subtotal: string;
  discount: string;
  discountPercent: string;
  taxPercent: string;
  taxAmount: string;
  net: string;
};

type CustomerOption = {
  id: string;
  name: string;
  address: string | null;
  email: string | null;
};

type Fields = {
  date: string;
  duration: string;
  subject: string;
  descriptionMode: string;
  description: string;
  customer: string;
  address: string;
  email: string;
  contact: string;
  project: string;
  location: string;
  terms: string;
  notes: string;
};

const STORAGE_KEY = "quotation-system-draft-v3";
const TAX_RATE = 15;
const READY_DESCRIPTION = "إشارةً إلى طلبكم بتنفيذ أعمال طرق وسفلتة، يسرّنا أن نتقدم بعرضنا كما يلي:";

const emptyItem = (): Item => ({
  name: "",
  unit: "",
  barcode: "",
  quantity: "",
  unitPrice: "",
  salePrice: "",
  subtotal: "",
  discount: "",
  discountPercent: "",
  taxPercent: String(TAX_RATE),
  taxAmount: "",
  net: "",
});

const initialFields: Fields = {
  date: new Date().toISOString().slice(0, 10),
  duration: "",
  subject: "",
  descriptionMode: "manual",
  description: "",
  customer: "",
  address: "",
  email: "",
  contact: "",
  project: "",
  location: "",
  terms: "",
  notes: "",
};

const columns: {
  key: keyof Item;
  label: string;
  width: string;
}[] = [
  { key: "name", label: "الوصف", width: "150px" },
  { key: "unit", label: "اسم الوحدة", width: "95px" },
  { key: "quantity", label: "الكمية", width: "80px" },
  { key: "unitPrice", label: "سعر البيع", width: "100px" },
  { key: "salePrice", label: "سعر البيع شامل الضريبة", width: "145px" },
  { key: "subtotal", label: "الإجمالي قبل الضريبة", width: "140px" },
  { key: "taxPercent", label: "نسبة الضريبة", width: "95px" },
  { key: "taxAmount", label: "قيمة الضريبة", width: "105px" },
  { key: "net", label: "الصافي", width: "100px" },
];

function num(value: string): number {
  const result = Number(value.replace(/,/g, "").trim());
  return Number.isFinite(result) ? result : 0;
}


function numberToArabicWords(value: number): string {
  const units = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة"];
  const teens = ["عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
  const tens = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
  const hundreds = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];
  const underThousand = (n: number): string => {
    const parts: string[] = [];
    const h = Math.floor(n / 100);
    const r = n % 100;
    if (h) parts.push(hundreds[h]);
    if (r >= 10 && r < 20) parts.push(teens[r - 10]);
    else {
      const u = r % 10;
      const t = Math.floor(r / 10);
      if (u && t) parts.push(`${units[u]} و${tens[t]}`);
      else if (u) parts.push(units[u]);
      else if (t) parts.push(tens[t]);
    }
    return parts.join(" و");
  };
  if (value === 0) return "صفر";
  const scales = ["", "ألف", "مليون", "مليار"];
  const parts: string[] = [];
  let n = Math.floor(Math.abs(value));
  let scale = 0;
  while (n > 0 && scale < scales.length) {
    const group = n % 1000;
    if (group) {
      let phrase = underThousand(group);
      if (scale === 1) phrase = group === 1 ? "ألف" : group === 2 ? "ألفان" : group <= 10 ? `${phrase} آلاف` : `${phrase} ألف`;
      if (scale === 2) phrase = group === 1 ? "مليون" : group === 2 ? "مليونان" : `${phrase} مليون`;
      if (scale === 3) phrase = group === 1 ? "مليار" : group === 2 ? "ملياران" : `${phrase} مليار`;
      parts.unshift(phrase);
    }
    n = Math.floor(n / 1000);
    scale += 1;
  }
  return parts.join(" و");
}

function amountInWords(value: number): string {
  const totalHalalas = Math.round(Math.max(0, value) * 100);
  const riyals = Math.floor(totalHalalas / 100);
  const halalas = totalHalalas % 100;
  const riyalsText = `${numberToArabicWords(riyals)} ريالا سعوديا`;
  const halalasWords = halalas === 10 ? "عشر" : halalas === 1 ? "هللة واحدة" : numberToArabicWords(halalas);
  const halalasText = halalas ? (halalas === 1 ? ` و${halalasWords}` : ` و${halalasWords} هللات`) : "";
  return `فقط ${riyalsText}${halalasText} لا غير`;
}

function normalizeCustomerName(value: string): string {
  return value
    .toLocaleLowerCase("ar")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^(شركة|مؤسسة|موسسه|شركه)\s+/u, "")
    .trim();
}

function money(value: number): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  multiline = false,
}: {
  label: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  multiline?: boolean;
}) {
  const className =
    "w-full box-border rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100";

  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </span>

      {multiline ? (
        <textarea
          className={className}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
        />
      ) : (
        <input
          className={`${className} h-[42px] min-h-[42px] ${type === "date" ? "appearance-none leading-5" : ""}`}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </label>
  );
}

function statusToDb(value: string): "draft" | "sent" | "accepted" | "rejected" {
  switch (value) {
    case "مرسل":
    case "sent":
      return "sent";
    case "مقبول":
    case "accepted":
      return "accepted";
    case "مرفوض":
    case "rejected":
      return "rejected";
    case "مسودة":
    case "draft":
    case "منتهي":
    default:
      // قاعدة البيانات لا تدعم حالة "منتهي"؛ نخزنها كمسودة لتفادي فشل الحفظ.
      return "draft";
  }
}

function statusFromDb(value: unknown): string {
  switch (String(value ?? "draft")) {
    case "sent": return "مرسل";
    case "accepted": return "مقبول";
    case "rejected": return "مرفوض";
    case "draft":
    default: return "مسودة";
  }
}

export default function QuotationsPage() {
  const [quoteNo, setQuoteNo] = useState("");
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);
  // تظهر ملاحظة التعديل فقط عند فتح عرض محفوظ، لا بعد إنشاء عرض جديد.
  const [showEditingNotice, setShowEditingNotice] = useState(false);
  // يمنع أي تحميل قديم من إعادة وضع الصفحة في وضع التعديل بعد اختيار «عرض جديد».
  const quoteLoadVersionRef = useRef(0);
  const forceNewQuoteRef = useRef(false);
  const [fields, setFields] = useState<Fields>(initialFields);
  const [items, setItems] = useState<Item[]>([emptyItem()]);
  const [status, setStatus] = useState("مسودة");
  const [message, setMessage] = useState("");
  const [customerOptions, setCustomerOptions] = useState<CustomerOption[]>([]);
  const [showCustomerOptions, setShowCustomerOptions] = useState(false);


  

  // عند فتح عرض محفوظ من صفحة العملاء، حمّل بيانات العرض ومواده من Supabase.
  useEffect(() => {
    let cancelled = false;

    async function loadQuotationFromUrl() {
      const loadVersion = quoteLoadVersionRef.current;
      const quoteId = new URLSearchParams(window.location.search).get("quoteId");
      if (!quoteId) return;

      setMessage("جاري تحميل عرض السعر...");
      const { data: quote, error: quoteError } = await supabase
        .from("quotations")
        .select("*")
        .eq("id", quoteId)
        .single();

      if (cancelled || loadVersion !== quoteLoadVersionRef.current || new URLSearchParams(window.location.search).get("quoteId") !== quoteId) return;
      if (quoteError || !quote) {
        setMessage(`تعذر تحميل عرض السعر: ${quoteError?.message ?? "العرض غير موجود"}`);
        return;
      }

      const { data: customer } = quote.customer_id
        ? await supabase.from("customers").select("name, address, email").eq("id", quote.customer_id).maybeSingle()
        : { data: null };

      const { data: quoteItems, error: itemsError } = await supabase
        .from("quotation_items")
        .select("*")
        .eq("quotation_id", quoteId)
        .order("sort_order", { ascending: true });

      if (cancelled || loadVersion !== quoteLoadVersionRef.current || new URLSearchParams(window.location.search).get("quoteId") !== quoteId) return;
      if (itemsError) {
        setMessage(`تعذر تحميل مواد العرض ${quote.quote_number ?? ""}: ${itemsError.message}. لم يتم استبدال بيانات الجدول الحالية.`);
        return;
      }
      setEditingQuoteId(quoteId);
      setShowEditingNotice(true);
      forceNewQuoteRef.current = false;
      setMessage(`تم فتح عرض السعر ${quote.quote_number ?? ""}`);

      setQuoteNo(String(quote.quote_number ?? ""));
      setStatus(statusFromDb(quote.status));
      setFields({
        ...initialFields,
        date: String(quote.quote_date ?? initialFields.date).slice(0, 10),
        duration: quote.validity_days == null ? "" : String(quote.validity_days),
        subject: String(quote.subject ?? ""),
        descriptionMode: String(quote.description_mode ?? "manual"),
        description: String(quote.description ?? ""),
        customer: String(customer?.name ?? ""),
        address: String(customer?.address ?? ""),
        email: String(customer?.email ?? ""),
        terms: String(quote.terms ?? ""),
        notes: String(quote.notes ?? ""),
      });
      setItems((quoteItems ?? []).length ? (quoteItems ?? []).map((item: Record<string, unknown>) => ({
        ...emptyItem(),
        name: String(item.item_name ?? item.name ?? ""),
        unit: String(item.unit ?? ""),
        barcode: String(item.barcode ?? ""),
        quantity: item.quantity == null ? "" : String(item.quantity),
        unitPrice: item.unit_price == null ? "" : String(item.unit_price),
        salePrice:
          item.net != null
            ? String(item.net)
            : item.quantity != null && item.unit_price != null
              ? (num(String(item.quantity)) * num(String(item.unit_price)) * (1 + TAX_RATE / 100)).toFixed(2)
              : "",
        subtotal: item.subtotal == null ? "" : String(item.subtotal),
        taxPercent: String(TAX_RATE),
        taxAmount: item.tax_amount == null ? "" : String(item.tax_amount),
        net: item.net == null ? "" : String(item.net),
      })) : [emptyItem()]);
    }

    void loadQuotationFromUrl();
    return () => { cancelled = true; };
  }, []);

  // البحث في الشركات المسجلة كلما تغيّر النص في خانة العميل.
  useEffect(() => {
    let cancelled = false;

    async function findCustomers() {
      const query = normalizeCustomerName(fields.customer);

      if (query.length < 2) {
        setCustomerOptions([]);
        return;
      }

      const { data, error } = await supabase
        .from("customers")
        .select("id, name, address, email")
        .order("name", { ascending: true })
        .limit(500);

      if (cancelled) return;

      if (error) {
        console.error("تعذّر تحميل الشركات من Supabase:", error.message);
        setCustomerOptions([]);
        return;
      }

      const matches = ((data ?? []) as CustomerOption[])
        .filter((customer) =>
          normalizeCustomerName(customer.name).includes(query)
        )
        .slice(0, 8);

      setCustomerOptions(matches);
    }

    void findCustomers();

    return () => {
      cancelled = true;
    };
  }, [fields.customer]);

  function updateField(key: keyof Fields, value: string) {
    setFields((previous) => ({ ...previous, [key]: value }));
    if (key === "customer") setShowCustomerOptions(true);
  }

  function chooseCustomer(customer: CustomerOption) {
    setFields((previous) => ({
      ...previous,
      customer: customer.name,
      address: customer.address ?? "",
      email: customer.email ?? "",
    }));
    setCustomerOptions([]);
    setShowCustomerOptions(false);
  }

  function updateItem(
    index: number,
    key: keyof Item,
    value: string
  ) {
    // نسبة الضريبة ثابتة ولا يمكن تعديلها يدويًا.
    if (
      key === "taxPercent" ||
      key === "salePrice" ||
      key === "subtotal" ||
      key === "taxAmount" ||
      key === "net"
    ) {
      return;
    }

    setItems((previous) =>
      previous.map((item, i) => {
        if (i !== index) return item;

        const updated = { ...item, [key]: value };

        // الكمية × سعر البيع = الإجمالي قبل الضريبة.
        const quantity = num(updated.quantity);
        const unitPrice = num(updated.unitPrice);
        const subtotal = quantity * unitPrice;

        // الضريبة ثابتة 15% من الإجمالي قبل الضريبة.
        const taxAmount = subtotal * (TAX_RATE / 100);

        // الصافي = الإجمالي قبل الضريبة + قيمة الضريبة.
        const net = subtotal + taxAmount;

        return {
          ...updated,
          subtotal:
            updated.quantity.trim() !== "" &&
            updated.unitPrice.trim() !== ""
              ? subtotal.toFixed(2)
              : "",
          // سعر البيع شامل الضريبة يعرض الإجمالي النهائي للكمية بعد إضافة الضريبة.
          salePrice:
            updated.quantity.trim() !== "" &&
            updated.unitPrice.trim() !== ""
              ? net.toFixed(2)
              : "",
          taxPercent: String(TAX_RATE),
          taxAmount:
            updated.quantity.trim() !== "" &&
            updated.unitPrice.trim() !== ""
              ? taxAmount.toFixed(2)
              : "",
          net:
            updated.quantity.trim() !== "" &&
            updated.unitPrice.trim() !== ""
              ? net.toFixed(2)
              : "",
        };
      })
    );
  }

  function addItem() {
    setItems((previous) => [...previous, emptyItem()]);
  }

  function removeItem(index: number) {
    setItems((previous) =>
      previous.length === 1
        ? [emptyItem()]
        : previous.filter((_, i) => i !== index)
    );
  }

 async function saveDraft() {
  const targetEditingQuoteId = forceNewQuoteRef.current ? null : editingQuoteId;
  setMessage("جاري حفظ العرض...");

  try {
    if (!fields.customer.trim()) {
      setMessage("يرجى إدخال اسم العميل أولًا.");
      return;
    }

    // لا تسمح بحفظ رأس العرض أو حذف مواده القديمة إذا كان جدول المواد فارغًا.
    const validItems = items.filter((item) => item.name.trim() !== "");
    if (validItems.length === 0) {
      setMessage("لم يتم الحفظ: أضيفي مادة واحدة على الأقل في جدول العرض أولًا.");
      return;
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setMessage("يرجى تسجيل الدخول أولًا.");
      return;
    }

    // البحث عن العميل أو إنشاء عميل جديد
    const { data: foundCustomer, error: customerError } = await supabase
  .from("customers")
  .select("id")
  .eq("name", fields.customer.trim())
  .maybeSingle();

let customer = foundCustomer;

    if (customerError) throw customerError;

    if (!customer) {
      const result = await supabase
        .from("customers")
        .insert({
          name: fields.customer.trim(),
          address: fields.address || null,
          email: fields.email || null,
        })
        .select("id")
        .single();

      if (result.error) throw result.error;
      customer = result.data;
    }

    // تجهيز بيانات عرض السعر. عند تعديل عرض محفوظ نحدّث نفس المعرّف.
    const quotationData = {
      customer_id: customer.id,
      quote_date: fields.date,
      validity_days: Number(fields.duration) || 0,
      subject: fields.subject || null,
      description_mode: fields.descriptionMode || "manual",
      description: (fields.descriptionMode === "ready" ? READY_DESCRIPTION : fields.description) || null,
      status: statusToDb(status),
      terms: fields.terms || null,
      notes: fields.notes || null,
      subtotal: summary.subtotal,
      discount_total: 0,
      tax_total: summary.tax,
      total: summary.total,
      created_by: user.id,
    };

    let quotationId: string;
    let previousItemIds: string[] = [];

    if (targetEditingQuoteId) {
      const { error: updateError } = await supabase
        .from("quotations")
        .update(quotationData)
        .eq("id", targetEditingQuoteId);

      if (updateError) throw updateError;
      quotationId = targetEditingQuoteId;

      // احتفظ بمعرّفات المواد القديمة؛ لا نحذفها قبل التأكد من إدخال البديلة.
      const { data: previousItems, error: previousItemsError } = await supabase
        .from("quotation_items")
        .select("id")
        .eq("quotation_id", quotationId);
      if (previousItemsError) throw previousItemsError;
      previousItemIds = (previousItems ?? []).map((item: { id: string }) => item.id);
    } else {
      // The database trigger assign_quotation_number() generates the number.
      // Do not send quote_number: the trigger rejects manually supplied values.
      const { data, error } = await supabase
        .from("quotations")
        .insert(quotationData)
        .select("id, quote_number")
        .single();

      if (error) throw error;

      quotationId = data.id;
      forceNewQuoteRef.current = false;
      setEditingQuoteId(data.id);
      setShowEditingNotice(false);
      if (data.quote_number) setQuoteNo(data.quote_number);
    }

    // حفظ المواد في قاعدة البيانات
    const savedItems = validItems
      .map((item, index) => ({
        quotation_id: quotationId,
        item_name: item.name,
        unit: item.unit || null,
        barcode: item.barcode || null,
        quantity: num(item.quantity),
        unit_price: num(item.unitPrice),
        sale_price_including_tax: num(item.salePrice),
        subtotal: num(item.subtotal),
        discount: 0,
        discount_percent: 0,
        tax_percent: TAX_RATE,
        tax_amount: num(item.taxAmount),
        net: num(item.net),
        sort_order: index,
      }));

    const { data: insertedItems, error: itemsSaveError } = await supabase
      .from("quotation_items")
      .insert(savedItems)
      .select("id, quotation_id");

    if (itemsSaveError) throw itemsSaveError;
    if (!insertedItems || insertedItems.length !== savedItems.length) {
      throw new Error(`تم حفظ العرض لكن تأكيد حفظ المواد غير مكتمل (${insertedItems?.length ?? 0}/${savedItems.length}).`);
    }
    if (insertedItems.some((savedItem) => savedItem.quotation_id !== quotationId)) {
      throw new Error("تم رفض تأكيد الحفظ: بعض المواد لا ترتبط بمعرّف العرض الصحيح.");
    }

    // بعد تأكيد حفظ المواد الجديدة فقط، احذف المواد السابقة عند تعديل عرض محفوظ.
    if (targetEditingQuoteId && previousItemIds.length > 0) {
      const { error: deletePreviousError } = await supabase
        .from("quotation_items")
        .delete()
        .in("id", previousItemIds);
      if (deletePreviousError) {
        throw new Error(`تم حفظ المواد الجديدة، لكن تعذر حذف النسخ السابقة: ${deletePreviousError.message}`);
      }
    }

    // الاحتفاظ بنسخة محلية احتياطية
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ quoteNo, fields, items, status })
    );

    setMessage(
      targetEditingQuoteId
        ? "تم تحديث عرض السعر المحفوظ بنجاح."
        : "تم حفظ عرض السعر بنجاح في قاعدة البيانات، وتم اعتماد الرقم الفعلي من النظام."
    );
   } catch (error: unknown) {
  console.error("Save quotation error:", error);

  const details =
    error instanceof Error
      ? error.message
      : JSON.stringify(error);

  setMessage(`تعذر حفظ العرض: ${details}`);
}
}


  async function newQuote() {
  if (
    !window.confirm(
      "هل تريدين إنشاء عرض جديد؟ احفظي المسودة الحالية أولًا."
    )
  ) {
    return;
  }

  quoteLoadVersionRef.current += 1;
  forceNewQuoteRef.current = true;
  const url = new URL(window.location.href);
  url.searchParams.delete("quoteId");
  window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);

  setEditingQuoteId(null);
  setShowEditingNotice(false);
  setQuoteNo("");
  const newDate = new Date().toISOString().slice(0, 10);
  setFields({
    ...initialFields,
    date: newDate,
  });
  setItems([emptyItem()]);
  setStatus("مسودة");
  setMessage("أُنشئ نموذج عرض جديد. سيُخصص رقم فريد عند الحفظ.");
}

  // الملخص يتحدث تلقائيًا من نتائج جدول المواد.
  const summary = items.reduce(
    (result, item) => {
      result.subtotal += num(item.subtotal);
      result.tax += num(item.taxAmount);
      result.total += num(item.net);
      return result;
    },
    { subtotal: 0, discount: 0, tax: 0, total: 0 }
  );

  const summaryRows = [
    { label: "الإجمالي قبل الضريبة", value: summary.subtotal },
    { label: "ضريبة القيمة المضافة (15%)", value: summary.tax },
    { label: "الإجمالي شامل الضريبة", value: summary.total },
  ];

  const filledItems = items.filter((item) =>
    Object.values(item).some((value) => String(value).trim() !== "")
  );

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-slate-100 p-4 text-slate-900 md:p-8"
    >
      <style jsx global>{`
        @page {
          size: letter portrait;
          /* Leave space below the first-page title box on preprinted letterhead. */
          margin: 55mm 12mm 12mm;
        }

        @page :first {
          margin: 12mm;
        }

        @media print {
          body {
            background: white !important;
            color: black !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          body * {
            visibility: hidden;
          }

          .print-area,
          .print-area * {
            visibility: visible;
          }

          .print-area {
            position: absolute;
            top: 0;
            right: 0;
            width: 100%;
            max-width: none !important;
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
            color: #000 !important;
            font-family: Arial, Tahoma, sans-serif;
            font-size: 11pt;
            font-weight: 500;
          }

          .print-letter {
            display: block !important;
            direction: rtl;
            text-align: right;
            line-height: 1.55;
            color: #000 !important;
            font-size: 11pt;
          }

          .print-letter p {
            margin: 0 0 3px;
            color: #000 !important;
            font-size: 11pt;
          }

          .print-letter strong {
            color: #000 !important;
            font-weight: 700 !important;
          }

          /* Keep the introductory text below the title box, even with long customer names. */
          .print-intro {
            margin-top: 50mm;
          }

          /* Lift the subject and all following print content without moving the recipient,
             certificates, or IBAN above it. Start with a moderate 10mm adjustment. */
          .print-subject-start {
            margin-top: -10mm !important;
          }

          .print-title {
            border: 1px solid #cbd5e1 !important;
            border-radius: 2mm;
            color: #000 !important;
            background: #f8fafc !important;
            text-align: center;
            font-size: 16pt !important;
            font-weight: 700 !important;
            font-family: inherit;
            line-height: 1.25;
            padding: 2.8mm 7mm 2.5mm;
            position: absolute;
            left: 50%;
            top: 15mm;
            transform: translateX(-50%);
            z-index: 1;
            margin: 0;
            width: 48mm;
            min-width: 48mm;
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            box-shadow: none;
          }

          .print-title::after {
            content: "";
            display: block;
            width: 12mm;
            height: 0.5mm;
            margin: 1.5mm auto 0;
            border-radius: 2mm;
            background: #9fb4c8;
          }

          .print-title span {
    display: inline-block;
    margin-top: 1mm;
    color: #000 !important;
    font-size: 11pt !important;
    font-weight: 600 !important;
    letter-spacing: 0.4px;
    line-height: 1.2;
}
          

          .print-company {
            font-size: 14pt;
            font-weight: 700;
            color: #000 !important;
          }

          .print-meta {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            justify-content: stretch;
            align-items: start;
            gap: 10px;
           
            padding-bottom: 8px;
            margin-bottom: 7px;
            position: relative;
          }

          .print-meta > div:first-child {
            grid-column: 1;
            grid-row: 1;
          }

          /* Match the reference quotation sheet: values on the left, labels to their right. */
          .print-quote-number-row,
          .print-quote-date-row {
            position: absolute;
            left: 7mm;
            right: auto;
            width: 62mm;
            height: 5mm;
            text-align: left;
            direction: ltr;
            white-space: nowrap;
            z-index: 5;
            margin: 0 !important;
            padding: 0 !important;
            line-height: 1.2 !important;
            font-size: 11pt !important;
          }

          .print-quote-number-row {
            top: 14mm;
          }

          .print-quote-date-row {
            top: 22mm;
          }

          .print-quote-number-row strong,
          .print-quote-date-row strong {
            position: absolute;
            left: 8mm;
            top: 0;
            display: inline-block;
            width: 10mm;
            text-align: right;
            direction: ltr;
            font-weight: 700;
            font-size: 11pt;
            line-height: 1.2;
            color: #000 !important;
          }

          .print-quote-number-row::after,
          .print-quote-date-row::after {
            position: absolute;
            left: 39mm;
            top: 0;
            direction: rtl;
            text-align: right;
            font-weight: 700;
            font-size: 11pt;
            line-height: 1.2;
            color: #000 !important;
          }

          .print-quote-number-row::after {
            content: "رقم العرض:";
          }

          .print-quote-date-row::after {
            content: "تاريخ التسليم:";
          }

          .print-table-wrap {
            margin-top: 7px;
          }

          .print-terms {
            margin-top: 7px;
            padding-top: 4px;
            border-top: 0 !important;
            break-inside: avoid;
          }

          .print-signature {
            margin-top: 10px;
            margin-right: auto;
            margin-left: 0;
            width: 42%;
            text-align: center;
            direction: rtl;
            break-inside: avoid;
          }

          .print-signature .signature-space {
            height: 7mm;
          }

          .no-print {
            display: none !important;
          }

          .print-table {
            width: 100%;
            border-collapse: collapse;
            border-spacing: 0;
            table-layout: fixed;
            border: 1px solid #000 !important;
            font-size: 10.5pt;
            color: #000 !important;
          }

          .print-table th,
          .print-table td {
            border: 1px solid #000 !important;
            box-sizing: border-box;
            padding: 4px 3px !important;
            color: #000 !important;
            text-align: center;
            overflow-wrap: anywhere;
            vertical-align: middle;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          .print-table th {
            background: #fff !important;
            font-weight: 700 !important;
            color: #000 !important;
            border: 1px solid #000 !important;
          }

          .print-area section {
            border: 0 !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 0 5px !important;
            background: white !important;
          }

          .print-section {
            break-inside: avoid;
          }

          .print-summary-wrap {
  display: flex !important;
  align-items: stretch;
  justify-content: flex-start;
  gap: 2%;
  width: 100%;
  direction: rtl;
}
          

          .print-amount-words {
            order: 1;
            width: 40%;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 8px;
            border: 1.2px solid #000 !important;
            padding: 5px 7px;
            direction: rtl;
            text-align: center;
            font-size: 10.5pt;
            line-height: 1.7;
            font-weight: 700;
            color: #000 !important;
            margin: 0;
          }

          .print-amount-words-label {
            font-weight: 700;
            white-space: nowrap;
          }

          .print-summary {
  order: 2;
  width: 58%;
  margin-right: 0;
  margin-left: auto;
            border-collapse: collapse;
            direction: rtl;
            font-size: 10.5pt;
            color: #000 !important;
          }

          .print-summary th,
          .print-summary td {
            border: 1.2px solid #000 !important;
            padding: 4px 5px !important;
            text-align: right;
            color: #000 !important;
          }

          .print-summary th {
            font-weight: 700 !important;
          }

          .print-terms,
          .print-signature {
            color: #000 !important;
            font-size: 11pt;
          }

          .print-terms > p:first-child {
            font-weight: 700 !important;
          }

          .print-recipient-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            direction: rtl;
            gap: 10px;
            width: 100%;
          }

          .print-recipient {
            flex: 1;
            min-width: 0;
          }

          .print-bank-details {
            transform: translateY(-4mm);
            width: 48%;
            text-align: right;
            direction: rtl;
            font-size: 11pt;
            font-weight: 700 !important;
            line-height: 1.35;
          }
            .print-bank-iban {
  display: inline-block;
  transform: translateX(-3mm);
}

          .print-bank-details p {
            margin: 0 0 2px !important;
            font-size: 11pt !important;
            font-weight: 700 !important;
          }

          .print-bank-details strong,
          .print-bank-iban {
            font-weight: 700 !important;
          }

          .print-bank-iban {
            direction: ltr;
            text-align: left;
            overflow-wrap: anywhere;
          }

.print-certificates {
  transform: translate(3mm, -3mm);
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 3px;
  width: 100%;
  margin-top: 5px;
  align-items: center;
  break-inside: avoid;
}

.print-certificates img {
  display: block;
  width: 100%;
  height: 18mm;
  object-fit: contain;
}


          .print-table th, .print-summary th {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }

          /* iPhone Safari print preview: move the number/date above the title box. */
          @supports (-webkit-touch-callout: none) {
            .print-quote-number-row {
              top: 2mm !important;
            }

            .print-quote-date-row {
              top: 8mm !important;
            }

            .print-quote-number-row,
            .print-quote-date-row {
              height: 5mm !important;
              width: 65mm !important;
              font-size: 10pt !important;
            }

            .print-quote-number-row strong,
            .print-quote-date-row strong {
              left: 0 !important;
              width: 25mm !important;
              text-align: left !important;
              font-size: 10pt !important;
            }

            .print-quote-number-row::after,
            .print-quote-date-row::after {
              left: 27mm !important;
              font-size: 10pt !important;
            }

            .print-title {
              top: 15mm !important;
            }
          }
        }
      `}</style>

      <div className="no-print mx-auto mb-6 flex max-w-7xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">نظام عروض الأسعار</h1>
          <p className="mt-1 text-sm text-slate-500">
            شركة عبدالله العزاز وشريكه المحدوده
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={newQuote}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300"
          >
            عرض جديد
          </button>

          <button
            type="button"
            onClick={saveDraft}
            className="rounded-lg bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
          >
            {editingQuoteId ? "حفظ التعديلات" : "حفظ المسودة"}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
          >
            طباعة / PDF
          </button>
        </div>
      </div>

      {message && (
        <p className="no-print mx-auto mb-4 max-w-7xl rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm">
          {message}
        </p>
      )}

      {showEditingNotice && editingQuoteId && (
        <p className="no-print mx-auto mb-4 max-w-7xl rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900 shadow-sm">
          أنتِ تعدّلين عرض السعر {quoteNo}. الحفظ سيحدّث العرض نفسه ولن ينشئ عرضًا جديدًا.
        </p>
      )}

      <div className="print-area mx-auto max-w-7xl space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="print-letter hidden">
            <div className="print-meta">
              <div>
                <p className="print-quote-number-row"><strong dir="ltr">{quoteNo || ""}</strong></p>
                <p className="print-quote-date-row"><strong>{fields.date || ""}</strong></p>
              </div>
              <div className="print-title">عرض سعر<br /><span className="text-sm font-bold">Quotation</span></div>
            </div>
            <div className="print-intro">
             
<div className="print-recipient-row">
  <div className="print-recipient">
    <p>
      <strong>
        السادة: {fields.customer || "................"} المحترمين
      </strong>
    </p>
  </div>

  
<div className="print-bank-details">
  <div className="print-certificates">
    <img src="/images/company-certificates/iso-9001.webp" alt="ISO 9001:2015" />
    <img src="/images/company-certificates/iso-14001.webp" alt="ISO 14001:2015" />
    <img src="/images/company-certificates/iso-31000.webp" alt="ISO 31000:2018" />
    <img src="/images/company-certificates/iso-45001.webp" alt="ISO 45001:2018" />
  </div>

  <p>
    <strong>آيبان بنك الرياض:</strong>{" "}
    <span className="print-bank-iban" dir="ltr">
      SA43200000063211126599940
    </span>
  </p>
</div>


</div>

              <p className="print-subject-start"><strong>موضوع العرض: {fields.subject || "—"}</strong></p>
              <p>السلام عليكم ورحمة الله وبركاته،</p>
              {(fields.descriptionMode === "ready" ? READY_DESCRIPTION : fields.description).trim() && (
                <p className="whitespace-pre-wrap">{fields.descriptionMode === "ready" ? READY_DESCRIPTION : fields.description}</p>
              )}
            </div>
          </div>
          <div className="no-print flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                شركة عبدالله العزاز وشريكه المحدوده
              </h2>
              <p className="mt-1 text-sm text-slate-500">عرض سعر</p>
            </div>

            <div className="text-sm leading-7">
              <p><strong>رقم العرض:</strong> {quoteNo || "يظهر بعد الحفظ"}</p>
              <p><strong>التاريخ:</strong> {fields.date || "—"}</p>
              <p><strong>الحالة:</strong> {status}</p>
            </div>
          </div>

          <div className="no-print mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="block min-w-0">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">رقم عرض السعر</span>
              <div dir="ltr" className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-800">{quoteNo || "يظهر بعد الحفظ"}</div>
            </div>
            <Field label="تاريخ العرض" type="date" value={fields.date} onChange={(v) => updateField("date", v)} />

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">حالة العرض</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                <option>مسودة</option>
                <option>مرسل</option>
                <option>مقبول</option>
                <option>مرفوض</option>
              </select>
            </label>
          </div>

          <h3 className="no-print mb-4 mt-6 border-r-4 border-slate-700 pr-3 text-lg font-bold text-slate-900">
            بيانات العميل والعرض
          </h3>

          <div className="no-print grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="relative">
              <label className="block min-w-0">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  اسم العميل / الشركة
                </span>
                <input
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                  value={fields.customer}
                  autoComplete="off"
                  onFocus={() => setShowCustomerOptions(true)}
                  onChange={(e) => updateField("customer", e.target.value)}
                  placeholder="اكتب اسم الشركة"
                />
              </label>
              {showCustomerOptions && customerOptions.length > 0 && (
                <div className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                  {customerOptions.map((customer) => (
                    <button
                      type="button"
                      key={customer.id}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => chooseCustomer(customer)}
                      className="block w-full border-b border-slate-100 px-3 py-3 text-right last:border-b-0 hover:bg-blue-50"
                    >
                      <span className="block text-sm font-semibold text-slate-800">{customer.name}</span>
                      {customer.address && (
                        <span className="mt-1 block text-xs text-slate-500">{customer.address}</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="block min-w-0">
  <span className="mb-1.5 block text-sm font-medium text-slate-700">
    وصف العرض
  </span>

  <div className="overflow-hidden rounded-lg border border-slate-300 bg-white focus-within:border-blue-700 focus-within:ring-2 focus-within:ring-blue-100">
    <select
      value={fields.descriptionMode}
      onChange={(e) => {
  const mode = e.target.value;
  updateField("descriptionMode", mode);
  if (mode === "manual") {
    updateField("description", "");
  }
}}
      className="w-full border-b border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none"
    >
      <option value="manual">كتابة يدوية</option>
      <option value="ready">الوصف الجاهز</option>
    </select>

    {fields.descriptionMode === "manual" ? (
      <textarea
        value={fields.description}
        onChange={(e) => updateField("description", e.target.value)}
        placeholder="اكتب وصف العرض هنا..."
        rows={3}
        className="w-full resize-y bg-white px-3 py-3 text-sm leading-6 text-slate-800 outline-none"
      />
    ) : (
      <div className="px-3 py-3 text-sm leading-6 text-slate-700">
        {READY_DESCRIPTION}
      </div>
    )}
  </div>
            </div>

            
            <Field label="عنوان العميل" value={fields.address} onChange={(v) => updateField("address", v)} />
            <Field label="البريد الإلكتروني" type="email" value={fields.email} onChange={(v) => updateField("email", v)} />
            <Field label="الشخص المسؤول" value={fields.contact} onChange={(v) => updateField("contact", v)} />
            <Field label="اسم المشروع" value={fields.project} onChange={(v) => updateField("project", v)} />
            <Field label="موقع المشروع" value={fields.location} onChange={(v) => updateField("location", v)} />
            <Field
              label={<>موضوع العرض <span className="text-red-500">*</span></>}
              value={fields.subject}
              onChange={(v) => updateField("subject", v)}
            />
          </div>

          <div className="no-print hidden print:block space-y-2 text-xs">
            <p><strong>العميل:</strong> {fields.customer || "—"}</p>
          </div>
          <div className="print-letter hidden">
            {(fields.address || fields.project || fields.location || fields.contact) && (
              <p>
                {fields.address && <>العنوان: {fields.address}　</>}
                {fields.project && <>المشروع: {fields.project}　</>}
                {fields.location && <>موقع المشروع: {fields.location}　</>}
                {fields.contact && <>الشخص المسؤول: {fields.contact}</>}
              </p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold">تفاصيل المواد والأسعار</h3>
              <p className="mt-1 text-sm text-slate-500">
              </p>
            </div>

            <button
              type="button"
              onClick={addItem}
              className="rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
            >
              + إضافة مادة
            </button>
          </div>

          <div className="no-print hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
            <table className="w-full min-w-[1100px] border-collapse text-right text-sm">
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="p-2">#</th>
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      className="whitespace-nowrap p-2"
                      style={{ minWidth: column.width }}
                    >
                      {column.label}
                    </th>
                  ))}
                  <th className="p-2">إجراء</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item, index) => (
                  <tr key={index} className="border-b border-slate-200 transition-colors hover:bg-slate-50">
                    <td className="p-2 text-center">{index + 1}</td>

                    {columns.map((column) => (
                      <td key={column.key} className="p-1.5">
                        {column.key === "taxPercent" ? (
                          <input
                            value={`${TAX_RATE}%`}
                            readOnly
                            aria-label="نسبة الضريبة الثابتة"
                            className="w-full rounded border border-slate-200 bg-slate-100 px-2 py-2 text-center"
                          />
                        ) : [
                            "salePrice",
                            "subtotal",
                            "taxAmount",
                            "net",
                          ].includes(column.key) ? (
                          <input
                            value={item[column.key]}
                            readOnly
                            aria-label={column.label}
                            className="w-full rounded border border-slate-200 bg-slate-100 px-2 py-2"
                          />
                        ) : (
                          <input
                            type="text"
                            inputMode="decimal"
                            aria-label={`${column.label}، المادة ${index + 1}`}
                            value={item[column.key]}
                            onChange={(e) =>
                              updateItem(index, column.key, e.target.value)
                            }
                            className="w-full rounded border border-slate-200 px-2 py-2 outline-none focus:border-blue-700"
                          />
                        )}
                      </td>
                    ))}

                    <td className="p-2">
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="whitespace-nowrap rounded-md border border-red-200 px-2 py-1.5 text-red-700"
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* تصميم المواد للجوال */}
          <div className="no-print space-y-4 md:hidden">
            {items.map((item, index) => (
              <div
                key={index}
                className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h4 className="font-bold text-slate-900">المادة {index + 1}</h4>
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-700"
                  >
                    حذف
                  </button>
                </div>

                <div className="space-y-3">
                  <label className="block min-w-0">
                    <span className="mb-1.5 block text-sm font-medium text-slate-700">الوصف</span>
                    <input
                      value={item.name}
                      onChange={(e) => updateItem(index, "name", e.target.value)}
                      className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">اسم الوحدة</span>
                      <input
                        value={item.unit}
                        onChange={(e) => updateItem(index, "unit", e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 outline-none focus:border-blue-700"
                      />
                    </label>

                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">الكمية</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={item.quantity}
                        onChange={(e) => updateItem(index, "quantity", e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 outline-none focus:border-blue-700"
                      />
                    </label>

                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">سعر الوحدة قبل الضريبة</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={item.unitPrice}
                        onChange={(e) => updateItem(index, "unitPrice", e.target.value)}
                        className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-3 text-base text-slate-900 outline-none focus:border-blue-700"
                      />
                    </label>

                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">سعر البيع شامل الضريبة</span>
                      <input
                        value={item.salePrice}
                        readOnly
                        className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-100 px-3 py-3 text-base text-slate-700"
                      />
                    </label>

                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">الإجمالي قبل الضريبة</span>
                      <input
                        value={item.subtotal}
                        readOnly
                        className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-100 px-3 py-3 text-base text-slate-700"
                      />
                    </label>

                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">نسبة الضريبة</span>
                      <input
                        value={`${TAX_RATE}%`}
                        readOnly
                        className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-100 px-3 py-3 text-base text-slate-700"
                      />
                    </label>

                    <label className="block min-w-0">
                      <span className="mb-1.5 block text-sm font-medium text-slate-700">قيمة الضريبة</span>
                      <input
                        value={item.taxAmount}
                        readOnly
                        className="w-full min-w-0 rounded-lg border border-slate-200 bg-slate-100 px-3 py-3 text-base text-slate-700"
                      />
                    </label>
                  </div>

                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                    <span className="block text-sm font-medium text-slate-600">الصافي شامل الضريبة</span>
                    <span dir="ltr" className="mt-1 block text-xl font-bold text-blue-900">
                      {money(num(item.net))}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="print-letter print-table-wrap hidden">
            <table className="print-table">
              <thead>
                <tr>
                  <th style={{ width: "6%" }}>البند</th>
                  <th style={{ width: "30%" }}>الوصف</th>
                  <th style={{ width: "8%" }}>الوحدة</th>
                  <th style={{ width: "8%" }}>الكمية</th>
                  <th style={{ width: "11%" }}>السعر</th>
                  <th style={{ width: "11%" }}>الإجمالي قبل الضريبة</th>
                  <th style={{ width: "10%" }}>الضريبة 15%</th>
                  <th style={{ width: "16%" }}>الإجمالي شامل الضريبة</th>
                </tr>
              </thead>
              <tbody>
                {filledItems.map((item, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    <td className="text-right">{item.name || "—"}</td>
                    <td>{item.unit || "—"}</td>
                    <td>{item.quantity || "—"}</td>
                    <td>{money(num(item.unitPrice))}</td>
                    <td>{money(num(item.subtotal))}</td>
                    <td>{money(num(item.taxAmount))}</td>
                    <td>{money(num(item.net))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="no-print border-r-4 border-slate-700 pr-3 text-lg font-bold text-slate-900">
              ملخص المبالغ
            </h3>
            <span className="no-print text-xs text-slate-500">
              يُحدّث تلقائيًا
            </span>
          </div>

          <div className="no-print grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {summaryRows.map((row, index) => (
              <div
                key={row.label}
                className={`rounded-lg border p-4 ${
                  index === summaryRows.length - 1
                    ? "border-blue-800 bg-blue-50"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <p className="text-sm text-slate-600">{row.label}</p>
                <p className="mt-2 text-xl font-bold" dir="ltr">
                  {money(row.value)}
                </p>
              </div>
            ))}
          </div>

          <div className="hidden print:block print-summary-wrap">
            
            <table className="print-summary">
              <tbody>
                {summaryRows.map((row) => (
  <tr key={row.label}>
    <th>{row.label}</th>
    <td>{money(row.value)}</td>
  </tr>
))}
<tr>
  <td
    colSpan={2}
    style={{
      textAlign: "center",
      fontWeight: 700,
      width: "100%",
    }}
  > {amountInWords(summary.total)}
  </td>
</tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
          <h3 className="no-print mb-4 border-r-4 border-slate-700 pr-3 text-lg font-bold text-slate-900">
            الشروط والملاحظات
          </h3>

          <div className="no-print grid gap-4 md:grid-cols-2">
            <Field
              label="الشروط والأحكام"
              value={fields.terms}
              onChange={(v) => updateField("terms", v)}
              multiline
            />
            <Field
              label="ملاحظات إضافية"
              value={fields.notes}
              onChange={(v) => updateField("notes", v)}
              multiline
            />
          </div>

          <div className="print-letter print-terms hidden">
            <p><strong>الشروط والأحكام:</strong></p>
            {fields.terms.trim() && (
              <p className="whitespace-pre-wrap">{fields.terms}</p>
            )}
            {fields.notes.trim() && <p className="whitespace-pre-wrap">ملاحظات: {fields.notes}</p>}
            
           <p className="text-center whitespace-nowrap font-bold">
  وتفضلوا بقبول خالص التحية والتقدير،
</p>
            <div className="print-signature">
              <p className="print-company">شركة عبدالله العزاز وشريكه المحدودة</p>
              <p>المدير العام</p>
              <div className="signature-space" aria-hidden="true" />
              <p>م/ سعد عبدالواحد القطرنجي</p>
            </div>
          </div>
        </section>

      </div>
    </main>
  );
}