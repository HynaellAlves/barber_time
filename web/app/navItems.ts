import { LayoutDashboard, Store, Users, ShieldCheck, KeyRound, ScrollText } from "lucide-react";

export const NAV_ITEMS = [
  {
    href: "/admin",
    label: "Visão geral",
    descricao: "Painel inicial do sistema.",
    icon: LayoutDashboard,
    permissao: null,
  },
  {
    href: "/admin/barbearias",
    label: "Barbearias",
    descricao: "Cadastre e gerencie as barbearias do sistema.",
    icon: Store,
    permissao: "barbearias.ler",
  },
  {
    href: "/admin/usuarios",
    label: "Usuários",
    descricao: "Gerencie contas, cargos e vínculos de usuários.",
    icon: Users,
    permissao: "usuarios.ler",
  },
  {
    href: "/admin/perfis",
    label: "Perfis",
    descricao: "Crie perfis de acesso personalizados.",
    icon: ShieldCheck,
    permissao: "perfis.ler",
  },
  {
    href: "/admin/permissoes",
    label: "Permissões",
    descricao: "Consulte o catálogo de permissões do sistema.",
    icon: KeyRound,
    permissao: "perfis.ler",
  },
  {
    href: "/admin/auditoria",
    label: "Auditoria",
    descricao: "Histórico de ações realizadas no sistema.",
    icon: ScrollText,
    permissao: "auditoria.ler",
  },
];
