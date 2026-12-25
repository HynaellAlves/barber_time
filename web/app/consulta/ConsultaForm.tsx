"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Scissors, Search, ArrowLeft, Clock } from "lucide-react";
import Button from "@/app/components/Button";
import { InputTexto } from "@/app/components/Input";
import { formatCurrency } from "@/app/lib/formatters/number";

type Resultado = {
  startAt: string;
  endAt: string;
  barbershop: { name: string };
  barber: { name: string };
  appointmentServices: { name: string; price: string }[];
};

function formatarIntervalo(startAt: string, endAt: string): string {
  const inicio = new Date(startAt);
  const fim = new Date(endAt);

  const data = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(inicio);

  const formatarHora = (d: Date) =>
    new Intl.DateTimeFormat("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(d);

  return `${data}, ${formatarHora(inicio)} às ${formatarHora(fim)}`;
}

export default function ConsultaForm() {
  // O Next.js (cacheComponents) mantém o componente vivo ao navegar pra
  // outra rota e voltar (React Activity), em vez de desmontar. O
  // bfcacheId muda a cada navegação por push/replace (ex.: clique num
  // <Link>), mas se mantém em voltar/avançar do navegador — usá-lo como
  // key remonta o formulário do zero só no primeiro caso, sem perder o
  // "voltar" do navegador.
  const { bfcacheId } = useRouter();

  return (
    <Fragment key={bfcacheId}>
      <ConsultaFormInner />
    </Fragment>
  );
}

function ConsultaFormInner() {
  const [codigo, setCodigo] = useState("");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro("");
    setLoading(true);
    setResultado(null);

    try {
      const res = await fetch(`/api/appointments/lookup/${encodeURIComponent(codigo.trim())}`);
      const body = await res.json().catch(() => null);

      if (!res.ok || !body) {
        setErro("Código não encontrado. Confira e tente novamente.");
        setLoading(false);
        return;
      }

      setResultado(body);
      setLoading(false);
    } catch {
      setErro("Erro ao consultar. Tente novamente.");
      setLoading(false);
    }
  }

  const total =
    resultado?.appointmentServices.reduce((soma, s) => soma + Number(s.price), 0) ?? 0;

  return (
    <div className="relative w-full max-w-md rounded-2xl border border-border-subtle bg-background/90 p-10 shadow-2xl backdrop-blur-xl">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand-strong/70 text-brand-strong">
          <Scissors size={22} />
        </div>
        <h1 className="text-xl font-bold leading-tight text-foreground">
          BARBER <span className="text-brand-strong">TIME</span>
        </h1>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">
        Consulte seu agendamento pelo código de localização.
      </p>

      {!resultado && (
        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4" autoComplete="off">
          <InputTexto
            label="Código de localização"
            value={codigo}
            onChange={setCodigo}
            placeholder="Ex.: AB12CD"
            required
          />

          {erro && <p className="text-sm text-red-500">{erro}</p>}

          <Button
            type="submit"
            icon={Search}
            loading={loading}
            className="mt-2 w-full rounded-md !bg-brand-strong py-2.5 text-sm font-medium !text-white hover:!bg-brand-stronger"
          >
            Consultar
          </Button>
        </form>
      )}

      {resultado && (
        <div className="mt-8 flex flex-col gap-5">
          <div className="overflow-hidden rounded-2xl border border-border-subtle bg-muted-bg shadow-sm">
            <div className="flex items-center gap-3 bg-brand-light/30 px-5 py-4 dark:bg-brand-stronger/20">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-foreground text-brand">
                <Clock size={20} />
              </span>
              <p className="text-base font-semibold text-foreground">
                {formatarIntervalo(resultado.startAt, resultado.endAt)}
              </p>
            </div>

            <div className="flex flex-col gap-3 p-5 text-sm text-foreground">
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Barbearia</span>
                <strong>{resultado.barbershop.name}</strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Barbeiro</span>
                <strong>{resultado.barber.name}</strong>
              </div>

              <ul className="flex flex-col gap-1 border-t border-border-subtle pt-3">
                {resultado.appointmentServices.map((s, i) => (
                  <li key={i} className="flex justify-between">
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
          </div>

          <Button
            onClick={() => setResultado(null)}
            className="w-full rounded-full py-3 text-sm font-semibold shadow-md"
          >
            Nova consulta
          </Button>
        </div>
      )}

      <Link
        href="/"
        className="mt-6 flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={14} /> Voltar ao início
      </Link>
    </div>
  );
}
