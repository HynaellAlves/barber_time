"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";

type ViewMode = "day" | "week";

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
          {weekDays.map((date) => (
            <div
              key={date.toISOString()}
              className="flex flex-col gap-2 rounded-xl border border-border-subtle bg-muted-bg p-3"
            >
              <span className="text-xs font-semibold capitalize text-muted-foreground">
                {date.toLocaleDateString("pt-BR", { weekday: "short" })}
              </span>
              <span className="text-sm font-bold text-foreground">{formatDay(date)}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle py-16 text-center text-muted-foreground">
        <CalendarDays size={32} />
        <p className="text-sm">Nenhum agendamento ainda.</p>
      </div>
    </div>
  );
}
