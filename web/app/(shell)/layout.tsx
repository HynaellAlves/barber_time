import { Suspense } from "react";
import { AuthGate } from "./AuthGate";
import LoadingOverlay from "@/app/components/LoadingOverlay";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<LoadingOverlay />}>
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}
