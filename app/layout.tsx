import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import "./juice.css";
import "./juice-integration.css";
import "./auth-onboarding.css";
import "./mobile.css";
import "./brand.css";
export const viewport: Viewport = {width:"device-width",initialScale:1,viewportFit:"cover",interactiveWidget:"resizes-content"};
export const metadata: Metadata = {
  title: "Octifex · Virtual HR",
  description: "Your people, policies and HR support. All in one place.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
