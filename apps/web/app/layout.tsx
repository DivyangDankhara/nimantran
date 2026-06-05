import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  Inter,
  Noto_Serif_Devanagari,
  Noto_Serif_Gujarati,
} from "next/font/google";
import type { ReactNode } from "react";
import { ProjectDataProvider } from "@/lib/data/provider";
import { TRPCReactProvider } from "@/lib/trpc";
import "@/lib/indic-fonts";
import "./globals.css";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const gujarati = Noto_Serif_Gujarati({
  subsets: ["gujarati"],
  weight: ["500", "600", "700"],
  variable: "--font-gujarati",
  display: "swap",
});

const devanagari = Noto_Serif_Devanagari({
  subsets: ["devanagari"],
  weight: ["500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nimantran — A personalized invitation for every guest",
  description:
    "Upload one design and a guest list; get a personalized, print-ready PDF for every guest — flawless Gujarati, Hindi, and English. Built India-first for big weddings.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${serif.variable} ${sans.variable} ${gujarati.variable} ${devanagari.variable}`}
    >
      <body className="bg-cream-50 font-sans text-stone-800 antialiased">
        <TRPCReactProvider>
          <ProjectDataProvider>{children}</ProjectDataProvider>
        </TRPCReactProvider>
      </body>
    </html>
  );
}
