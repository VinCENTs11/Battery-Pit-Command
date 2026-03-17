
import { cn } from "@/lib/utils";

export type StatusType = 'READY' | 'CHARGING' | 'USED' | 'LOW';

export function StatusBadge({ status, className }: { status: StatusType; className?: string }) {
  const styles: Record<StatusType, string> = {
    READY: "bg-status-ready text-white",
    CHARGING: "bg-status-charging text-black",
    USED: "bg-status-used text-white",
    LOW: "bg-red-900 text-white",
  };

  return (
    <span className={cn(
      "px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider",
      styles[status] || "bg-gray-500",
      className
    )}>
      {status}
    </span>
  );
}
