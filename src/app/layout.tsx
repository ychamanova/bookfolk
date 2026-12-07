import type { Metadata } from "next";
import { Fredoka, Kalam, Lora } from "next/font/google";
import "./globals.css";

// Lora for reading and headings, Fredoka for the friendly interface voice.
const lora = Lora({ subsets: ["latin"], variable: "--font-serif" });
const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-sans" });
const kalam = Kalam({
  subsets: ["latin"],
  weight: ["300", "400"],
  variable: "--font-hand",
});

export const metadata: Metadata = {
  title: "bookfolk",
  description: "A place to organize your book club. Then take it offline.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`h-full font-sans antialiased ${lora.variable} ${fredoka.variable} ${kalam.variable}`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
