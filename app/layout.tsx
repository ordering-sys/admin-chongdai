import type { Metadata } from "next";
import { Inter, Kantumruy_Pro, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter-face", subsets: ["latin"] });
const kantumruy = Kantumruy_Pro({ variable: "--font-kantumruy-face", subsets: ["khmer"] });
const playfair = Playfair_Display({ variable: "--font-playfair-face", subsets: ["latin"], weight: ["600"] });

export const metadata: Metadata = {
  title: "Chongdai Admin",
  description: "Admin console for Chongdai invitations and payments.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${kantumruy.variable} ${playfair.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-sm">{children}</body>
    </html>
  );
}
