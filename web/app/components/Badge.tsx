type BadgeVariant = "info" | "success" | "danger" | "neutral";

const VARIANTE_CLASSNAME: Record<BadgeVariant, string> = {
  info: "bg-amber-500/15 text-amber-600",
  success: "bg-green-500/15 text-green-600",
  danger: "bg-red-500/15 text-red-500",
  neutral: "bg-border-subtle text-foreground",
};

type BadgeProps = {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
};

export default function Badge({ variant = "neutral", className = "", children }: BadgeProps) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-semibold ${VARIANTE_CLASSNAME[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
