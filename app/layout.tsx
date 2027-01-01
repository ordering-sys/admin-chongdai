import type { Metadata } from "next";
import { Kantumruy_Pro, Playfair_Display } from "next/font/google";
import { Backdrop } from "@/components/Backdrop";
import "./globals.css";

const kantumruy = Kantumruy_Pro({ variable: "--font-kantumruy-face", subsets: ["khmer", "latin"] });
const playfair = Playfair_Display({ variable: "--font-playfair-face", subsets: ["latin"], weight: ["600"] });

export const metadata: Metadata = {
  title: "Chongdai Admin",
  description: "Admin console for Chongdai invitations and payments.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${kantumruy.variable} ${playfair.variable} h-full antialiased`}>
      <head>
        <script>{`try { if (localStorage.getItem("chongdai-admin.theme") === "dark") document.documentElement.dataset.theme = "dark"; } catch {}`}</script>
      </head>
      <body className="min-h-full font-sans text-[15px]">
        <Backdrop />
        {children}
      </body>
    </html>
  );
}
