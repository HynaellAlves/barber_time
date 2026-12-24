# Plano: Tela pública de consulta de agendamento por código

## Arquivos afetados

1. `api/src/appointment/appointment.service.ts` / `appointment.service.spec.ts`
2. `web/app/api/appointments/lookup/[code]/route.ts` (novo)
3. `web/app/consulta/page.tsx` (novo)
4. `web/app/consulta/ConsultaForm.tsx` (novo)
5. `web/app/consulta/ConsultaForm.test.tsx` (novo)

## 1. Backend — estender `findByLookupCode`

```ts
async findByLookupCode(code: string) {
  return withLookupCode(this.prisma, code, (tx) =>
    tx.appointment.findFirst({
      where: { lookupCode: code },
      select: {
        id: true,
        startAt: true,
        endAt: true,
        barbershop: { select: { name: true } },
        barber: { select: { name: true } },
        services: {
          select: {
            price: true,
            service: { select: { name: true } },
          },
        },
      },
    }),
  );
}
```

- `services` vem da relação `AppointmentService[]` já criada
  (`Appointment.services`), lida via `withLookupCode` — mesma policy de
  SELECT já existente (`appointment_service_select_by_code`), nenhuma
  policy nova necessária aqui.
- Resposta passa a ter, além do que já existia, `services: [{ price,
  service: { name } }]`. O **total** (soma dos preços) é calculado no
  `web/`, não no backend — mantém o backend só devolvendo dado bruto, sem
  lógica de apresentação.
- Teste atualizado em `appointment.service.spec.ts`: mockar
  `appointmentFindFirst` retornando `services` e confirmar que o `select`
  passado inclui esse campo.

## 2. `web/app/api/appointments/lookup/[code]/route.ts` (novo)

Rota pública (sem leitura de cookie/token, já que o endpoint da API não
exige autenticação):

```ts
const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;

  const res = await fetch(`${API_URL}/appointments/lookup/${code}`, {
    cache: "no-store",
  });

  const body = await res.json();
  return Response.json(body, { status: res.status });
}
```

- Sem `Authorization` header — rota pública tanto no `web/` quanto na API.
- `res.status` é repassado como está (a API já devolve `404` quando
  `findFirst` não encontra nada — a confirmar o código exato de status
  retornado hoje pela ausência de resultado, já que `findFirst` retornando
  `null` ainda responde `200` com corpo `null` pelo controller atual; se
  for esse o caso, o `web/` trata `body === null` como "não encontrado" em
  vez de depender do status HTTP).

## 3. `web/app/consulta/page.tsx` (server component simples)

Sem checagem de sessão (rota pública, sem cookie relevante) — só monta o
fundo decorativo (mesmo padrão de `/login`) e renderiza `<ConsultaForm />`:

```tsx
import { Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import { Scissors, Calendar, ... } from "lucide-react"; // mesmos ícones de /login
import ConsultaForm from "./ConsultaForm";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], weight: ["400","600","800"] });
const BACKGROUND_ICONS = [ ... ]; // mesma lista de /login, copiada (ver nota abaixo)

export default function ConsultaPage() {
  return (
    <div className={`${bricolage.className} relative flex flex-1 items-center justify-center overflow-hidden px-6 [background:linear-gradient(135deg,var(--background)_50%,var(--color-surface)_50%)]`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {BACKGROUND_ICONS.map(...)}
      </div>
      <ConsultaForm />
    </div>
  );
}
```

**Nota sobre duplicação:** `BACKGROUND_ICONS` e a estrutura do fundo são
copiadas de `web/app/login/page.tsx`, não extraídas para um componente
compartilhado nesta spec — manter o escopo restrito à tela pedida; extrair
um `PublicPageBackground` reutilizável fica registrado como débito técnico
(ver abaixo), já que são só 2 ocorrências por ora.

## 4. `web/app/consulta/ConsultaForm.tsx` (client component)

Estado local, sem `useRouter`:

```tsx
"use client";
import { useState } from "react";
import Link from "next/link";
import { Scissors, Search, ArrowLeft } from "lucide-react";
import Button from "@/app/components/Button";
import { InputTexto } from "@/app/components/Input";

type Resultado = {
  startAt: string;
  endAt: string;
  barbershop: { name: string };
  barber: { name: string };
  services: { price: string; service: { name: string } }[];
};

export default function ConsultaForm() {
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
      const res = await fetch(`/api/appointments/lookup/${codigo.trim()}`);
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

  const total = resultado?.services.reduce((soma, s) => soma + Number(s.price), 0) ?? 0;

  return (
    <div className="relative w-full max-w-md rounded-2xl border border-border-subtle bg-background/90 p-10 shadow-2xl backdrop-blur-xl">
      {/* cabeçalho igual ao de LoginForm: ícone Scissors + "BARBER TIME" */}

      {!resultado && (
        <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
          <InputTexto label="Código de localização" value={codigo} onChange={setCodigo} required />
          {erro && <p className="text-sm text-red-500">{erro}</p>}
          <Button type="submit" icon={Search} loading={loading} className="mt-2 w-full rounded-md !bg-brand-strong py-2.5 text-sm font-medium !text-white hover:!bg-brand-stronger">
            Consultar
          </Button>
        </form>
      )}

      {resultado && (
        <div className="mt-8 flex flex-col gap-3 text-sm">
          <p><span className="text-muted-foreground">Barbearia:</span> {resultado.barbershop.name}</p>
          <p><span className="text-muted-foreground">Barbeiro:</span> {resultado.barber.name}</p>
          <p><span className="text-muted-foreground">Horário:</span> {formatarIntervalo(resultado.startAt, resultado.endAt)}</p>
          <ul className="flex flex-col gap-1">
            {resultado.services.map((s, i) => (
              <li key={i} className="flex justify-between">
                <span>{s.service.name}</span>
                <span>{formatarPreco(s.price)}</span>
              </li>
            ))}
          </ul>
          <p className="flex justify-between border-t border-border-subtle pt-2 font-semibold">
            <span>Total</span><span>{formatarPreco(total)}</span>
          </p>
          <Button variant="ghost" onClick={() => setResultado(null)} className="mt-2">
            Nova consulta
          </Button>
        </div>
      )}

      <Link href="/" className="mt-6 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
        <ArrowLeft size={14} /> Voltar para a página inicial
      </Link>
    </div>
  );
}
```

- `formatarPreco`: reaproveita `formatCurrency` já existente em
  `web/app/lib/formatters/number.ts` (mesma função usada por `InputMoeda`),
  nenhuma função nova necessária aqui.
- `formatarIntervalo`: função pequena nova, local ao arquivo (não há
  formatter de data/hora reutilizável hoje) — formato confirmado
  `30/12/2026, 10:00 às 10:30` (data via `Intl.DateTimeFormat('pt-BR', ...)`
  para o dia, mais `HH:mm` pra cada horário).
- `InputTexto` (não `InputEmail`/`InputSenha`) — já existe em
  `Input.tsx`, serve bem pra um campo de texto livre como o código.
- Ícone `Search` e `ArrowLeft` — confirmados disponíveis em `lucide-react`.
- Link "voltar" sempre visível (tanto no formulário quanto no resultado),
  conforme decidido na spec.

## 5. Testes (`ConsultaForm.test.tsx`)

- Submit com código válido → mostra barbearia, barbeiro, horário
  formatado, lista de serviços e total correto (soma dos preços
  mockados).
- Submit com código inexistente (API retorna `null`/404) → mostra
  mensagem de erro, não mostra resultado.
- Falha de rede → mensagem de erro genérica.
- "Nova consulta" volta pro formulário (reseta o resultado).
- Link "Voltar para a página inicial" aponta para `/`.

## Débito técnico a registrar (Etapa 5)

- `BACKGROUND_ICONS` e a estrutura de fundo decorativo estão duplicadas
  entre `/login` e `/consulta` — candidatas a extrair um componente
  compartilhado (`PublicPageBackground` ou similar) quando uma terceira
  página pública precisar do mesmo visual (ex.: a futura tela de
  marcação).

## Validação (Etapa 5)

- `npx tsc --noEmit`, `oxlint --type-aware`, `vitest run --pool=forks`,
  `nest build` em `api/`.
- `npx tsc --noEmit`, `npm run lint`, `vitest run --pool=forks`,
  `npm run build` em `web/`.
- Checagem manual: criar um agendamento de teste via `curl` (API),
  consultar o código gerado em `/consulta`, confirmar que os serviços e o
  total aparecem corretamente; testar código inexistente.
