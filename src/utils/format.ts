export function formatINR(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }
  return value;
}

export function transportLabel(value: string | null | undefined): string {
  if (!value) return "Unknown";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function statusColor(status: string | null | undefined): string {
  const s = (status || "").toLowerCase();
  if (s.includes("confirm") || s === "booked" || s === "cnf") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (s.includes("wait") || s.includes("wl")) return "bg-amber-50 text-amber-700 border-amber-200";
  if (s.includes("rac")) return "bg-orange-50 text-orange-700 border-orange-200";
  if (s.includes("cancel")) return "bg-rose-50 text-rose-700 border-rose-200";
  return "bg-slate-50 text-slate-600 border-slate-200";
}
