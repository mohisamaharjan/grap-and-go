import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grab & Go — Coffee & hot food, zero waiting",
  description:
    "Order ahead, get a pickup code, and grab your coffee and hot food the second you walk in. Affordable for everyone, made for busy people.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
