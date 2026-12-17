"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useSomenteLeitura } from "./modalSomenteLeituraContext";
import { formatarCpf, formatarTelefone, formatarMoeda } from "@/app/lib/formatadores/numero";

type InputBaseProps = {
  label: string;
  value: string;
  onChange: (valor: string) => void;
  required?: boolean;
  placeholder?: string;
};

const CLASSE_CAMPO =
  "rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-brand";

function Rotulo({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">
      {children}
    </label>
  );
}

function ValorEstatico({ label, valor }: { label: string; valor: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="text-sm text-foreground">{valor || "—"}</div>
    </div>
  );
}

export function InputTexto({ label, value, onChange, required, placeholder }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) return <ValorEstatico label={label} valor={value} />;

  return (
    <div className="flex flex-col gap-1.5">
      <Rotulo htmlFor={id}>{label}</Rotulo>
      <input
        id={id}
        className={CLASSE_CAMPO}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </div>
  );
}

export function InputEmail({ label, value, onChange, required, placeholder }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) return <ValorEstatico label={label} valor={value} />;

  return (
    <div className="flex flex-col gap-1.5">
      <Rotulo htmlFor={id}>{label}</Rotulo>
      <input
        id={id}
        type="email"
        className={CLASSE_CAMPO}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </div>
  );
}

export function InputSenha({ label, value, onChange, required, placeholder }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const [mostrar, setMostrar] = useState(false);
  const id = useId();

  // Senha nunca aparece em modo leitura, nem mascarada nem em texto puro.
  if (somenteLeitura) return null;

  return (
    <div className="flex flex-col gap-1.5">
      <Rotulo htmlFor={id}>{label}</Rotulo>
      <div className="relative">
        <input
          id={id}
          type={mostrar ? "text" : "password"}
          className={`w-full pr-10 ${CLASSE_CAMPO}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          required={required}
        />
        <button
          type="button"
          onClick={() => setMostrar((v) => !v)}
          className="absolute inset-y-0 right-0 flex cursor-pointer items-center px-3 text-muted-foreground hover:text-foreground"
          aria-label={mostrar ? "Ocultar senha" : "Mostrar senha"}
        >
          {mostrar ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

export function InputSelect({
  label,
  value,
  onChange,
  required,
  placeholder,
  opcoes,
}: InputBaseProps & { opcoes: { value: string; label: string }[] }) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) {
    const selecionada = opcoes.find((o) => o.value === value);
    return <ValorEstatico label={label} valor={selecionada?.label ?? value} />;
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Rotulo htmlFor={id}>{label}</Rotulo>
      <select
        id={id}
        className={CLASSE_CAMPO}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {opcoes.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function InputTelefone({ label, value, onChange, required, placeholder }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  const digitos = value.replace(/\D/g, "").slice(0, 11);
  // Só formata ao atingir 10 ou 11 dígitos (fixo ou celular); enquanto digita, exibe só os dígitos.
  const exibicao = digitos.length === 10 || digitos.length === 11 ? formatarTelefone(digitos) : digitos;
  if (somenteLeitura) return <ValorEstatico label={label} valor={exibicao} />;

  return (
    <div className="flex flex-col gap-1.5">
      <Rotulo htmlFor={id}>{label}</Rotulo>
      <input
        id={id}
        className={CLASSE_CAMPO}
        value={exibicao}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 11))}
        placeholder={placeholder}
        required={required}
        inputMode="numeric"
      />
    </div>
  );
}

export function InputNumero({ label, value, onChange, required, placeholder }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) return <ValorEstatico label={label} valor={value} />;

  return (
    <div className="flex flex-col gap-1.5">
      <Rotulo htmlFor={id}>{label}</Rotulo>
      <input
        id={id}
        className={CLASSE_CAMPO}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        placeholder={placeholder}
        required={required}
        inputMode="numeric"
      />
    </div>
  );
}

export function InputMoeda({ label, value, onChange, required, placeholder }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) return <ValorEstatico label={label} valor={formatarMoeda(Number(value || "0"))} />;

  return (
    <div className="flex flex-col gap-1.5">
      <Rotulo htmlFor={id}>{label}</Rotulo>
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">R$</span>
        <input
          id={id}
          className={CLASSE_CAMPO}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^\d,.]/g, ""))}
          placeholder={placeholder}
          required={required}
          inputMode="decimal"
        />
      </div>
    </div>
  );
}

export function InputCpf({ label, value, onChange, required, placeholder }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  const digitos = value.replace(/\D/g, "").slice(0, 11);
  // Só formata ao atingir os 11 dígitos; enquanto digita, exibe só os dígitos.
  const exibicao = digitos.length === 11 ? formatarCpf(digitos) : digitos;
  if (somenteLeitura) return <ValorEstatico label={label} valor={exibicao} />;

  return (
    <div className="flex flex-col gap-1.5">
      <Rotulo htmlFor={id}>{label}</Rotulo>
      <input
        id={id}
        className={CLASSE_CAMPO}
        value={exibicao}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 11))}
        placeholder={placeholder}
        required={required}
        inputMode="numeric"
      />
    </div>
  );
}
