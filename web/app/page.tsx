import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-50 px-6 text-center dark:bg-black">
      <h1 className="text-3xl font-semibold text-black dark:text-zinc-50">
        Barber Time
      </h1>
      <p className="max-w-md text-zinc-600 dark:text-zinc-400">
        Sistema de agendamento para barbearias.
      </p>
      <Link
        href="/admin"
        className="rounded-full bg-black px-6 py-3 text-sm font-medium text-white dark:bg-white dark:text-black"
      >
        Acessar painel admin
      </Link>
    </div>
  );
}
