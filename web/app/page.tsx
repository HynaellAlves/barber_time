import { Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import {
  SlidersHorizontal,
  Calendar,
  Wallet,
  LayoutDashboard,
  Store,
  Smartphone,
} from "lucide-react";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["400", "600", "800"],
});

export default function Home() {
  return (
    <div className={`${bricolage.className} flex flex-1 flex-col`}>
      <header className="bg-brand text-zinc-900">
        <div className="mx-auto max-w-5xl px-6">
          <nav className="flex items-center justify-between py-5">
            <a href="#" className="text-xl font-extrabold tracking-tight">
              Barber Time
            </a>
            <div className="flex items-center gap-5">
              <Link
                href="/agendar"
                className="hidden border-b-2 border-transparent font-semibold hover:border-zinc-900 sm:inline-block"
              >
                Agendar
              </Link>
              <Link
                href="/consulta"
                className="hidden border-b-2 border-transparent font-semibold hover:border-zinc-900 sm:inline-block"
              >
                Consultar agendamento
              </Link>
              <Link
                href="/login"
                className="rounded-full bg-zinc-900 px-4 py-1.5 font-semibold text-brand hover:bg-black"
              >
                Entrar
              </Link>
            </div>
          </nav>

          <div className="grid grid-cols-1 items-center gap-10 py-9 md:grid-cols-[1.1fr_0.9fr] md:gap-10 md:py-16">
            <div>
              <h1 className="text-[clamp(2.5rem,7vw,4.75rem)] leading-[0.98] font-extrabold tracking-tight">
                Sua barbearia online, com agenda cheia.
              </h1>
              <p className="mt-5 max-w-md text-justify text-lg">
                O Barber Time organiza a agenda da sua barbearia. O cliente
                escolhe o horário, paga por Pix e você acompanha tudo em um
                painel.
              </p>
              <div className="mt-7">
                <a
                  href="#como-funciona"
                  className="inline-block rounded-full bg-zinc-900 px-6 py-3.5 font-bold text-brand hover:bg-black"
                >
                  Ver como funciona
                </a>
              </div>
            </div>

            <div
              aria-label="Exemplo de tela de agendamento"
              className="ml-auto w-full max-w-[340px] rounded-3xl border-[3px] border-zinc-900 bg-amber-50 p-5 shadow-[10px_10px_0_#17140A]"
            >
              <h3 className="text-xl font-bold">Sua barbearia</h3>
              <small className="text-zinc-600">
                Escolha o horário do corte
              </small>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-lg border-2 border-zinc-900 py-2 text-center text-sm font-semibold text-zinc-400 line-through opacity-35">
                  09:00
                </div>
                <div className="rounded-lg border-2 border-zinc-900 py-2 text-center text-sm font-semibold">
                  10:00
                </div>
                <div className="rounded-lg border-2 border-zinc-900 bg-brand py-2 text-center text-sm font-semibold">
                  11:00
                </div>
                <div className="rounded-lg border-2 border-zinc-900 py-2 text-center text-sm font-semibold">
                  14:00
                </div>
                <div className="rounded-lg border-2 border-zinc-900 py-2 text-center text-sm font-semibold text-zinc-400 line-through opacity-35">
                  15:00
                </div>
                <div className="rounded-lg border-2 border-zinc-900 py-2 text-center text-sm font-semibold">
                  16:00
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl bg-zinc-900 px-3.5 py-3 font-semibold text-brand">
                <span>Pagar com Pix</span>
                <span>QR code</span>
              </div>

              <div className="mt-5 flex flex-col gap-3">
                <Link
                  href="/agendar"
                  className="w-full rounded-full bg-zinc-900 px-5 py-2.5 text-center text-sm font-bold text-brand hover:bg-black"
                >
                  Fazer agendamento
                </Link>
                <Link
                  href="/consulta"
                  className="w-full rounded-full border-2 border-zinc-900 px-5 py-2.5 text-center text-sm font-bold text-zinc-900 hover:bg-zinc-900/10"
                >
                  Consultar agendamento
                </Link>
              </div>
            </div>
          </div>
        </div>
        <div
          aria-hidden="true"
          className="h-[18px] [background:repeating-linear-gradient(135deg,#17140A_0_14px,#FFD21F_14px_28px)]"
        />
      </header>

      <main className="bg-background text-foreground">
        <section id="como-funciona" className="mx-auto max-w-5xl px-6 py-14 md:py-18">
          <h2 className="text-[clamp(1.875rem,4.5vw,2.875rem)] leading-tight font-extrabold tracking-tight">
            Do cliente ao caixa em três passos
          </h2>
          <p className="mt-3 mb-10 max-w-xl text-muted-foreground">
            Cada barbearia configura seus próprios serviços, barbeiros e
            horários.
          </p>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="border-t-[6px] border-brand-strong pt-4">
              <span className="mb-2.5 inline-grid h-8.5 w-8.5 place-items-center rounded-full bg-brand font-extrabold text-zinc-900">
                1
              </span>
              <h3 className="text-xl font-semibold">O cliente escolhe</h3>
              <p className="text-muted-foreground">
                Serviço, barbeiro e o melhor horário, direto do celular, sem
                precisar ligar.
              </p>
            </div>
            <div className="border-t-[6px] border-brand-strong pt-4">
              <span className="mb-2.5 inline-grid h-8.5 w-8.5 place-items-center rounded-full bg-brand font-extrabold text-zinc-900">
                2
              </span>
              <h3 className="text-xl font-semibold">O cliente paga</h3>
              <p className="text-muted-foreground">
                Pix na hora ou na barbearia, do jeito que for mais fácil pra
                ele.
              </p>
            </div>
            <div className="border-t-[6px] border-brand-strong pt-4">
              <span className="mb-2.5 inline-grid h-8.5 w-8.5 place-items-center rounded-full bg-brand font-extrabold text-zinc-900">
                3
              </span>
              <h3 className="text-xl font-semibold">Você acompanha</h3>
              <p className="text-muted-foreground">
                Toda a agenda, em um painel só, de onde você estiver.
              </p>
            </div>
          </div>
        </section>

        <section className="border-y border-border-subtle bg-muted-bg">
          <div className="mx-auto max-w-5xl px-6 py-14 md:py-18">
            <h2 className="text-[clamp(1.875rem,4.5vw,2.875rem)] leading-tight font-extrabold tracking-tight">
              Tudo que sua barbearia precisa para vender mais
            </h2>
            <p className="mt-3 mb-10 max-w-xl text-muted-foreground">
              Você cuida dos cortes. A plataforma cuida do resto.
            </p>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-2xl border border-brand bg-brand text-surface p-6">
                <span className="mb-4 inline-grid h-11 w-11 place-items-center rounded-full bg-surface text-brand">
                  <SlidersHorizontal size={20} />
                </span>
                <h3 className="text-xl font-semibold">
                  Configuração simples
                </h3>
                <p className="mt-2 text-justify text-surface/80">
                  Cadastre serviços, barbeiros e horários de trabalho em
                  minutos, sem precisar contratar programador.
                </p>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-muted-bg p-6">
                <span className="mb-4 inline-grid h-11 w-11 place-items-center rounded-full bg-brand text-zinc-900">
                  <Calendar size={20} />
                </span>
                <h3 className="text-xl font-semibold">Agendamento online</h3>
                <p className="mt-2 text-justify text-muted-foreground">
                  Os clientes marcam o horário que quiserem, a qualquer
                  momento, pelo celular.
                </p>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-muted-bg p-6">
                <span className="mb-4 inline-grid h-11 w-11 place-items-center rounded-full bg-brand text-zinc-900">
                  <Wallet size={20} />
                </span>
                <h3 className="text-xl font-semibold">Pagamento por Pix</h3>
                <p className="mt-2 text-justify text-muted-foreground">
                  Pagamento rápido e sem complicação, direto pelo celular.
                </p>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-muted-bg p-6">
                <span className="mb-4 inline-grid h-11 w-11 place-items-center rounded-full bg-brand text-zinc-900">
                  <LayoutDashboard size={20} />
                </span>
                <h3 className="text-xl font-semibold">
                  Painel de administração
                </h3>
                <p className="mt-2 text-justify text-muted-foreground">
                  Veja agenda, clientes e serviços em um só lugar.
                </p>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-muted-bg p-6">
                <span className="mb-4 inline-grid h-11 w-11 place-items-center rounded-full bg-brand text-zinc-900">
                  <Store size={20} />
                </span>
                <h3 className="text-xl font-semibold">
                  Várias barbearias, uma plataforma
                </h3>
                <p className="mt-2 text-justify text-muted-foreground">
                  Cada barbearia da cidade tem sua própria agenda e seus
                  dados separados.
                </p>
              </div>
              <div className="rounded-2xl border border-border-subtle bg-muted-bg p-6">
                <span className="mb-4 inline-grid h-11 w-11 place-items-center rounded-full bg-brand text-zinc-900">
                  <Smartphone size={20} />
                </span>
                <h3 className="text-xl font-semibold">Funciona no celular</h3>
                <p className="mt-2 text-justify text-muted-foreground">
                  Páginas rápidas e fáceis de usar em qualquer tela.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="contato" className="bg-brand text-center text-zinc-900">
          <div className="mx-auto max-w-5xl px-6 py-14 md:py-18">
            <h2 className="mx-auto max-w-lg text-[clamp(1.875rem,4.5vw,2.875rem)] leading-tight font-extrabold tracking-tight">
              Coloque sua barbearia no Barber Time
            </h2>
            <p className="mx-auto mb-6 max-w-md">
              Fale com a gente e comece a receber agendamentos ainda hoje.
            </p>
            <Link
              href="/login"
              className="inline-block rounded-full bg-zinc-900 px-6 py-3.5 font-bold text-brand hover:bg-black"
            >
              Acessar o Barber Time
            </Link>
          </div>
        </section>
      </main>

      <div
        aria-hidden="true"
        className="h-[18px] [background:repeating-linear-gradient(135deg,#17140A_0_14px,#FFD21F_14px_28px)]"
      />
      <footer className="bg-background py-7 text-sm text-muted-foreground">
        <div className="mx-auto max-w-5xl px-6">
          <span>Barber Time</span>
        </div>
      </footer>
    </div>
  );
}
