"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { ReactNode } from "react";

import { useAuth } from "@/context/AuthContext";

export default function ChatLayout({ children }: { children: ReactNode }) {
  const { currentUser, accessToken } = useAuth();
  const router = useRouter();

  // Client-side guard: if localStorage was cleared but cookie is still alive
  useEffect(() => {
    if (!currentUser && !accessToken) {
      router.replace("/login");
    }
  }, [currentUser, accessToken, router]);

  return <>{children}</>;
}
