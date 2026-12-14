"use client";

export default function TableRow({
  onClick,
  children,
}: {
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <tr
      onClick={onClick}
      className="cursor-pointer border-b border-border-subtle bg-background transition-colors last:border-0 hover:bg-muted-bg"
    >
      {children}
    </tr>
  );
}
