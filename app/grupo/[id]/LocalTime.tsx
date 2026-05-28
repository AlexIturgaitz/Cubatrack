"use client";

export default function LocalTime({
  iso,
  full     = false,
  dateOnly = false,
}: {
  iso:      string;
  full?:     boolean;
  dateOnly?: boolean;
}) {
  const d = new Date(iso);

  if (dateOnly) {
    return <>{d.toLocaleDateString("es-ES", { day: "2-digit", month: "short" })}</>;
  }

  if (full) {
    const fecha = d.toLocaleDateString("es-ES", { day: "2-digit", month: "short" });
    const hora  = d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
    return <>{fecha} · {hora}</>;
  }

  return <>{d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</>;
}
