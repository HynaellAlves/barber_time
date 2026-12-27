"use client";

import { useState } from "react";
import { Clock, Timer, X, Check } from "lucide-react";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import Switch from "@/app/components/Switch";
import { InputHora, InputNumero } from "@/app/components/Input";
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
        <Modal.Colunas>
          <InputHora
            label="Início"
            value={startTime}
            onChange={setStartTime}
            icon={Clock}
            disabled={closed}
          />
          <InputHora
            label="Fim"
            value={endTime}
            onChange={setEndTime}
            icon={Clock}
            disabled={closed}
          />
        </Modal.Colunas>

        <InputNumero
          label="Intervalo (min)"
          value={String(slotIntervalMinutes)}
          onChange={(v) => setSlotIntervalMinutes(Number(v))}
          icon={Timer}
          disabled={closed}
        />

        <Switch label="Aberto neste dia" checked={!closed} onChange={(v) => setClosed(!v)} />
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
