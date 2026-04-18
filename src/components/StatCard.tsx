import type { ReactNode } from "react";

type Props = {
  label: string;
  value: string | number;
  sub?: string;
  color?: "default" | "green" | "red" | "violet" | "amber";
  icon?: ReactNode;
  big?: boolean;
};



const colorMap = {
  default: "text-white",
  green: "text-emerald-400",
  red: "text-rose-400",
  violet: "text-violet-400",
  amber: "text-amber-400",
};

export default function StatCard({ label, value, sub, color = "default", icon, big }: Props) {
  return (
    <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span className="text-zinc-500 text-[10px] uppercase tracking-widest font-medium">{label}</span>
        {icon && <span className="text-zinc-600">{icon}</span>}
      </div>
      <div className={`font-mono font-bold ${big ? "text-2xl" : "text-lg"} ${colorMap[color]}`}>
        {value}
      </div>
      {sub && <div className="text-zinc-600 text-[10px]">{sub}</div>}
    </div>
  );
}
