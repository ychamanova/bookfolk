import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "bookfolk",
  description: "A place to organize your book club. Then take it offline.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`h-full font-sans antialiased ${figtree.variable}`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
