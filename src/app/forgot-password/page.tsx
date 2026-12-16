
"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError(false);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setLoading(false);

   if (error) {
  setError(true);
  setMessage(error.message);
  return;
}

    setMessage("إذا كان البريد مسجلًا، فستصلك رسالة لإعادة تعيين كلمة المرور. افحصي البريد الوارد والرسائل غير المرغوب فيها.");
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
        <h1 style={{ textAlign: "center" }}>نسيت كلمة المرور؟</h1>

        <p style={{ color: "#666", textAlign: "center", marginBottom: 24 }}>
          أدخلي بريدك الإلكتروني وسنرسل لك رابط إعادة التعيين.
        </p>

        <label htmlFor="email">البريد الإلكتروني</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          style={{
            width: "100%",
            padding: 12,
            marginTop: 8,
            marginBottom: 16,
            border: "1px solid #ccc",
            borderRadius: 8,
            boxSizing: "border-box",
          }}
          placeholder="name@example.com"
        />

        {message && (
          <p style={{ color: error ? "#b42318" : "#167647", lineHeight: 1.7 }}>
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: "100%",
            padding: 12,
            marginTop: 12,
            background: "#164e8a",
            color: "#fff",
            border: "none",
            borderRadius: 8,
            cursor: "pointer",
          }}
        >
          {loading ? "جاري الإرسال..." : "إرسال رابط إعادة التعيين"}
        </button>

        <p style={{ textAlign: "center", marginTop: 20 }}>
          <Link href="/login" style={{ color: "#164e8a" }}>
            العودة لتسجيل الدخول
          </Link>
        </p>
      </form>
    </main>
  );
}
