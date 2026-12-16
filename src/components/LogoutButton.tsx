
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;

    setLoading(true);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        alert("تعذر تسجيل الخروج، حاولي مرة أخرى.");
        setLoading(false);
        return;
      }

      window.location.replace("/login");
    } catch {
      alert("حدث خطأ أثناء تسجيل الخروج.");
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
    >
      <span className="text-lg">↪</span>
      {loading ? "جاري تسجيل الخروج..." : "تسجيل الخروج"}
    </button>
  );
}
