import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Lens — a pocket GUI for eve",
  description:
    "A local browser companion for eve. Read conversations, browse traces, and inspect agent runs in a clear interface.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-eve-lens-theme="dark">
      <body>{children}</body>
    </html>
  );
}
