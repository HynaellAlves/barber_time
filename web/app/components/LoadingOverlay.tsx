import { Scissors } from "lucide-react";

export default function LoadingOverlay() {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <Scissors size={32} className="animate-spin text-black dark:text-brand" />
    </div>
  );
}
