export default function PageHeader({
  eyebrow,
  titulo,
  descricao,
}: {
  eyebrow: string;
  titulo: string;
  descricao: string;
}) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-widest text-brand">
        {eyebrow}
      </p>
      <h1 className="mt-1 text-3xl font-bold text-foreground">{titulo}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>
    </div>
  );
}
