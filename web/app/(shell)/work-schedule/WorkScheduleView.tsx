"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import Button from "@/app/components/Button";
import { InputSelect } from "@/app/components/Input";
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
        <WorkScheduleForm
          schedules={schedules}
          targetUserId={isAdmin ? selectedBarberId : schedules[0].userId}
          onError={(message) => toast(message, "error")}
          onSuccess={() => toast("Horário atualizado com sucesso.", "success")}
        />
      )}

      {!loading && schedules && schedules.length === 0 && !isAdmin && (
        <p className="text-sm text-muted-foreground">
          Nenhum horário de trabalho cadastrado ainda.
        </p>
      )}
    </div>
  );
}

type RowState = {
  closed: boolean;
  startTime: string;
  endTime: string;
  slotIntervalMinutes: number;
};

function WorkScheduleForm({
  schedules,
  targetUserId,
  onError,
  onSuccess,
}: {
  schedules: WorkSchedule[];
  targetUserId: string;
  onError: (message: string) => void;
  onSuccess: () => void;
}) {
  const [rows, setRows] = useState<Record<string, RowState>>(() => {
    const initial: Record<string, RowState> = {};
    for (const schedule of schedules) {
      initial[schedule.weekday] = {
        closed: schedule.closed,
        startTime: toHHMM(schedule.startTime),
        endTime: toHHMM(schedule.endTime),
        slotIntervalMinutes: schedule.slotIntervalMinutes,
      };
    }
    return initial;
  });
  const [saving, setSaving] = useState(false);

  function updateRow(weekday: string, changes: Partial<RowState>) {
    setRows((atual) => ({ ...atual, [weekday]: { ...atual[weekday], ...changes } }));
  }

  async function salvar() {
    setSaving(true);

    const resultados = await Promise.all(
      Object.entries(rows).map(([weekday, row]) =>
        apiFetch(`/api/work-schedules/${targetUserId}/${weekday}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(row),
        }),
      ),
    );

    setSaving(false);

    if (resultados.some((res) => !res.ok)) {
      onError("Erro ao salvar horário.");
      return;
    }

    onSuccess();
  }

  return (
    <div className="flex flex-col gap-3">
      {WEEKDAYS.map((weekday) => {
        const row = rows[weekday];
        if (!row) return null;
        return (
          <WorkScheduleRow
            key={weekday}
            weekday={weekday}
            row={row}
            onChange={(changes) => updateRow(weekday, changes)}
          />
        );
      })}

      <div className="flex justify-end">
        <Button icon={Check} loading={saving} onClick={salvar}>
          Salvar
        </Button>
      </div>
    </div>
  );
}

function WorkScheduleRow({
  weekday,
  row,
  onChange,
}: {
  weekday: string;
  row: RowState;
  onChange: (changes: Partial<RowState>) => void;
}) {
  const { closed, startTime, endTime, slotIntervalMinutes } = row;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          checked={!closed}
          onChange={(e) => onChange({ closed: !e.target.checked })}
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
          onChange={(e) => onChange({ startTime: e.target.value })}
          className="rounded-md border border-border-subtle bg-muted-bg px-2 py-1.5 text-sm text-foreground outline-none focus:border-brand disabled:opacity-50"
        />
        <span className="text-muted-foreground">até</span>
        <input
          type="time"
          value={endTime}
          disabled={closed}
          onChange={(e) => onChange({ endTime: e.target.value })}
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
            onChange={(e) => onChange({ slotIntervalMinutes: Number(e.target.value) })}
            className="w-16 rounded-md border border-border-subtle bg-muted-bg px-2 py-1.5 text-sm text-foreground outline-none focus:border-brand disabled:opacity-50"
          />
        </label>
      </div>
    </div>
  );
}
