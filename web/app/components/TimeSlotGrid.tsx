export type TimeSlot = { startAt: string; endAt: string };

function formatarHora(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(iso));
}

export default function TimeSlotGrid({
  slots,
  selected,
  onSelect,
}: {
  slots: TimeSlot[];
  selected: TimeSlot | null;
  onSelect: (slot: TimeSlot) => void;
}) {
  return (
    <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto pr-1">
      {slots.map((s) => (
        <button
          key={s.startAt}
          type="button"
          onClick={() => onSelect(s)}
          className={`rounded-md border px-2 py-2 text-sm ${
            selected?.startAt === s.startAt
              ? "border-brand bg-brand font-semibold text-surface"
              : "border-border-subtle bg-muted-bg text-foreground hover:border-brand"
          }`}
        >
          {formatarHora(s.startAt)}
        </button>
      ))}
    </div>
  );
}
