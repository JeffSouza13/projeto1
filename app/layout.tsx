import "@fontsource-variable/inter/index.css";
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NÚCLEO | Plataforma SaaS",
  description: "Plataforma central para gestão de sistemas empresariais.",
  applicationName: "NÚCLEO",
};
export const viewport: Viewport = { themeColor: "#4338CA" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
