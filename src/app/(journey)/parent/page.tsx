import type { Metadata } from "next";
import { ParentDashboard } from "@/components/parent-dashboard";
import { ParentGate } from "@/components/parent-gate";

export const metadata: Metadata = {
  title: "Grown-up space",
  description: "Family controls, privacy information, and guidance for Kids Bible.",
  robots: { index: false, follow: false },
};

export default function ParentPage() {
  return (
    <ParentGate>
      <ParentDashboard />
    </ParentGate>
  );
}
