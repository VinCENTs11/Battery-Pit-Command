"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "./status-badge";
import { Battery as BatteryIcon, Zap, Thermometer, Hash } from "lucide-react";
import type { Battery } from "@/ai/flows/recommend-best-battery";
import { cn } from "@/lib/utils";

export function BatteryCard({ battery }: { battery: Battery }) {
  const isLow = battery.chargePercentage < 20;

  return (
    <Link href={`/battery/${battery.id}`}>
      <Card className={cn(
        "p-4 flex flex-col gap-3 relative overflow-hidden transition-all hover:ring-2 hover:ring-primary/50 cursor-pointer active:scale-[0.98]",
        battery.status === 'READY' && "border-l-4 border-l-status-ready",
        battery.status === 'CHARGING' && "border-l-4 border-l-status-charging",
        battery.status === 'USED' && "border-l-4 border-l-status-used",
        battery.status === 'COOLING' && "border-l-4 border-l-status-cooling"
      )}>
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-white/5">
              <BatteryIcon className="w-5 h-5 text-primary" />
            </div>
            <span className="text-xl font-bold tracking-tight">{battery.id}</span>
          </div>
          <StatusBadge status={battery.status} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Zap className={cn("w-4 h-4", isLow ? "text-destructive" : "text-accent")} />
            <span className={cn("text-sm font-medium", isLow && "text-destructive")}>
              {battery.chargePercentage}%
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Thermometer className="w-4 h-4 text-orange-400" />
            <span className="text-sm font-medium">{battery.internalResistance} mΩ</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground col-span-2">
            <Hash className="w-4 h-4 text-white/40" />
            <span className="text-xs">Last Match: {battery.lastUsedMatchNumber || 'None'}</span>
          </div>
        </div>

        {/* Progress bar subtle background */}
        <div className="absolute bottom-0 left-0 h-1 bg-white/5 w-full">
          <div 
            className={cn("h-full transition-all duration-1000", isLow ? "bg-destructive" : "bg-accent")} 
            style={{ width: `${battery.chargePercentage}%` }} 
          />
        </div>
      </Card>
    </Link>
  );
}