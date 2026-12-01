import type { Metadata } from "next";
import { CRMProvider } from "@/context/crm-context";
import { ToastProvider } from "@/context/toast-context";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "MiniCRM — Bombadil Testing Playground",
  description:
    "A beginner-friendly CRM built with Next.js, TypeScript, and Tailwind CSS for exploring Antithesis Bombadil property-based browser testing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="overflow-x-hidden bg-zinc-50 text-zinc-900">
        <ToastProvider>
          <CRMProvider>
            <AppShell>{children}</AppShell>
          </CRMProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
