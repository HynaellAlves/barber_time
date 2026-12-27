"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Scissors, ArrowLeft, ArrowRight, Check, Clock, Copy } from "lucide-react";
import Button from "@/app/components/Button";
import { InputTexto, InputTelefone, InputEmail } from "@/app/components/Input";
import TimeSlotGrid, { type TimeSlot } from "@/app/components/TimeSlotGrid";
import { useToast } from "@/app/components/ToastProvider";
import { formatCurrency } from "@/app/lib/formatters/number";

type Barbershop = { id: string; name: string };
type Barber = { id: string; name: string };
type Service = { id: string; name: string; durationMinutes: number; price: string };
type Slot = TimeSlot;

const WEEKDAYS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB"] as const;

function formatarHora(iso: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(iso));
}

function formatarData(data: string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${data}T00:00:00.000Z`));
}

export default function AgendarForm() {
  // O Next.js (cacheComponents) mantém o componente vivo ao navegar pra
  // outra rota e voltar (React Activity), em vez de desmontar. O
  // bfcacheId muda a cada navegação por push/replace (ex.: clique num
  // <Link>), mas se mantém em voltar/avançar do navegador — usá-lo como
  // key remonta o formulário do zero só no primeiro caso, sem perder o
  // "voltar" do navegador.
  const { bfcacheId } = useRouter();

  return (
    <Fragment key={bfcacheId}>
      <AgendarFormInner />
    </Fragment>
  );
}

function AgendarFormInner() {
  const { toast } = useToast();
  const [etapa, setEtapa] = useState(1);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [barbershopId, setBarbershopId] = useState("");

  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [barberId, setBarberId] = useState("");

  const [services, setServices] = useState<Service[]>([]);
  const [serviceIds, setServiceIds] = useState<string[]>([]);

  const [date, setDate] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState<Slot | null>(null);

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");

  const [lookupCode, setLookupCode] = useState("");

  const selectedServices = services.filter((s) => serviceIds.includes(s.id));
  const durationMinutes = selectedServices.reduce((soma, s) => soma + s.durationMinutes, 0);
  const total = selectedServices.reduce((soma, s) => soma + Number(s.price), 0);
  const selectedBarbershop = barbershops.find((b) => b.id === barbershopId);
  const selectedBarber = barbers.find((b) => b.id === barberId);

  async function confirmarBarbershop() {
    if (!barbershopId) return;
    setErro("");
    setEtapa(2);
    setLoading(true);
    try {
      const res = await fetch(`/api/public-booking/barbershops/${barbershopId}/barbers`);
      setBarbers((await res.json()) ?? []);
    } catch {
      setErro("Erro ao carregar barbeiros. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  async function confirmarBarber() {
    if (!barberId) return;
    setErro("");
    setEtapa(3);
    setLoading(true);
    try {
      const res = await fetch(`/api/public-booking/barbers/${barberId}/services`);
      setServices((await res.json()) ?? []);
    } catch {
      setErro("Erro ao carregar serviços. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  function alternarService(id: string) {
    setServiceIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  }

  async function buscarHorarios() {
    if (!date || serviceIds.length === 0) return;
    setErro("");
    setLoading(true);
    setSlots([]);
    setSlot(null);
    try {
      const weekday = WEEKDAYS[new Date(`${date}T00:00:00`).getDay()];
      const params = new URLSearchParams({
        date,
        weekday,
        durationMinutes: String(durationMinutes),
      });
      const res = await fetch(
        `/api/public-booking/barbershops/${barbershopId}/barbers/${barberId}/availability?${params.toString()}`,
      );
      const body = await res.json();
      setSlots(body ?? []);
    } catch {
      setErro("Erro ao buscar horários. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    if (!slot) return;
    setErro("");
    setLoading(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barbershopId,
          barberId,
          startAt: slot.startAt,
          endAt: slot.endAt,
          clientName,
          clientPhone,
          clientEmail,
          serviceIds,
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        setErro(body?.message ?? "Erro ao confirmar agendamento.");
        setLoading(false);
        return;
      }
      setLookupCode(body.lookupCode);
      setEtapa(6);
    } catch {
      setErro("Erro ao confirmar agendamento. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function carregarBarbershops() {
      setLoading(true);
      try {
        const res = await fetch("/api/public-booking/barbershops");
        const body = await res.json();
        if (cancelled) return;
        setBarbershops(body ?? []);
      } catch {
        if (!cancelled) setErro("Erro ao carregar barbearias. Tente novamente.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    carregarBarbershops();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative flex h-[640px] w-full max-w-md flex-col overflow-y-auto rounded-2xl border border-border-subtle bg-background/90 p-10 shadow-2xl backdrop-blur-xl">
      {loading && (
        <div
          role="status"
          aria-label="Carregando"
          className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-background/80 backdrop-blur-sm"
        >
          <Scissors size={32} className="animate-spin text-black dark:text-brand" />
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand-strong/70 text-brand-strong">
          <Scissors size={22} />
        </div>
        <h1 className="text-xl font-bold leading-tight text-foreground">
          BARBER <span className="text-brand-strong">TIME</span>
        </h1>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">Agende seu horário em poucos passos.</p>

      {erro && <p className="mt-4 text-sm text-red-500">{erro}</p>}

      {etapa === 1 && (
        <div className="mt-8 flex flex-col gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Escolha a barbearia
          </span>

          <div className="flex max-h-64 flex-col gap-2 overflow-y-auto pr-1">
            {barbershops.map((b) => (
              <button
                key={b.id}
                onClick={() => setBarbershopId(b.id)}
                className={`rounded-md border bg-muted-bg px-3 py-2 text-left text-sm ${
                  barbershopId === b.id
                    ? "border-brand-strong bg-brand-strong/10 text-brand-strong"
                    : "border-border-subtle text-foreground hover:border-brand"
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>

          <Button
            disabled={!barbershopId || loading}
            onClick={confirmarBarbershop}
            className="mt-2 w-full rounded-md !bg-brand-strong py-2.5 text-sm font-medium !text-white hover:!bg-brand-stronger"
          >
            Continuar <ArrowRight size={14} />
          </Button>
        </div>
      )}

      {etapa === 2 && (
        <div className="mt-8 flex flex-col gap-2">
          <span className="text-xs font-medium text-muted-foreground">Escolha o barbeiro</span>

          <div className="flex max-h-64 flex-col gap-2 overflow-y-auto pr-1">
            {barbers.map((b) => (
              <button
                key={b.id}
                onClick={() => setBarberId(b.id)}
                className={`rounded-md border bg-muted-bg px-3 py-2 text-left text-sm ${
                  barberId === b.id
                    ? "border-brand-strong bg-brand-strong/10 text-brand-strong"
                    : "border-border-subtle text-foreground hover:border-brand"
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>

          <Button
            disabled={!barberId || loading}
            onClick={confirmarBarber}
            className="mt-2 w-full rounded-md !bg-brand-strong py-2.5 text-sm font-medium !text-white hover:!bg-brand-stronger"
          >
            Continuar <ArrowRight size={14} />
          </Button>
          <Button variant="ghost" onClick={() => setEtapa(1)}>
            <ArrowLeft size={14} /> Voltar
          </Button>
        </div>
      )}

      {etapa === 3 && (
        <div className="mt-8 flex flex-col gap-3">
          <span className="text-xs font-medium text-muted-foreground">Escolha os serviços</span>

          <div className="flex max-h-64 flex-col gap-2 overflow-y-auto pr-1">
            {services.map((s) => (
              <label
                key={s.id}
                className="flex items-center justify-between gap-2 rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground"
              >
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={serviceIds.includes(s.id)}
                    onChange={() => alternarService(s.id)}
                  />
                  {s.name} ({s.durationMinutes}min)
                </span>
                <span>{formatCurrency(Number(s.price))}</span>
              </label>
            ))}
          </div>

          {serviceIds.length > 0 && (
            <p className="flex justify-between border-t border-border-subtle pt-2 text-sm font-semibold text-foreground">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </p>
          )}

          <Button
            disabled={serviceIds.length === 0}
            onClick={() => setEtapa(4)}
            className="mt-2 w-full rounded-md !bg-brand-strong py-2.5 text-sm font-medium !text-white hover:!bg-brand-stronger"
          >
            Continuar <ArrowRight size={14} />
          </Button>
          <Button variant="ghost" onClick={() => setEtapa(2)}>
            <ArrowLeft size={14} /> Voltar
          </Button>
        </div>
      )}

      {etapa === 4 && (
        <div className="mt-8 flex flex-col gap-3">
          <span className="text-xs font-medium text-muted-foreground">
            Escolha a data e o horário
          </span>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setSlot(null);
              setSlots([]);
            }}
            className="rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground outline-none focus:border-brand"
          />
          <Button
            onClick={buscarHorarios}
            disabled={!date || loading}
            className="w-full rounded-md !bg-brand-strong py-2.5 text-sm font-medium !text-white hover:!bg-brand-stronger"
          >
            Ver horários disponíveis
          </Button>

          {slots.length > 0 && (
            <TimeSlotGrid slots={slots} selected={slot} onSelect={setSlot} />
          )}

          {date && !loading && slots.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum horário disponível nessa data.
            </p>
          )}

          <Button
            disabled={!slot}
            onClick={() => setEtapa(5)}
            className="mt-2 w-full rounded-md !bg-brand-strong py-2.5 text-sm font-medium !text-white hover:!bg-brand-stronger"
          >
            Continuar <ArrowRight size={14} />
          </Button>
          <Button variant="ghost" onClick={() => setEtapa(3)}>
            <ArrowLeft size={14} /> Voltar
          </Button>
        </div>
      )}

      {etapa === 5 && (
        <form onSubmit={confirmar} className="mt-8 flex flex-col gap-4" autoComplete="off">
          <span className="text-xs font-medium text-muted-foreground">Seus dados</span>
          <InputTexto label="Nome" value={clientName} onChange={setClientName} required />
          <InputTelefone label="Telefone" value={clientPhone} onChange={setClientPhone} required />
          <InputEmail label="E-mail" value={clientEmail} onChange={setClientEmail} required />

          <Button
            type="submit"
            icon={Check}
            disabled={loading}
            className="mt-2 w-full rounded-md !bg-brand-strong py-2.5 text-sm font-medium !text-white hover:!bg-brand-stronger"
          >
            Confirmar agendamento
          </Button>
          <Button type="button" variant="ghost" onClick={() => setEtapa(4)}>
            <ArrowLeft size={14} /> Voltar
          </Button>
        </form>
      )}

      {etapa === 6 && slot && (
        <div className="mt-8 flex flex-col gap-5">
          <p className="text-center text-sm font-semibold text-brand-strong">
            Agendamento confirmado!
          </p>

          <div className="overflow-hidden rounded-2xl border border-border-subtle bg-muted-bg shadow-sm">
            <div className="flex items-center gap-3 bg-brand-light/30 px-5 py-4 dark:bg-brand-stronger/20">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-foreground text-brand">
                <Clock size={20} />
              </span>
              <p className="text-base font-semibold text-foreground">
                {formatarData(date)}, {formatarHora(slot.startAt)} às {formatarHora(slot.endAt)}
              </p>
            </div>

            <div className="flex flex-col gap-3 p-5 text-sm text-foreground">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Barbearia</span>
                <strong>{selectedBarbershop?.name}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Barbeiro</span>
                <strong>{selectedBarber?.name}</strong>
              </div>

              <ul className="flex flex-col gap-1 border-t border-border-subtle pt-3">
                {selectedServices.map((s) => (
                  <li key={s.id} className="flex justify-between">
                    <span>{s.name}</span>
                    <span>{formatCurrency(Number(s.price))}</span>
                  </li>
                ))}
              </ul>

              <div className="flex items-baseline justify-between border-t border-border-subtle pt-3">
                <strong>Total</strong>
                <strong className="text-lg">{formatCurrency(total)}</strong>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-border-subtle bg-brand-light/20 px-5 py-4 dark:bg-brand-stronger/10">
              <span className="text-sm text-muted-foreground">Código de localização</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-lg font-bold text-foreground">{lookupCode}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(lookupCode);
                    toast("Código copiado.", "success");
                  }}
                  aria-label="Copiar código"
                  title="Copiar código"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                >
                  <Copy size={16} />
                </button>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-muted-foreground">
            Guarde esse código para consultar seu agendamento depois.
          </p>

          <Link
            href="/consulta"
            className="rounded-md border border-brand-strong px-3 py-2 text-center text-sm font-medium text-brand-strong hover:bg-brand-strong/10"
          >
            Ir para consulta de agendamento
          </Link>
        </div>
      )}

      {(etapa === 1 || etapa === 6) && (
        <Link
          href="/"
          className="mt-6 flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} /> Voltar ao início
        </Link>
      )}
    </div>
  );
}
