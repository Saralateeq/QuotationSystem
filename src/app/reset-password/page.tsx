
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    async function prepareSession() {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (error) {
          setMessage("الرابط منتهي أو غير صالح. أرسلي رابط إعادة تعيين جديد.");
          return;
        }
      }

      const { data } = await supabase.auth.getSession();

      if (data.session) {
        setReady(true);
      } else {
        setMessage("ما قدرنا نتحقق من الرابط. أرسلي رابط إعادة تعيين جديد.");
      }
    }

    prepareSession();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (password.length < 6) {
      setMessage("كلمة المرور لازم تكون 6 أحرف على الأقل.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("كلمتا المرور غير متطابقتين.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({ password });

    setLoading(false);

    if (error) {
      setMessage("تعذر تغيير كلمة المرور. أرسلي رابطًا جديدًا وحاولي مرة ثانية.");
      return;
    }

    setMessage("تم تغيير كلمة المرور بنجاح. جاري تحويلك لتسجيل الدخول...");

    await supabase.auth.signOut();
    setTimeout(() => router.push("/login"), 1500);
  }

  return (
    <main
      dir="rtl"
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#f4f6f9",
        padding: 20,
        fontFamily: "Arial, sans-serif",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: 400,
          background: "#fff",
          padding: 30,
          borderRadius: 12,
          boxShadow: "0 4px 20px rgba(0,0,0,0.08)",
        }}
      >
        <h1 style={{ textAlign: "center", marginBottom: 10 }}>
          إعادة تعيين كلمة المرور
        </h1>

        <p style={{ textAlign: "center", color: "#666", marginBottom: 24 }}>
          أدخلي كلمة المرور الجديدة
        </p>

        <label>كلمة المرور الجديدة</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          style={inputStyle}
          placeholder="6 أحرف على الأقل"
        />

        <label>تأكيد كلمة المرور</label>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
          minLength={6}
          style={inputStyle}
          placeholder="أعيدي كتابة كلمة المرور"
        />

        {message && (
          <p style={{ color: "#b42318", marginTop: 15 }}>{message}</p>
        )}

        <button
          type="submit"
          disabled={!ready || loading}
          style={{
            width: "100%",
            padding: 12,
            marginTop: 20,
            background: "#164e8a",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            cursor: "pointer",
          }}
        >
          {loading ? "جاري الحفظ..." : "حفظ كلمة المرور"}
        </button>
      </form>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: 12,
  marginTop: 8,
  marginBottom: 18,
  border: "1px solid #ccc",
  borderRadius: 8,
  boxSizing: "border-box",
};
