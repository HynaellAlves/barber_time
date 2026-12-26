"use client";

import { useState } from "react";
import { Clock, X, Check } from "lucide-react";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import { apiFetch } from "@/app/lib/apiFetch";

type WorkSchedule = {
  userId: string;
  weekday: string;
  startTime: string;
  endTime: string;
  closed: boolean;
  slotIntervalMinutes: number;
};

function toHHMM(time: string): string {
  return time.slice(0, 5);
}

export default function WorkScheduleDetailModal({
  schedule,
  weekdayLabel,
  targetUserId,
  onClose,
  onSaved,
  onError,
}: {
  schedule: WorkSchedule;
  weekdayLabel: string;
  targetUserId: string;
  onClose: () => void;
  onSaved: (updated: WorkSchedule) => void;
  onError: (message: string) => void;
}) {
  const [closed, setClosed] = useState(schedule.closed);
  const [startTime, setStartTime] = useState(toHHMM(schedule.startTime));
  const [endTime, setEndTime] = useState(toHHMM(schedule.endTime));
  const [slotIntervalMinutes, setSlotIntervalMinutes] = useState(schedule.slotIntervalMinutes);
  const [saving, setSaving] = useState(false);

  async function salvar() {
    setSaving(true);

    const res = await apiFetch(`/api/work-schedules/${targetUserId}/${schedule.weekday}`, {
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

    onSaved({ ...schedule, closed, startTime, endTime, slotIntervalMinutes });
    onClose();
  }

  return (
    <Modal variante="editContent" onClose={onClose}>
      <Modal.Cabecalho title={weekdayLabel} icon={Clock} />

      <Modal.Corpo>
        <label className="flex items-center gap-2 text-sm font-medium text-foreground">
          <input
            type="checkbox"
            checked={!closed}
            onChange={(e) => setClosed(!e.target.checked)}
            className="h-4 w-4 cursor-pointer accent-brand"
          />
          Aberto neste dia
        </label>

        <div className="flex flex-wrap items-center gap-3">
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
        </div>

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
      </Modal.Corpo>

      <Modal.Rodape>
        <Button
          type="button"
          variant="ghost"
          icon={X}
          onClick={onClose}
          disabled={saving}
          className="font-semibold"
        >
          Cancelar
        </Button>
        <Button icon={Check} loading={saving} onClick={salvar}>
          Salvar
        </Button>
      </Modal.Rodape>
    </Modal>
  );
}
