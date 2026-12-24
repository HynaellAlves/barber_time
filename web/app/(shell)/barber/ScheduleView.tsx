"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { apiFetch } from "@/app/lib/apiFetch";

type ViewMode = "day" | "week";

type Appointment = {
  id: string;
  startAt: string;
  endAt: string;
  clientName: string;
  clientPhone: string;
};

function isSameDay(column: Date, appointmentStart: Date): boolean {
  return (
    column.getFullYear() === appointmentStart.getUTCFullYear() &&
    column.getMonth() === appointmentStart.getUTCMonth() &&
    column.getDate() === appointmentStart.getUTCDate()
  );
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  });
}

function startOfWeek(date: Date): Date {
  const result = new Date(date);
  const day = result.getDay();
  result.setDate(result.getDate() - day);
  result.setHours(0, 0, 0, 0);
  return result;
}

function addDays(date: Date, amount: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function formatDay(date: Date): string {
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function formatRangeLabel(date: Date, viewMode: ViewMode): string {
  if (viewMode === "day") {
    return date.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  }

  const start = startOfWeek(date);
  const end = addDays(start, 6);
  return `${formatDay(start)} – ${formatDay(end)} de ${end.toLocaleDateString("pt-BR", { year: "numeric" })}`;
}

export default function ScheduleView() {
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [referenceDate, setReferenceDate] = useState(() => new Date());
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  function goToPrevious() {
    setReferenceDate((current) => addDays(current, viewMode === "day" ? -1 : -7));
  }

  function goToNext() {
    setReferenceDate((current) => addDays(current, viewMode === "day" ? 1 : 7));
  }

  function goToToday() {
    setReferenceDate(new Date());
  }

  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(referenceDate), index));

  const visibleDays = viewMode === "week" ? weekDays : [referenceDate];
  const visibleAppointments = appointments
    .filter((a) => visibleDays.some((day) => isSameDay(day, new Date(a.startAt))))
    .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={goToPrevious}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-muted-bg text-muted-foreground hover:text-foreground"
            aria-label="Período anterior"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="min-w-[14rem] text-center text-sm font-medium capitalize text-foreground sm:text-left">
            {formatRangeLabel(referenceDate, viewMode)}
          </span>
          <button
            onClick={goToNext}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-muted-bg text-muted-foreground hover:text-foreground"
            aria-label="Próximo período"
          >
            <ChevronRight size={18} />
          </button>
          <button
            onClick={goToToday}
            className="rounded-md border border-border-subtle px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Hoje
          </button>
        </div>

        <div className="flex gap-1 rounded-md border border-border-subtle p-1">
          {(["day", "week"] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                viewMode === mode
                  ? "bg-brand text-surface"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {mode === "day" ? "Dia" : "Semana"}
            </button>
          ))}
        </div>
      </div>

      {viewMode === "week" ? (
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map((date) => {
            const dayAppointments = appointments
              .filter((a) => isSameDay(date, new Date(a.startAt)))
              .sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());

            return (
              <div
                key={date.toISOString()}
                className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-muted-bg p-3"
              >
                <span className="text-xs font-semibold capitalize text-muted-foreground">
                  {date.toLocaleDateString("pt-BR", { weekday: "short" })}
                </span>
                <span className="text-sm font-bold text-foreground">{formatDay(date)}</span>

                <div className="flex flex-col gap-1">
                  {dayAppointments.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-md bg-brand/10 px-2 py-1 text-xs text-foreground"
                    >
                      <span className="font-semibold">{formatTime(a.startAt)}</span>{" "}
                      <span className="truncate">{a.clientName}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle py-16 text-center text-muted-foreground">
          <p className="text-sm">Carregando agendamentos...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle py-16 text-center text-red-500">
          <p className="text-sm">{error}</p>
        </div>
      ) : visibleAppointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle py-16 text-center text-muted-foreground">
          <CalendarDays size={32} />
          <p className="text-sm">Nenhum agendamento ainda.</p>
        </div>
      ) : viewMode === "day" ? (
        <div className="flex flex-col gap-2">
          {visibleAppointments.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between rounded-xl border border-border-subtle bg-muted-bg p-3"
            >
              <div className="flex flex-col">
                <span className="text-sm font-bold text-foreground">{a.clientName}</span>
                <span className="text-xs text-muted-foreground">{a.clientPhone}</span>
              </div>
              <span className="text-sm font-medium text-foreground">
                {formatTime(a.startAt)} – {formatTime(a.endAt)}
              </span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
