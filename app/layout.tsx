import type { Metadata } from "next";
import "./globals.css";
import { LangProvider } from "@/components/LangProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Online Darzi — apne mohalle ke darzi aur mochi",
  description:
    "Apne aas-paas ke darzi (tailor) aur mochi (cobbler) dhoondo. Fitting expert, ghar se kaam karne wali tailors, festival ready. Seedha call ya WhatsApp karo.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans">
        <LangProvider>
          <Header />
          <main>{children}</main>
          <Footer />
        </LangProvider>
      </body>
    </html>
  );
}
