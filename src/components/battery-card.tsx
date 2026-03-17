
"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "./status-badge";
import { Battery as BatteryIcon, Zap, Thermometer } from "lucide-react";
import { cn } from "@/lib/utils";

export function BatteryCard({ battery, pitId }: { battery: any, pitId: string }) {
  const isLow = (battery.chargePercentage || 0) < 20 || battery.status === 'LOW';

  return (
    <Link href={`/pit/${pitId}/battery/${battery.id}`}>
      <Card className={cn(
        "p-5 flex flex-col gap-4 relative overflow-hidden transition-all hover:scale-[1.02] cursor-pointer active:scale-[0.98] border-none shadow-xl bg-card/60 backdrop-blur-md rounded-[1.5rem]",
        battery.status === 'READY' && "border-l-4 border-l-status-ready",
        battery.status === 'CHARGING' && "border-l-4 border-l-status-charging",
        battery.status === 'USED' && "border-l-4 border-l-status-used",
        battery.status === 'LOW' && "border-l-4 border-l-red-900"
      )}>
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white/5">
              <BatteryIcon className="w-5 h-5 text-primary" />
            </div>
            <span className="text-2xl font-black tracking-tighter">{battery.label || battery.id}</span>
          </div>
          <StatusBadge status={battery.status as any} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Charge</span>
            <div className="flex items-center gap-2">
              <Zap className={cn("w-4 h-4", isLow ? "text-destructive" : "text-accent")} />
              <span className={cn("text-xl font-black", isLow && "text-destructive")}>
                {battery.chargePercentage}%
              </span>
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Resistance</span>
            <div className="flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-accent" />
              <span className="text-xl font-black">{battery.internalResistance} mΩ</span>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 h-1.5 bg-white/5 w-full">
          <div 
            className={cn("h-full transition-all duration-1000", isLow ? "bg-destructive" : "bg-accent")} 
            style={{ width: `${Math.min(100, (battery.chargePercentage / 130) * 100)}%` }} 
          />
        </div>
      </Card>
    </Link>
  );
}
