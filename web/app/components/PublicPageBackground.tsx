import {
  Scissors,
  Calendar,
  Clock,
  Wallet,
  CalendarCheck,
  Smartphone,
  Store,
  Banknote,
  QrCode,
  Bell,
  Star,
  MapPin,
  Users,
  CreditCard,
  Receipt,
  CalendarDays,
  CalendarClock,
  Sparkles,
  ThumbsUp,
  Heart,
  Gift,
  PhoneCall,
  Mail,
  CheckCircle,
  Timer,
  Users2,
  type LucideIcon,
} from "lucide-react";

export type PublicPageBackgroundDensidade = "esparsa" | "normal" | "densa";

type IconePosicionado = { Icon: LucideIcon; top: string; left: string; size: number; rotate: number };

export const PUBLIC_PAGE_GRADIENT_CLASS =
  "[background:linear-gradient(135deg,var(--background)_50%,var(--color-surface)_50%)]";

const ICONS_NORMAL: readonly IconePosicionado[] = [
  { Icon: Scissors, top: "8%", left: "10%", size: 54, rotate: -18 },
  { Icon: Calendar, top: "15%", left: "78%", size: 70, rotate: 12 },
  { Icon: Clock, top: "68%", left: "6%", size: 48, rotate: 10 },
  { Icon: Wallet, top: "80%", left: "70%", size: 56, rotate: -8 },
  { Icon: CalendarCheck, top: "40%", left: "88%", size: 60, rotate: -15 },
  { Icon: Smartphone, top: "55%", left: "42%", size: 44, rotate: 20 },
  { Icon: Store, top: "5%", left: "45%", size: 50, rotate: -10 },
  { Icon: Scissors, top: "85%", left: "25%", size: 40, rotate: 25 },
  { Icon: Calendar, top: "30%", left: "22%", size: 38, rotate: -22 },
  { Icon: Clock, top: "10%", left: "62%", size: 36, rotate: 15 },
  { Icon: Banknote, top: "22%", left: "4%", size: 42, rotate: 8 },
  { Icon: QrCode, top: "88%", left: "48%", size: 46, rotate: -12 },
  { Icon: Bell, top: "45%", left: "8%", size: 32, rotate: 18 },
  { Icon: Star, top: "2%", left: "28%", size: 28, rotate: -5 },
  { Icon: MapPin, top: "62%", left: "92%", size: 40, rotate: 10 },
  { Icon: Users, top: "92%", left: "10%", size: 44, rotate: -15 },
  { Icon: CreditCard, top: "35%", left: "60%", size: 50, rotate: 22 },
  { Icon: Receipt, top: "75%", left: "38%", size: 34, rotate: -20 },
  { Icon: CalendarDays, top: "18%", left: "32%", size: 40, rotate: 14 },
  { Icon: CalendarClock, top: "58%", left: "80%", size: 48, rotate: -10 },
  { Icon: Scissors, top: "48%", left: "95%", size: 36, rotate: 30 },
  { Icon: Clock, top: "95%", left: "85%", size: 38, rotate: -18 },
  { Icon: Store, top: "72%", left: "55%", size: 42, rotate: 6 },
  { Icon: Wallet, top: "4%", left: "88%", size: 40, rotate: -25 },
  { Icon: Sparkles, top: "25%", left: "50%", size: 30, rotate: 12 },
  { Icon: ThumbsUp, top: "98%", left: "60%", size: 36, rotate: -8 },
  { Icon: Heart, top: "12%", left: "95%", size: 32, rotate: 20 },
  { Icon: Gift, top: "52%", left: "28%", size: 38, rotate: -14 },
  { Icon: PhoneCall, top: "38%", left: "12%", size: 34, rotate: 10 },
  { Icon: Mail, top: "65%", left: "18%", size: 36, rotate: -6 },
  { Icon: CheckCircle, top: "28%", left: "68%", size: 32, rotate: 16 },
  { Icon: Timer, top: "90%", left: "92%", size: 40, rotate: -20 },
  { Icon: Users2, top: "2%", left: "65%", size: 34, rotate: 8 },
  { Icon: Scissors, top: "60%", left: "65%", size: 44, rotate: -16 },
  { Icon: Calendar, top: "78%", left: "8%", size: 36, rotate: 22 },
  { Icon: Clock, top: "35%", left: "35%", size: 30, rotate: -10 },
];

// Subconjunto da lista normal, mantendo o mesmo espalhamento pela tela mas com menos ícones.
const ICONS_ESPARSA: readonly IconePosicionado[] = ICONS_NORMAL.filter((_, i) => i % 3 === 0);

// Lista normal mais um segundo conjunto de ícones menores, preenchendo os espaços entre os
// existentes para uma densidade visual maior.
const ICONS_DENSA: readonly IconePosicionado[] = [
  ...ICONS_NORMAL,
  { Icon: Scissors, top: "20%", left: "18%", size: 26, rotate: 14 },
  { Icon: Calendar, top: "50%", left: "15%", size: 24, rotate: -12 },
  { Icon: Clock, top: "82%", left: "42%", size: 28, rotate: 8 },
  { Icon: Wallet, top: "10%", left: "38%", size: 24, rotate: -20 },
  { Icon: CalendarCheck, top: "65%", left: "52%", size: 26, rotate: 10 },
  { Icon: Smartphone, top: "30%", left: "78%", size: 24, rotate: -8 },
  { Icon: Store, top: "92%", left: "88%", size: 28, rotate: 16 },
  { Icon: Banknote, top: "42%", left: "68%", size: 24, rotate: -14 },
  { Icon: QrCode, top: "8%", left: "72%", size: 26, rotate: 6 },
  { Icon: Bell, top: "70%", left: "15%", size: 22, rotate: -10 },
  { Icon: Star, top: "56%", left: "90%", size: 24, rotate: 18 },
  { Icon: MapPin, top: "18%", left: "55%", size: 26, rotate: -6 },
  { Icon: Users, top: "38%", left: "28%", size: 24, rotate: 12 },
  { Icon: CreditCard, top: "85%", left: "62%", size: 26, rotate: -16 },
  { Icon: Receipt, top: "5%", left: "15%", size: 22, rotate: 20 },
  { Icon: CalendarDays, top: "95%", left: "32%", size: 24, rotate: -8 },
  { Icon: Sparkles, top: "45%", left: "48%", size: 20, rotate: 14 },
  { Icon: Heart, top: "75%", left: "80%", size: 22, rotate: -12 },
  { Icon: Gift, top: "15%", left: "92%", size: 24, rotate: 10 },
  { Icon: Timer, top: "60%", left: "8%", size: 22, rotate: -18 },
];

const ICONS_POR_DENSIDADE: Record<PublicPageBackgroundDensidade, readonly IconePosicionado[]> = {
  esparsa: ICONS_ESPARSA,
  normal: ICONS_NORMAL,
  densa: ICONS_DENSA,
};

export default function PublicPageBackground({
  densidade = "normal",
  className = "",
}: {
  densidade?: PublicPageBackgroundDensidade;
  className?: string;
}) {
  const icones = ICONS_POR_DENSIDADE[densidade];

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      {icones.map(({ Icon, top, left, size, rotate }, i) => (
        <Icon
          key={i}
          size={size}
          style={{ top, left, transform: `rotate(${rotate}deg)` }}
          className="absolute text-brand-strong/40"
        />
      ))}
    </div>
  );
}
