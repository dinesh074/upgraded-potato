import type { MetadataRoute } from "next";

// Served at /manifest.webmanifest — makes Convoy installable to the home screen
// (Android "Install app" / iOS "Add to Home Screen"). This is the base layer for
// the Dream11-style, no-Play-Store distribution (direct install / wrapped APK).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Convoy — Corporate Cab Fleet & Safety",
    short_name: "Convoy",
    description:
      "Schedule employee cabs, verify riders with OTP, track movement on GPS and respond to SOS.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f8fafc",
    theme_color: "#4f46e5",
    icons: [
      { src: "/icon.svg", sizes: "192x192", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "512x512", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "512x512", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}

