import { AppShell } from "@/components/app-shell";
import "@/styles/app.css";
import "@/styles/responsive.css";

export default function JourneyLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
