"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Scissors, Tag, User, Clock, CircleCheck, DollarSign, X, Check } from "lucide-react";
import Modal from "@/app/components/Modal";
import Badge from "@/app/components/Badge";
import Button from "@/app/components/Button";
import { InputTexto, InputNumero, InputMoeda } from "@/app/components/Input";
import { useToast } from "@/app/components/ToastProvider";
import { apiFetch } from "@/app/lib/apiFetch";
import { parseCurrency } from "@/app/lib/formatters/number";
import { ServiceActionButtons } from "./ServiceActions";

type Barber = {
  id: string;
  name: string;
};

type Service = {
  id: string;
  barberId: string;
  name: string;
  durationMinutes: number;
  price: string;
  deactivatedAt: string | null;
};

export default function ServiceDetailModal({
  service,
  barbers,
  onClose,
}: {
  service: Service;
  barbers: Barber[];
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(service.name);
  const [durationMinutes, setDurationMinutes] = useState(String(service.durationMinutes));
  const [price, setPrice] = useState(service.price);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function barberName() {
    return barbers.find((b) => b.id === service.barberId)?.name ?? "—";
  }

  function cancelarEdicao() {
    setName(service.name);
    setDurationMinutes(String(service.durationMinutes));
    setPrice(service.price);
    setError("");
    setEditing(false);
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);

    const res = await apiFetch(`/api/services/${service.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        durationMinutes: Number(durationMinutes),
        price: parseCurrency(price),
      }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => null);
      const message = body?.message ?? "Erro ao editar serviço.";
      setError(message);
      toast(message, "error");
      setSaving(false);
      return;
    }

    setSaving(false);
    toast("Serviço atualizado com sucesso.", "success");
    router.refresh();
    onClose();
  }

  return (
    <Modal
      variante={editing ? "editContent" : "detalhe"}
      tamanho={editing ? "compacta" : "larga"}
      onClose={onClose}
    >
      <Modal.Cabecalho title="Serviço" icon={Scissors} />

      <form onSubmit={salvar} className="contents">
        <Modal.Corpo>
          <Modal.Colunas>
            <div className={editing ? "col-span-2" : undefined}>
              <InputTexto label="Nome" value={name} onChange={setName} icon={Tag} required />
            </div>

            {editing ? (
              <>
                <InputNumero
                  label="Duração (minutos)"
                  value={durationMinutes}
                  onChange={setDurationMinutes}
                  icon={Clock}
                  required
                />
                <InputMoeda
                  label="Preço"
                  value={price}
                  onChange={setPrice}
                  icon={DollarSign}
                  required
                />
              </>
            ) : (
              <>
                <Modal.Secao label="Duração" icon={Clock}>
                  <Badge variant="neutral">{service.durationMinutes} min</Badge>
                </Modal.Secao>

                <Modal.Secao label="Barbeiro" icon={User}>
                  {barberName()}
                </Modal.Secao>

                <Modal.Secao label="Status" icon={CircleCheck}>
                  <Badge variant={service.deactivatedAt ? "danger" : "success"}>
                    {service.deactivatedAt ? "Desativado" : "Ativo"}
                  </Badge>
                </Modal.Secao>

                <div className="col-span-2">
                  <InputMoeda
                    label="Preço"
                    value={price}
                    onChange={setPrice}
                    icon={DollarSign}
                    required
                  />
                </div>
              </>
            )}
          </Modal.Colunas>

          {editing && error && <p className="text-sm text-red-500">{error}</p>}
        </Modal.Corpo>

        <Modal.Rodape>
          {editing ? (
            <>
              <Button
                type="button"
                variant="ghost"
                icon={X}
                onClick={cancelarEdicao}
                disabled={saving}
                className="font-semibold"
              >
                Cancelar
              </Button>
              <Button type="submit" icon={Check} loading={saving}>
                Salvar
              </Button>
            </>
          ) : (
            <ServiceActionButtons
              service={service}
              onEdit={() => setEditing(true)}
              onClose={onClose}
            />
          )}
        </Modal.Rodape>
      </form>
    </Modal>
  );
}
