"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  dayjsLocalizer,
  type SlotInfo,
  type Event as CalendarEvent,
  type ToolbarProps,
} from "react-big-calendar";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { CalendarDays } from "lucide-react";
import { apiFetch } from "@/app/lib/apiFetch";
import Modal from "@/app/components/Modal";

dayjs.locale("pt-br");

const localizer = dayjsLocalizer(dayjs);

type Appointment = {
  id: string;
  startAt: string;
  endAt: string;
  clientName: string;
  clientPhone: string;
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

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

const ACTIVE_CLASS =
  "cursor-pointer rounded-lg bg-[var(--color-brand)] px-3 py-1.5 text-sm font-medium text-white";
const INACTIVE_CLASS =
  "cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground";

function CalendarToolbar({ label }: ToolbarProps<AppointmentEvent, object>) {
  return (
    <div className="rbc-toolbar justify-center">
      <span className="rbc-toolbar-label text-lg font-bold text-foreground">{label}</span>
    </div>
  );
}

function EventCard({ event }: { event: AppointmentEvent }) {
  return (
    <div className="flex items-center gap-1 overflow-hidden text-xs leading-tight">
      <span className="font-semibold">{formatTime(event.start as Date)}</span>
      <span className="truncate">{event.title as string}</span>
    </div>
  );
}

export default function ScheduleView() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<"calendar" | "table">("calendar");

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

  function handleSelectEvent(event: AppointmentEvent) {
    setSelectedDay(event.start as Date);
  }

  const sortedAppointments = useMemo(
    () =>
      [...events]
        .sort((a, b) => (a.start as Date).getTime() - (b.start as Date).getTime())
        .map((e) => e.appointment),
    [events],
  );

  return (
    <div className="flex flex-col gap-6">
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle py-16 text-center text-muted-foreground">
          <p className="text-sm">Carregando agendamentos...</p>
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
          <div className="flex w-fit gap-1 rounded-xl border border-border-subtle bg-muted-bg p-1">
            <button
              type="button"
              onClick={() => setViewMode("calendar")}
              className={viewMode === "calendar" ? ACTIVE_CLASS : INACTIVE_CLASS}
            >
              Calendário
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={viewMode === "table" ? ACTIVE_CLASS : INACTIVE_CLASS}
            >
              Tabela
            </button>
          </div>

          {viewMode === "calendar" ? (
            <div className="schedule-calendar h-[720px] rounded-2xl border border-border-subtle bg-muted-bg p-3">
              <Calendar
                localizer={localizer}
                culture="pt-br"
                events={events}
                views={["month"]}
                view="month"
                selectable
                onSelectSlot={handleSelectSlot}
                onSelectEvent={handleSelectEvent}
                messages={{
                  today: "Hoje",
                  previous: "Anterior",
                  next: "Próximo",
                  noEventsInRange: "Nenhum agendamento neste período.",
                }}
                components={{
                  event: EventCard,
                  toolbar: CalendarToolbar,
                }}
              />
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {sortedAppointments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-xl border border-border-subtle bg-muted-bg p-3"
                >
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-foreground">{a.clientName}</span>
                    <span className="text-xs text-muted-foreground">{a.clientPhone}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs text-muted-foreground">
                      {dayjs(toDisplayDate(a.startAt)).format("DD/MM/YYYY")}
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {formatTime(toDisplayDate(a.startAt))} – {formatTime(toDisplayDate(a.endAt))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {selectedDay && (
        <Modal variante="visualizacao" onClose={() => setSelectedDay(null)}>
          <Modal.Cabecalho
            title={dayjs(selectedDay).format("dddd, DD [de] MMMM").replace(/^./, (c) => c.toUpperCase())}
          />
          <Modal.Corpo>
            {selectedDayAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum agendamento neste dia.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {selectedDayAppointments.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-border-subtle bg-muted-bg p-3"
                  >
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-foreground">{a.clientName}</span>
                      <span className="text-xs text-muted-foreground">{a.clientPhone}</span>
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {formatTime(toDisplayDate(a.startAt))} – {formatTime(toDisplayDate(a.endAt))}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Modal.Corpo>
        </Modal>
      )}
    </div>
  );
}
