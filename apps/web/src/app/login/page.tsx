import type { Metadata } from "next";

import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = {
  title: "Đăng nhập — SchoolShine",
};

export default function LoginPage() {
  return <AuthPage />;
}
