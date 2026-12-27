"use client";

import { useEffect, useState } from "react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Badge from "@/app/components/Badge";
import Skeleton from "@/app/components/Skeleton";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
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

const WEEKDAYS = ["SEG", "TER", "QUA", "QUI", "SEX", "SAB", "DOM"] as const;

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
        <Table variante="lista">
          {WEEKDAYS.map((weekday) => (
            <TableRow key={weekday}>
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-5 w-16" />
              </div>
              <div className="flex flex-col items-end gap-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-3 w-28" />
              </div>
            </TableRow>
          ))}
        </Table>
      )}

      {!loading && schedules && schedules.length > 0 && (
        <Table variante="lista">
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
        </Table>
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
    <TableRow onClick={onEdit}>
      <div className="flex flex-col gap-1">
        <span className="text-sm font-bold text-foreground group-hover:text-surface">{WEEKDAY_LABELS[weekday]}</span>
        <Badge
          variant={schedule.closed ? "neutral" : "success"}
          className="w-fit group-hover:bg-background group-hover:text-foreground"
        >
          {schedule.closed ? "Fechado" : "Aberto"}
        </Badge>
      </div>

      {!schedule.closed && (
        <div className="flex flex-col items-end">
          <span className="text-sm font-medium text-foreground group-hover:text-surface">
            {toHHMM(schedule.startTime)} – {toHHMM(schedule.endTime)}
          </span>
          <span className="text-xs text-muted-foreground group-hover:text-surface">
            Intervalo: {schedule.slotIntervalMinutes} min
          </span>
        </div>
      )}
    </TableRow>
  );
}
