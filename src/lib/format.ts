import { format } from "date-fns";

export function formatTime(iso: string) {
  return format(new Date(iso), "HH:mm");
}
export function formatDate(iso: string) {
  return format(new Date(iso), "EEE, d MMM");
}
export function formatDuration(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}
export function formatINR(n: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
}
