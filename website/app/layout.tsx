import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { description, image, site, title } from "./site";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title,
  description,
  applicationName: "Lens",
  alternates: {
    canonical: "/",
    types: { "text/plain": "/llms.txt" },
  },
  robots: { index: true, follow: true, "max-image-preview": "large" },
  openGraph: {
    type: "website",
    siteName: "Lens",
    url: "/",
    title,
    description,
    images: [image],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [image],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-eve-lens-theme="dark">
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
