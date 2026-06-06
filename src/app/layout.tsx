import type { Metadata, Viewport } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Convoy — Corporate Cab Fleet & Safety",
  description:
    "Schedule employee cabs, verify riders with OTP, track movement on GPS, keep vehicles road-legal and respond to SOS — one multi-tenant platform.",
  applicationName: "Convoy",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Convoy", statusBarStyle: "default" },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <Toaster richColors position="top-center" />
      </body>
    </html>
  );
}

