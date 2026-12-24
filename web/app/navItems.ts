import { LayoutDashboard, Store, Users, ShieldCheck, KeyRound, ScrollText, Calendar, Scissors, Clock } from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  description: string;
  icon: typeof LayoutDashboard;
  permission: string | string[] | null;
};

export const NAV_ITEMS: NavItem[] = [
  {
    href: "/admin",
    label: "Visão geral",
    description: "Painel inicial do sistema.",
    icon: LayoutDashboard,
    permission: null,
  },
  {
    href: "/admin/barbershops",
    label: "Barbearias",
    description: "Cadastre e gerencie as barbershops do sistema.",
    icon: Store,
    permission: "barbershops.read",
  },
  {
    href: "/admin/users",
    label: "Usuários",
    description: "Gerencie contas, cargos e vínculos de usuários.",
    icon: Users,
    permission: "users.read",
  },
  {
    href: "/admin/profiles",
    label: "Perfis",
    description: "Crie profiles de acesso personalizados.",
    icon: ShieldCheck,
    permission: "profiles.read",
  },
  {
    href: "/admin/permissions",
    label: "Permissões",
    description: "Consulte o catálogo de permissões do sistema.",
    icon: KeyRound,
    permission: "profiles.read",
  },
  {
    href: "/admin/audit",
    label: "Auditoria",
    description: "Histórico de ações realizadas no sistema.",
    icon: ScrollText,
    permission: "audit.read",
  },
  {
    href: "/barber",
    label: "Agenda",
    description: "Acompanhe os horários do dia e da semana.",
    icon: Calendar,
    permission: "schedule.read",
  },
  {
    href: "/services",
    label: "Serviços",
    description: "Cadastre e gerencie os serviços oferecidos.",
    icon: Scissors,
    permission: ["services.readall", "services.readown"],
  },
  {
    href: "/work-schedule",
    label: "Horário de trabalho",
    description: "Cadastre o expediente semanal dos barbeiros.",
    icon: Clock,
    permission: ["schedules.readall", "schedules.readown"],
  },
];
