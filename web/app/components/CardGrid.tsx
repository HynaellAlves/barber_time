const CLASSE_POR_DENSIDADE = {
  normal: "sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5",
  esparsa: "sm:grid-cols-2 lg:grid-cols-3",
} as const;

export default function CardGrid({
  children,
  densidade = "normal",
}: {
  children: React.ReactNode;
  densidade?: keyof typeof CLASSE_POR_DENSIDADE;
}) {
  return (
    <div className={`grid grid-cols-1 gap-3 py-8 ${CLASSE_POR_DENSIDADE[densidade]}`}>
      {children}
    </div>
  );
}
