import { LucideIcon } from "lucide-react";

type StatCardProps = {
  icon: LucideIcon;
  value: number | string;
  label: string;
  description: string;
};

export default function StatCard({ icon: Icon, value, label, description }: StatCardProps) {
  return (
    <div className="max-w-xs rounded-xl border border-border-subtle bg-muted-bg p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand/15 text-brand">
          <Icon size={20} />
        </div>
        <p className="text-3xl font-bold text-foreground">{value}</p>
      </div>
      <p className="mt-3 text-xs font-bold tracking-wide text-foreground">{label}</p>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
