"use client";

import { useId, useState } from "react";
import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { useSomenteLeitura } from "./readOnlyModalContext";
import { formatCpf, formatPhone, formatCurrency } from "@/app/lib/formatters/number";

type InputBaseProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  placeholder?: string;
  icon?: LucideIcon;
};

const CLASSE_CAMPO =
  "w-full min-w-0 rounded-md border border-border-subtle bg-muted-bg px-3 py-2 text-sm text-foreground placeholder-muted-foreground outline-none focus:border-brand";

function Rotulo({
  htmlFor,
  icon: Icon,
  children,
}: {
  htmlFor: string;
  icon?: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex items-center gap-1 text-xs font-medium text-muted-foreground"
    >
      {Icon && <Icon size={12} />}
      {children}
    </label>
  );
}

function ValorEstatico({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="grid gap-0.5">
      <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        {Icon && <Icon size={12} />}
        {label}
      </span>
      <div className="text-sm text-foreground">{value || "—"}</div>
    </div>
  );
}

export function InputTexto({ label, value, onChange, required, placeholder, icon }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) return <ValorEstatico label={label} value={value} icon={icon} />;

  return (
    <div className="grid gap-1.5">
      <Rotulo htmlFor={id} icon={icon}>{label}</Rotulo>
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

export function InputEmail({ label, value, onChange, required, placeholder, icon }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) return <ValorEstatico label={label} value={value} icon={icon} />;

  return (
    <div className="grid gap-1.5">
      <Rotulo htmlFor={id} icon={icon}>{label}</Rotulo>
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

export function InputSenha({ label, value, onChange, required, placeholder, icon }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const [mostrar, setMostrar] = useState(false);
  const id = useId();

  // Senha nunca aparece em modo leitura, nem mascarada nem em texto puro.
  if (somenteLeitura) return null;

  return (
    <div className="grid gap-1.5">
      <Rotulo htmlFor={id} icon={icon}>{label}</Rotulo>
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
  icon,
}: InputBaseProps & { opcoes: { value: string; label: string }[] }) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) {
    const selecionada = opcoes.find((o) => o.value === value);
    return <ValorEstatico label={label} value={selecionada?.label ?? value} icon={icon} />;
  }

  return (
    <div className="grid gap-1.5">
      <Rotulo htmlFor={id} icon={icon}>{label}</Rotulo>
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

export function InputTelefone({ label, value, onChange, required, placeholder, icon }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  const digitos = value.replace(/\D/g, "").slice(0, 11);
  // Só formata ao atingir 10 ou 11 dígitos (fixo ou celular); enquanto digita, exibe só os dígitos.
  const exibicao = digitos.length === 10 || digitos.length === 11 ? formatPhone(digitos) : digitos;
  if (somenteLeitura) return <ValorEstatico label={label} value={exibicao} icon={icon} />;

  return (
    <div className="grid gap-1.5">
      <Rotulo htmlFor={id} icon={icon}>{label}</Rotulo>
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

export function InputNumero({
  label,
  value,
  onChange,
  required,
  placeholder,
  icon,
  disabled,
}: InputBaseProps & { disabled?: boolean }) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) return <ValorEstatico label={label} value={value} icon={icon} />;

  return (
    <div className="grid gap-1.5">
      <Rotulo htmlFor={id} icon={icon}>{label}</Rotulo>
      <input
        id={id}
        className={`${CLASSE_CAMPO} disabled:opacity-50`}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        inputMode="numeric"
      />
    </div>
  );
}

export function InputMoeda({ label, value, onChange, required, placeholder, icon }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura)
    return <ValorEstatico label={label} value={formatCurrency(Number(value || "0"))} icon={icon} />;

  return (
    <div className="grid gap-1.5">
      <Rotulo htmlFor={id} icon={icon}>{label}</Rotulo>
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
  );
}

export function InputData({ label, value, onChange, required, placeholder, icon }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) {
    const [ano, mes, dia] = value.split("-");
    const exibicao = ano && mes && dia ? `${dia}/${mes}/${ano}` : value;
    return <ValorEstatico label={label} value={exibicao} icon={icon} />;
  }

  return (
    <div className="grid gap-1.5">
      <Rotulo htmlFor={id} icon={icon}>{label}</Rotulo>
      <input
        id={id}
        type="date"
        className={CLASSE_CAMPO}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
      />
    </div>
  );
}

export function InputHora({
  label,
  value,
  onChange,
  required,
  placeholder,
  icon,
  disabled,
}: InputBaseProps & { disabled?: boolean }) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  if (somenteLeitura) return <ValorEstatico label={label} value={value} icon={icon} />;

  return (
    <div className="grid gap-1.5">
      <Rotulo htmlFor={id} icon={icon}>{label}</Rotulo>
      <input
        id={id}
        type="time"
        className={`${CLASSE_CAMPO} disabled:opacity-50`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
      />
    </div>
  );
}

export function InputCpf({ label, value, onChange, required, placeholder }: InputBaseProps) {
  const somenteLeitura = useSomenteLeitura();
  const id = useId();
  const digitos = value.replace(/\D/g, "").slice(0, 11);
  // Só formata ao atingir os 11 dígitos; enquanto digita, exibe só os dígitos.
  const exibicao = digitos.length === 11 ? formatCpf(digitos) : digitos;
  if (somenteLeitura) return <ValorEstatico label={label} value={exibicao} />;

  return (
    <div className="grid gap-1.5">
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
