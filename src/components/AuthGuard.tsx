
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const publicPaths = [
  "/login",
  "/forgot-password",
  "/reset-password",
];

export default function AuthGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  const isPublicPage = publicPaths.includes(pathname);

  useEffect(() => {
    if (isPublicPage) {
      setChecking(false);
      return;
    }

    let active = true;

    setChecking(true);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      if (session) {
        setChecking(false);
      } else {
        router.replace("/login");
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;

      if (error || !data.session) {
        router.replace("/login");
      } else {
        setChecking(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [pathname, router, isPublicPage]);

  if (isPublicPage) {
    return <>{children}</>;
  }

  if (checking) {
    return (
      <main
        dir="rtl"
        className="flex min-h-screen items-center justify-center bg-slate-50"
      >
        <p className="text-sm text-slate-600">
          جارٍ التحقق من تسجيل الدخول...
        </p>
      </main>
    );
  }

  return <>{children}</>;
}
