"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import { apiFetch } from "@/app/lib/apiFetch";

type Barber = {
  id: string;
  name: string;
};

type WorkSchedule = {
  userId: string;
  weekday: string;
  startTime: string;
  endTime: string;
  closed: boolean;
  slotIntervalMinutes: number;
};

const WEEKDAYS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB"] as const;

const WEEKDAY_LABELS: Record<string, string> = {
  DOM: "Domingo",
  SEG: "Segunda-feira",
  TER: "Terça-feira",
  QUA: "Quarta-feira",
  QUI: "Quinta-feira",
  SEX: "Sexta-feira",
  SAB: "Sábado",
};

function toHHMM(iso: string): string {
  return new Date(iso).toISOString().slice(11, 16);
}

export default function WorkScheduleView({ barbers }: { barbers: Barber[] }) {
  const me = useMe();
  const { toast } = useToast();
  const isAdmin = me?.permissions.includes("schedules.readall") ?? false;

  const [selectedBarberId, setSelectedBarberId] = useState(barbers[0]?.id ?? "");
  const [schedules, setSchedules] = useState<WorkSchedule[] | null>(null);
  const [loading, setLoading] = useState(!(isAdmin && !selectedBarberId));

  useEffect(() => {
    if (isAdmin && !selectedBarberId) {
      return;
    }

    let cancelled = false;

    async function loadSchedules() {
      setLoading(true);
      const query = isAdmin ? `?userId=${encodeURIComponent(selectedBarberId)}` : "";
      try {
        const res = await apiFetch(`/api/work-schedules${query}`);
        const data = res.ok ? await res.json() : [];
        if (!cancelled) setSchedules(data);
      } catch {
        if (!cancelled) setSchedules([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSchedules();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, selectedBarberId]);

  if (isAdmin && barbers.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">Nenhum barbeiro cadastrado ainda.</p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {isAdmin && (
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-medium text-muted-foreground">Barbeiro</label>
          <select
            className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand sm:max-w-xs"
            value={selectedBarberId}
            onChange={(e) => setSelectedBarberId(e.target.value)}
          >
            {barbers.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 size={16} className="animate-spin" />
          Carregando...
        </div>
      )}

      {!loading && schedules && schedules.length > 0 && (
        <div className="flex flex-col gap-3">
          {WEEKDAYS.map((weekday) => {
            const schedule = schedules.find((s) => s.weekday === weekday);
            if (!schedule) return null;
            return (
              <WorkScheduleRow
                key={weekday}
                weekday={weekday}
                schedule={schedule}
                targetUserId={isAdmin ? selectedBarberId : schedule.userId}
                onError={(message) => toast(message, "error")}
                onSuccess={() => toast("Horário atualizado com sucesso.", "success")}
              />
            );
          })}
        </div>
      )}

      {!loading && schedules && schedules.length === 0 && !isAdmin && (
        <p className="text-sm text-muted-foreground">
          Nenhum horário de trabalho cadastrado ainda.
        </p>
      )}
    </div>
  );
}

function WorkScheduleRow({
  weekday,
  schedule,
  targetUserId,
  onError,
  onSuccess,
}: {
  weekday: string;
  schedule: WorkSchedule;
  targetUserId: string;
  onError: (message: string) => void;
  onSuccess: () => void;
}) {
  const [closed, setClosed] = useState(schedule.closed);
  const [startTime, setStartTime] = useState(toHHMM(schedule.startTime));
  const [endTime, setEndTime] = useState(toHHMM(schedule.endTime));
  const [slotIntervalMinutes, setSlotIntervalMinutes] = useState(schedule.slotIntervalMinutes);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const res = await apiFetch(`/api/work-schedules/${targetUserId}/${weekday}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ closed, startTime, endTime, slotIntervalMinutes }),
    });

    setSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      onError(body?.message ?? "Erro ao salvar horário.");
      return;
    }

    onSuccess();
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={!closed}
          onChange={(e) => setClosed(!e.target.checked)}
          className="h-4 w-4 cursor-pointer accent-brand"
        />
        <span className="w-32 text-sm font-medium text-foreground">
          {WEEKDAY_LABELS[weekday]}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="time"
          value={startTime}
          disabled={closed}
          onChange={(e) => setStartTime(e.target.value)}
          className="rounded-md border border-border-subtle bg-muted-bg px-2 py-1.5 text-sm text-foreground outline-none focus:border-brand disabled:opacity-50"
        />
        <span className="text-muted-foreground">até</span>
        <input
          type="time"
          value={endTime}
          disabled={closed}
          onChange={(e) => setEndTime(e.target.value)}
          className="rounded-md border border-border-subtle bg-muted-bg px-2 py-1.5 text-sm text-foreground outline-none focus:border-brand disabled:opacity-50"
        />
        <label className="flex items-center gap-1.5 text-sm text-muted-foreground">
          Intervalo (min)
          <input
            type="number"
            min={5}
            step={5}
            value={slotIntervalMinutes}
            disabled={closed}
            onChange={(e) => setSlotIntervalMinutes(Number(e.target.value))}
            className="w-16 rounded-md border border-border-subtle bg-muted-bg px-2 py-1.5 text-sm text-foreground outline-none focus:border-brand disabled:opacity-50"
          />
        </label>
        <Button icon={Check} loading={saving} onClick={save} variant="ghost">
          Salvar
        </Button>
      </div>
    </div>
  );
}
