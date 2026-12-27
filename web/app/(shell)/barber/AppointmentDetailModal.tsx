"use client";

import { useState } from "react";
import {
  CalendarClock,
  CalendarDays,
  Phone,
  Mail,
  Clock,
  Pencil,
  Trash2,
  X,
  Check,
  Search,
} from "lucide-react";
import Modal from "@/app/components/Modal";
import Button from "@/app/components/Button";
import { InputTexto, InputTelefone, InputEmail, InputData } from "@/app/components/Input";
import TimeSlotGrid, { type TimeSlot } from "@/app/components/TimeSlotGrid";
import { useToast } from "@/app/components/ToastProvider";
import { apiFetch } from "@/app/lib/apiFetch";

type Appointment = {
  id: string;
  barbershopId: string;
  barberId: string;
  startAt: string;
  endAt: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
};

const WEEKDAYS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB"] as const;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// O horário é tratado como "hora de parede" rotulada em UTC em todo o app
// (ver toDisplayDate em ScheduleView.tsx), nunca convertido de fato a partir
// do fuso do navegador — por isso extraímos os campos UTC diretamente, sem
// passar pelo parser local do dayjs.
function dataUTC(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function horaUTC(iso: string): string {
  const d = new Date(iso);
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export default function AppointmentDetailModal({
  appointment,
  canEdit,
  canDelete,
  onClose,
  onSaved,
  onRequestDelete,
}: {
  appointment: Appointment;
  canEdit: boolean;
  canDelete: boolean;
  onClose: () => void;
  onSaved: (updated: Appointment) => void;
  onRequestDelete: () => void;
}) {
  const { toast } = useToast();
  const originalDate = dataUTC(appointment.startAt);
  const durationMinutes = Math.round(
    (new Date(appointment.endAt).getTime() - new Date(appointment.startAt).getTime()) / 60000,
  );

  const [editing, setEditing] = useState(false);
  const [date, setDate] = useState(originalDate);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [slot, setSlot] = useState<TimeSlot | null>({
    startAt: appointment.startAt,
    endAt: appointment.endAt,
  });
  const [buscandoHorarios, setBuscandoHorarios] = useState(false);
  const [clientName, setClientName] = useState(appointment.clientName);
  const [clientPhone, setClientPhone] = useState(appointment.clientPhone);
  const [clientEmail, setClientEmail] = useState(appointment.clientEmail);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function cancelarEdicao() {
    setDate(originalDate);
    setSlots([]);
    setSlot({ startAt: appointment.startAt, endAt: appointment.endAt });
    setClientName(appointment.clientName);
    setClientPhone(appointment.clientPhone);
    setClientEmail(appointment.clientEmail);
    setError("");
    setEditing(false);
  }

  async function buscarHorarios() {
    setError("");
    setBuscandoHorarios(true);
    setSlots([]);
    try {
      const weekday = WEEKDAYS[new Date(`${date}T00:00:00`).getDay()];
      const params = new URLSearchParams({
        date,
        weekday,
        durationMinutes: String(durationMinutes),
        excludeAppointmentId: appointment.id,
      });
      const res = await fetch(
        `/api/public-booking/barbershops/${appointment.barbershopId}/barbers/${appointment.barberId}/availability?${params.toString()}`,
      );
      const body = await res.json();
      setSlots(body ?? []);
    } catch {
      setError("Erro ao buscar horários. Tente novamente.");
    } finally {
      setBuscandoHorarios(false);
    }
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!slot) {
      setError("Selecione um horário.");
      return;
    }

    const payload: Record<string, string> = {};

    if (slot.startAt !== appointment.startAt || slot.endAt !== appointment.endAt) {
      payload.startAt = slot.startAt;
      payload.endAt = slot.endAt;
    }
    if (clientName !== appointment.clientName) payload.clientName = clientName;
    if (clientPhone !== appointment.clientPhone) payload.clientPhone = clientPhone;
    if (clientEmail !== appointment.clientEmail) payload.clientEmail = clientEmail;

    if (Object.keys(payload).length === 0) {
      onClose();
      return;
    }

    setSaving(true);
    const res = await apiFetch(`/api/appointments/${appointment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = body?.message ?? "Erro ao editar agendamento.";
      setError(message);
      toast(message, "error");
      setSaving(false);
      return;
    }

    const atualizado = await res.json();
    setSaving(false);
    toast("Agendamento atualizado com sucesso.", "success");
    onSaved(atualizado);
    onClose();
  }

  return (
    <Modal variante={editing ? "editContent" : "detalhe"} onClose={onClose}>
      <Modal.Cabecalho title={editing ? "Editar agendamento" : "Agendamento"} icon={CalendarClock} />

      <form onSubmit={salvar} className="contents">
        <Modal.Corpo>
          <InputTexto label="Nome" value={clientName} onChange={setClientName} required />
          <InputTelefone
            label="Telefone"
            value={clientPhone}
            onChange={setClientPhone}
            icon={Phone}
            required
          />
          <InputEmail
            label="E-mail"
            value={clientEmail}
            onChange={setClientEmail}
            icon={Mail}
            required
          />

          {editing ? (
            <>
              <InputData
                label="Data"
                value={date}
                onChange={(v) => {
                  setDate(v);
                  setSlots([]);
                  setSlot(null);
                }}
                icon={CalendarDays}
                required
              />
              <Button
                type="button"
                icon={Search}
                onClick={buscarHorarios}
                disabled={!date || buscandoHorarios}
                loading={buscandoHorarios}
                className="w-full"
              >
                Ver horários
              </Button>

              {slots.length > 0 && <TimeSlotGrid slots={slots} selected={slot} onSelect={setSlot} />}

              {date !== originalDate && !buscandoHorarios && slots.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Clique em &quot;Ver horários&quot; para ver os horários disponíveis nessa data.
                </p>
              )}
            </>
          ) : (
            <Modal.Secao label="Data e horário" icon={Clock}>
              {originalDate.split("-").reverse().join("/")} · {horaUTC(appointment.startAt)} –{" "}
              {horaUTC(appointment.endAt)}
            </Modal.Secao>
          )}

          {editing && error && <p className="text-sm text-red-500">{error}</p>}
        </Modal.Corpo>

        <Modal.Rodape>
          {editing ? (
            <>
              <Button
                type="button"
                variant="ghost"
                icon={X}
                onClick={cancelarEdicao}
                disabled={saving}
                className="font-semibold"
              >
                Cancelar
              </Button>
              <Button type="submit" icon={Check} loading={saving}>
                Salvar
              </Button>
            </>
          ) : (
            <>
              {canEdit && (
                <Button
                  type="button"
                  variant="ghost"
                  icon={Pencil}
                  onClick={() => setEditing(true)}
                >
                  Editar
                </Button>
              )}
              {canDelete && (
                <Button type="button" variant="danger" icon={Trash2} onClick={onRequestDelete}>
                  Excluir
                </Button>
              )}
            </>
          )}
        </Modal.Rodape>
      </form>
    </Modal>
  );
}
