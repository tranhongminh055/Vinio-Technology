import type { Metadata } from "next";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";
import { safeJsonParse } from "@/lib/utils";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Vinio Technology — Nền Tảng Mod Game PC 100% Miễn Phí Hàng Đầu Việt Nam",
    template: "%s | Vinio Technology",
  },
  description:
    "Kho mod game PC lớn nhất Việt Nam, hỗ trợ mọi tựa game PC trên toàn thế giới, quét mã độc tự động, hướng dẫn cài đặt tiếng Việt chi tiết và 100% miễn phí tốc độ tối đa.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();
  const safeUser = user
    ? {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        reputationPoints: user.reputationPoints,
        badges: safeJsonParse<string[]>(user.badgesJson, []),
      }
    : null;

  return (
    <html lang="vi" className="dark">
      <body className={`${beVietnamPro.variable} ${jetbrainsMono.variable} min-h-screen flex flex-col bg-[#07090E] text-slate-100 antialiased`}>
        <Navbar initialUser={safeUser} />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
