import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Grown-up sign-in",
  robots: { index: false, follow: false },
};

export default function GrownUpsLayout({ children }: { children: ReactNode }) {
  return children;
}
