"use client";

import { useEffect, useState } from "react";
import { Loader2, Pencil } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Badge from "@/app/components/Badge";
import { InputSelect } from "@/app/components/Input";
import { apiFetch } from "@/app/lib/apiFetch";
import WorkScheduleDetailModal from "./WorkScheduleDetailModal";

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

function toHHMM(time: string): string {
  return time.slice(0, 5);
}

export default function WorkScheduleView({ barbers }: { barbers: Barber[] }) {
  const me = useMe();
  const { toast } = useToast();
  const isAdmin = me?.permissions.includes("schedules.readall") ?? false;

  const [selectedBarberId, setSelectedBarberId] = useState(barbers[0]?.id ?? "");
  const [schedules, setSchedules] = useState<WorkSchedule[] | null>(null);
  const [loading, setLoading] = useState(!(isAdmin && !selectedBarberId));
  const [editingWeekday, setEditingWeekday] = useState<string | null>(null);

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

  const targetUserId = isAdmin ? selectedBarberId : (schedules?.[0]?.userId ?? "");
  const editingSchedule = schedules?.find((s) => s.weekday === editingWeekday) ?? null;

  function handleSaved(updated: WorkSchedule) {
    setSchedules((prev) =>
      prev ? prev.map((s) => (s.weekday === updated.weekday ? updated : s)) : prev,
    );
    toast("Horário atualizado com sucesso.", "success");
  }

  return (
    <div className="flex flex-col gap-6">
      {isAdmin && (
        <div className="sm:max-w-xs">
          <InputSelect
            label="Barbeiro"
            value={selectedBarberId}
            onChange={setSelectedBarberId}
            opcoes={barbers.map((b) => ({ value: b.id, label: b.name }))}
          />
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 size={16} className="animate-spin" />
          Carregando...
        </div>
      )}

      {!loading && schedules && schedules.length > 0 && (
        <div className="flex flex-col gap-2">
          {WEEKDAYS.map((weekday) => {
            const schedule = schedules.find((s) => s.weekday === weekday);
            if (!schedule) return null;
            return (
              <WorkScheduleRow
                key={weekday}
                weekday={weekday}
                schedule={schedule}
                onEdit={() => setEditingWeekday(weekday)}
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

      {editingSchedule && (
        <WorkScheduleDetailModal
          schedule={editingSchedule}
          weekdayLabel={WEEKDAY_LABELS[editingSchedule.weekday]}
          targetUserId={targetUserId}
          onClose={() => setEditingWeekday(null)}
          onSaved={handleSaved}
          onError={(message) => toast(message, "error")}
        />
      )}
    </div>
  );
}

function WorkScheduleRow({
  weekday,
  schedule,
  onEdit,
}: {
  weekday: string;
  schedule: WorkSchedule;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-muted-bg p-3">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-bold text-foreground">{WEEKDAY_LABELS[weekday]}</span>
        <Badge variant={schedule.closed ? "neutral" : "success"} className="w-fit">
          {schedule.closed ? "Fechado" : "Aberto"}
        </Badge>
      </div>

      <div className="flex items-center gap-2">
        {!schedule.closed && (
          <div className="flex flex-col items-end">
            <span className="text-sm font-medium text-foreground">
              {toHHMM(schedule.startTime)} – {toHHMM(schedule.endTime)}
            </span>
            <span className="text-xs text-muted-foreground">
              Intervalo: {schedule.slotIntervalMinutes} min
            </span>
          </div>
        )}
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Editar horário de ${WEEKDAY_LABELS[weekday]}`}
          title="Editar horário"
          className="cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-border-subtle hover:text-brand"
        >
          <Pencil size={16} />
        </button>
      </div>
    </div>
  );
}
