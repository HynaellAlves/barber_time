import PageHeader from "@/app/components/PageHeader";
import ScheduleView from "./ScheduleView";

export default function BarberSchedulePage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <PageHeader
        eyebrow="AGENDA"
        title="Minha agenda"
        description="Acompanhe os horários do dia e da semana."
      />

      <ScheduleView />
    </div>
  );
}
