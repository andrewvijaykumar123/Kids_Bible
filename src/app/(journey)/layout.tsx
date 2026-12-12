import { AppShell } from "@/components/app-shell";

export default function JourneyLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
