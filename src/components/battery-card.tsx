
"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "./status-badge";
import { Battery as BatteryIcon, Zap, Thermometer, Sword } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useRef } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { useToast } from "@/hooks/use-toast";

export function BatteryCard({ battery, pitId }: { battery: any, pitId: string }) {
  const db = useFirestore();
  const { toast } = useToast();
  const isLow = (battery.chargePercentage || 0) < 20 || battery.status === 'LOW';
  
  const [clickCount, setClickCount] = useState(0);
  const clickTimer = useRef<NodeJS.Timeout | null>(null);

  const handleTripleTap = (e: React.MouseEvent | React.TouchEvent) => {
    const nowCount = clickCount + 1;
    setClickCount(nowCount);

    if (clickTimer.current) clearTimeout(clickTimer.current);

    // If the battery is locked, prevent single-tap navigation to edit page
    if (battery.isLockedForMatch && nowCount < 3) {
      e.preventDefault();
      e.stopPropagation();
    }

    if (nowCount === 3) {
      e.preventDefault();
      e.stopPropagation();
      setClickCount(0);
      toggleLock();
    } else {
      clickTimer.current = setTimeout(() => {
        setClickCount(0);
      }, 300);
    }
  };

  const toggleLock = async () => {
    if (battery.status !== 'READY' && !battery.isLockedForMatch) {
      toast({ 
        variant: "destructive", 
        title: "Cannot Lock", 
        description: "Only READY batteries can be used in a match." 
      });
      return;
    }

    try {
      const newStatus = !battery.isLockedForMatch;
      await updateDoc(doc(db, "pits", pitId, "batteries", battery.id), {
        isLockedForMatch: newStatus,
        lockedAt: newStatus ? new Date().toISOString() : null
      });
      toast({ 
        title: newStatus ? "Battery Locked" : "Battery Unlocked", 
        description: newStatus ? `${battery.label} is in the match lineup.` : `${battery.label} released and editable.`
      });
    } catch (err) {
      console.error("Lock error", err);
    }
  };

  return (
    <Link href={`/pit/${pitId}/battery/${battery.id}`}>
      <Card 
        onClick={handleTripleTap}
        className={cn(
          "p-5 flex flex-col gap-4 relative overflow-hidden transition-all hover:scale-[1.02] cursor-pointer active:scale-[0.98] border-none shadow-xl bg-card/60 backdrop-blur-md rounded-[1.5rem]",
          battery.isLockedForMatch && "ring-2 ring-red-600 ring-offset-2 ring-offset-background",
          battery.status === 'READY' && !battery.isLockedForMatch && "border-l-4 border-l-status-ready",
          battery.status === 'CHARGING' && "border-l-4 border-l-status-charging",
          battery.status === 'USED' && "border-l-4 border-l-status-used",
          battery.status === 'LOW' && "border-l-4 border-l-red-900"
        )}
      >
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white/5">
              <BatteryIcon className="w-5 h-5 text-primary" />
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-black tracking-tighter leading-none">{battery.label || battery.id}</span>
              {battery.isLockedForMatch && (
                <div className="flex items-center gap-1 mt-1">
                  <Sword className="w-3 h-3 text-red-500 fill-red-500" />
                  <span className="text-[8px] font-black uppercase tracking-widest text-red-500">In Match</span>
                </div>
              )}
            </div>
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

        {battery.isLockedForMatch && (
          <div className="bg-red-600/10 border-t border-red-600/20 px-5 py-2 -mx-5 -mb-5 mt-2">
             <span className="text-[10px] font-black uppercase tracking-widest text-red-500">Battery in use in match</span>
          </div>
        )}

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
