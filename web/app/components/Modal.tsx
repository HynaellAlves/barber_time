"use client";

import { createContext, useContext } from "react";
import { X, Plus, Pencil, AlertCircle, Info, type LucideIcon } from "lucide-react";
import { SomenteLeituraContext } from "./readOnlyModalContext";

export type ModalVariante = "criacao" | "editContent" | "visualizacao" | "detalhe";

type ModalContextValue = {
  variante: ModalVariante;
  onClose: () => void;
};

const ModalContext = createContext<ModalContextValue | null>(null);

const ICONE_POR_VARIANTE: Record<ModalVariante, LucideIcon | undefined> = {
  criacao: Plus,
  editContent: Pencil,
  visualizacao: undefined,
  detalhe: undefined,
};

function useModalContext() {
  const ctx = useContext(ModalContext);
  if (!ctx) {
    throw new Error("Modal.Cabecalho só pode ser usado dentro de um Modal.");
  }
  return ctx;
}

export type ModalTamanho = "compacta" | "larga" | "xlarga";

const LARGURA_POR_TAMANHO: Record<ModalTamanho, string> = {
  compacta: "max-w-sm",
  larga: "max-w-lg",
  xlarga: "max-w-2xl",
};

function Modal({
  variante,
  tamanho = "compacta",
  onClose,
  children,
}: {
  variante: ModalVariante;
  tamanho?: ModalTamanho;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-border-subtle bg-background p-6 shadow-xl ${LARGURA_POR_TAMANHO[tamanho]}`}
      >
        <ModalContext.Provider value={{ variante, onClose }}>
          <SomenteLeituraContext.Provider
            value={variante === "visualizacao" || variante === "detalhe"}
          >
            <div className="flex flex-col gap-4">{children}</div>
          </SomenteLeituraContext.Provider>
        </ModalContext.Provider>
      </div>
    </div>
  );
}

function Cabecalho({ title, icon }: { title: string; icon?: LucideIcon }) {
  const { variante, onClose } = useModalContext();
  const Icon = icon ?? ICONE_POR_VARIANTE[variante];

  return (
    <div className="flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
        {Icon && <Icon size={20} className="text-brand" />}
        {title}
      </h2>
      <button
        onClick={onClose}
        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-muted-bg hover:text-red-500"
        aria-label="Fechar"
      >
        <X size={18} />
      </button>
    </div>
  );
}

function Corpo({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-4">{children}</div>;
}

function Secao({
  label,
  icon: Icon,
  children,
}: {
  label: string;
  icon?: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-0.5">
      <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        {Icon && <Icon size={12} />}
        {label}
      </span>
      <div className="flex text-sm text-foreground">{children}</div>
    </div>
  );
}

function Colunas({
  empilhar,
  children,
}: {
  empilhar?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`grid items-start gap-x-6 gap-y-5 [&>*]:min-w-0 ${
        empilhar ? "[&>*]:!col-span-1" : ""
      }`}
      style={{ gridTemplateColumns: empilhar ? "1fr" : "repeat(2, minmax(0, 1fr))" }}
    >
      {children}
    </div>
  );
}

function Rodape({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap justify-end gap-2 border-t border-border-subtle pt-4">
      {children}
    </div>
  );
}

type TipoAviso = "error" | "info";

const AVISO_ESTILO: Record<TipoAviso, { container: string; icon: LucideIcon }> = {
  error: { container: "bg-red-500/15 text-red-500", icon: AlertCircle },
  info: { container: "bg-amber-500/15 text-amber-600", icon: Info },
};

function Avisos({ tipo, children }: { tipo: TipoAviso; children: React.ReactNode }) {
  const { container, icon: Icon } = AVISO_ESTILO[tipo];
  return (
    <div className={`flex items-start gap-2 rounded-md px-3 py-2 text-sm ${container}`}>
      <Icon size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

Modal.Cabecalho = Cabecalho;
Modal.Corpo = Corpo;
Modal.Secao = Secao;
Modal.Colunas = Colunas;
Modal.Rodape = Rodape;
Modal.Avisos = Avisos;

export default Modal;
