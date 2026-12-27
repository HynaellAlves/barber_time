"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  dayjsLocalizer,
  type SlotInfo,
  type Event as CalendarEvent,
  type ToolbarProps,
  type DateCellWrapperProps,
} from "react-big-calendar";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { CalendarDays, Table2, Trash2, Phone, User, Clock, Scissors } from "lucide-react";
import { apiFetch } from "@/app/lib/apiFetch";
import Modal from "@/app/components/Modal";
import ConfirmModal from "@/app/components/ConfirmModal";
import Badge from "@/app/components/Badge";
import Skeleton from "@/app/components/Skeleton";
import Table from "@/app/components/Table";
import TableRow from "@/app/components/TableRow";
import { useMe } from "@/app/(shell)/contexts/MeContext";
import { useToast } from "@/app/components/ToastProvider";
import { formatPhone } from "@/app/lib/formatters/number";
import AppointmentDetailModal from "./AppointmentDetailModal";

dayjs.locale("pt-br");

const localizer = dayjsLocalizer(dayjs);

type Appointment = {
  id: string;
  lookupCode: string;
  barbershopId: string;
  barberId: string;
  barber?: { name: string } | null;
  startAt: string;
  endAt: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
};

type AppointmentEvent = CalendarEvent & {
  id: string;
  clientPhone: string;
  appointment: Appointment;
};

function toDisplayDate(iso: string): Date {
  const d = new Date(iso);
  return new Date(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    d.getUTCHours(),
    d.getUTCMinutes(),
    d.getUTCSeconds(),
  );
}

function formatTime(date: Date): string {
  return dayjs(date).format("HH:mm");
}

function capitalize(text: string): string {
  return text.replace(/^./, (c) => c.toUpperCase());
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function canDelete(permissions: string[] | undefined) {
  return (
    (permissions?.includes("appointments.deleteall") ||
      permissions?.includes("appointments.deleteown")) ??
    false
  );
}

function canEdit(permissions: string[] | undefined) {
  return (
    (permissions?.includes("appointments.editall") ||
      permissions?.includes("appointments.editown")) ??
    false
  );
}

const ACTIVE_CLASS =
  "flex cursor-pointer items-center justify-center rounded-lg bg-[var(--color-brand-stronger)] p-2 text-white";
const INACTIVE_CLASS =
  "flex cursor-pointer items-center justify-center rounded-lg p-2 text-foreground hover:bg-border-subtle";

function CalendarToolbar({ label }: ToolbarProps<AppointmentEvent, object>) {
  return (
    <div className="rbc-toolbar justify-center">
      <span className="rbc-toolbar-label text-lg font-bold text-foreground">{capitalize(label)}</span>
    </div>
  );
}

function dayKey(date: Date): string {
  return dayjs(date).format("YYYY-MM-DD");
}

function DayCellWrapper({
  children,
  value,
  count,
  onSelectDay,
}: DateCellWrapperProps & { count: number; onSelectDay: (date: Date) => void }) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelectDay(value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelectDay(value);
        }
      }}
      className="day-cell-wrapper relative flex-1 cursor-pointer"
    >
      {children}
      {count > 0 && (
        <span className="absolute top-3 right-3 h-2.5 w-2.5 rounded-full bg-[var(--color-brand-stronger)]" />
      )}
    </div>
  );
}

export default function ScheduleView() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<"calendar" | "table">("calendar");
  const me = useMe();
  const { toast } = useToast();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const canRemove = canDelete(me?.permissions);
  const canModify = canEdit(me?.permissions);

  useEffect(() => {
    let cancelled = false;

    async function loadAppointments() {
      setLoading(true);
      setError("");

      const res = await apiFetch("/api/appointments");

      if (cancelled) return;

      if (!res.ok) {
        setError("Não foi possível carregar os agendamentos.");
        setAppointments([]);
        setLoading(false);
        return;
      }

      const data = await res.json();
      setAppointments(data);
      setLoading(false);
    }

    loadAppointments();

    return () => {
      cancelled = true;
    };
  }, []);

  const events: AppointmentEvent[] = useMemo(
    () =>
      appointments.map((a) => ({
        id: a.id,
        title: a.clientName,
        clientPhone: a.clientPhone,
        appointment: a,
        start: toDisplayDate(a.startAt),
        end: toDisplayDate(a.endAt),
      })),
    [appointments],
  );

  const selectedDayAppointments = useMemo(() => {
    if (!selectedDay) return [];

    return events
      .filter((e) => isSameDay(e.start as Date, selectedDay))
      .map((e) => e.appointment)
      .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  }, [events, selectedDay]);

  function handleSelectSlot(slotInfo: SlotInfo) {
    setSelectedDay(slotInfo.start);
  }

  const countsByDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of events) {
      const key = dayKey(e.start as Date);
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [events]);

  const sortedAppointments = useMemo(
    () =>
      [...events]
        .sort((a, b) => (a.start as Date).getTime() - (b.start as Date).getTime())
        .map((e) => e.appointment),
    [events],
  );

  async function hardDeleteAppointment(id: string) {
    setDeletingId(id);
    const res = await apiFetch(`/api/appointments/${id}`, { method: "DELETE" });

    if (!res.ok) {
      toast("Erro ao excluir agendamento.", "error");
      setDeletingId(null);
      return;
    }

    setAppointments((prev) => prev.filter((a) => a.id !== id));
    if (selectedDayAppointments.length === 1 && selectedDayAppointments[0].id === id) {
      setSelectedDay(null);
    }
    if (editingAppointment?.id === id) {
      setEditingAppointment(null);
    }
    setConfirmingId(null);
    setDeletingId(null);
    toast("Agendamento excluído com sucesso.", "success");
  }

  return (
    <div className="flex flex-col gap-6">
      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-muted-bg p-3"
            >
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-6 w-16" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle py-16 text-center text-red-500">
          <p className="text-sm">{error}</p>
        </div>
      ) : appointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle py-16 text-center text-muted-foreground">
          <CalendarDays size={32} />
          <p className="text-sm">Nenhum agendamento ainda.</p>
        </div>
      ) : (
        <>
          <div className="ml-auto flex w-fit gap-1 rounded-xl border border-border-subtle bg-muted-bg p-1">
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={viewMode === "calendar" ? ACTIVE_CLASS : INACTIVE_CLASS}
              aria-label="Calendário"
              aria-pressed={viewMode === "calendar"}
              title="Calendário"
            >
              <CalendarDays size={18} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={viewMode === "table" ? ACTIVE_CLASS : INACTIVE_CLASS}
              aria-label="Tabela"
              aria-pressed={viewMode === "table"}
              title="Tabela"
            >
              <Table2 size={18} />
            </button>
          </div>

          {viewMode === "calendar" ? (
            <div className="schedule-calendar h-[720px] rounded-2xl border border-border-subtle bg-muted-bg p-3">
              <Calendar
                localizer={localizer}
                culture="pt-br"
                events={[]}
                views={["month"]}
                view="month"
                selectable
                onSelectSlot={handleSelectSlot}
                onDrillDown={(date) => setSelectedDay(date)}
                messages={{
                  today: "Hoje",
                  previous: "Anterior",
                  next: "Próximo",
                  noEventsInRange: "Nenhum agendamento neste período.",
                }}
                formats={{
                  weekdayFormat: (date) => capitalize(dayjs(date).format("ddd")),
                }}
                components={{
                  toolbar: CalendarToolbar,
                  dateCellWrapper: (props: DateCellWrapperProps) => (
                    <DayCellWrapper
                      {...props}
                      count={countsByDay.get(dayKey(props.value)) ?? 0}
                      onSelectDay={setSelectedDay}
                    />
                  ),
                }}
              />
            </div>
          ) : (
            <Table variante="lista">
              {sortedAppointments.map((a) => (
                <TableRow key={a.id} onClick={() => setEditingAppointment(a)}>
                  <div className="flex flex-col gap-1">
                    <span className="flex items-center gap-1 text-sm font-bold text-foreground group-hover:text-surface">
                      <User size={12} className="text-muted-foreground group-hover:text-surface" />
                      {a.clientName}
                    </span>
                    <span className="flex items-center gap-1 text-sm font-medium text-foreground group-hover:text-surface">
                      <Phone size={12} className="text-muted-foreground group-hover:text-surface" />
                      {formatPhone(a.clientPhone)}
                    </span>
                    {a.barber?.name && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground group-hover:text-surface">
                        <Scissors size={12} />
                        {a.barber.name}
                      </span>
                    )}
                    <Badge
                      variant="info"
                      className="mt-1 w-fit font-mono group-hover:bg-background group-hover:text-foreground"
                    >
                      {a.lookupCode}
                    </Badge>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs text-muted-foreground group-hover:text-surface">
                      {dayjs(toDisplayDate(a.startAt)).format("DD/MM/YYYY")}
                    </span>
                    <span className="flex items-center gap-1 text-sm font-medium text-foreground group-hover:text-surface">
                      <Clock size={12} className="text-muted-foreground group-hover:text-surface" />
                      {formatTime(toDisplayDate(a.startAt))} – {formatTime(toDisplayDate(a.endAt))}
                    </span>
                  </div>
                </TableRow>
              ))}
            </Table>
          )}
        </>
      )}

      {selectedDay && (
        <Modal variante="visualizacao" onClose={() => setSelectedDay(null)}>
          <Modal.Cabecalho
            title={capitalize(dayjs(selectedDay).format("dddd, DD [de] MMMM"))}
          />
          <Modal.Corpo>
            {selectedDayAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum agendamento neste dia.</p>
            ) : (
              <Table variante="lista">
                {selectedDayAppointments.map((a) => (
                  <TableRow
                    key={a.id}
                    className="flex flex-col gap-2"
                    onClick={() => setEditingAppointment(a)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-1">
                        <span className="flex items-center gap-1 text-sm font-bold text-foreground group-hover:text-surface">
                          <User size={12} className="text-muted-foreground group-hover:text-surface" />
                          {a.clientName}
                        </span>
                        <span className="flex items-center gap-1 text-sm font-medium text-foreground group-hover:text-surface">
                          <Phone size={12} className="text-muted-foreground group-hover:text-surface" />
                          {formatPhone(a.clientPhone)}
                        </span>
                        {a.barber?.name && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground group-hover:text-surface">
                            <Scissors size={12} />
                            {a.barber.name}
                          </span>
                        )}
                      </div>
                      <span className="flex items-center gap-1 text-sm font-medium text-foreground group-hover:text-surface">
                        <Clock size={12} className="text-muted-foreground group-hover:text-surface" />
                        {formatTime(toDisplayDate(a.startAt))}
                      </span>
                    </div>
                    <Badge
                      variant="info"
                      className="mt-1 w-fit font-mono group-hover:bg-background group-hover:text-foreground"
                    >
                      {a.lookupCode}
                    </Badge>
                  </TableRow>
                ))}
              </Table>
            )}
          </Modal.Corpo>
        </Modal>
      )}

      {confirmingId && (
        <ConfirmModal
          title="Excluir agendamento"
          message="Excluir este agendamento permanentemente? Essa ação não pode ser desfeita."
          icon={Trash2}
          loading={deletingId === confirmingId}
          onConfirm={() => hardDeleteAppointment(confirmingId)}
          onClose={() => setConfirmingId(null)}
        />
      )}

      {editingAppointment && (
        <AppointmentDetailModal
          appointment={editingAppointment}
          canEdit={canModify}
          canDelete={canRemove}
          onClose={() => setEditingAppointment(null)}
          onSaved={(updated) =>
            setAppointments((prev) =>
              prev.map((a) => (a.id === updated.id ? { ...a, ...updated } : a)),
            )
          }
          onRequestDelete={() => setConfirmingId(editingAppointment.id)}
        />
      )}
    </div>
  );
}
