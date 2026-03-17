"use client";

import { use, useState, useEffect } from "react";
import { doc, updateDoc, onSnapshot } from "firebase/firestore";
import { useFirestore } from "@/firebase";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { ChevronLeft, Zap, Thermometer, Check, RefreshCw, AlertCircle, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Battery } from "@/ai/flows/recommend-best-battery";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function BatteryPage({ params }: { params: Promise<{ pitId: string, batteryId: string }> }) {
  const router = useRouter();
  const { pitId, batteryId } = use(params);
  const { toast } = useToast();
  const db = useFirestore();
  const [battery, setBattery] = useState<Battery | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [editingReading, setEditingReading] = useState(false);
  const [newResistance, setNewResistance] = useState("");

  useEffect(() => {
    const batteryRef = doc(db, "pits", pitId, "batteries", batteryId);
    const unsub = onSnapshot(batteryRef, (snap) => {
      if (snap.exists()) {
        setBattery({ ...snap.data() as Battery, id: snap.id });
        setNewResistance(snap.data().internalResistance?.toString() || "");
      }
      setLoading(false);
    });
    return () => unsub();
  }, [db, pitId, batteryId]);

  async function updateStatus(newStatus: 'READY' | 'CHARGING' | 'USED' | 'COOLING') {
    if (!battery) return;
    setUpdating(true);
    try {
      const data: any = { status: newStatus, lastStatusChangeAt: new Date().toISOString() };
      
      if (newStatus === 'USED') {
        data.lastUsedMatchNumber = (parseInt(battery.lastUsedMatchNumber?.toString() || "0") + 1).toString();
        data.chargePercentage = Math.max(0, battery.chargePercentage - 40);
      } else if (newStatus === 'READY') {
        data.chargePercentage = 100;
      } else if (newStatus === 'COOLING') {
        data.coolingStartTime = new Date().toISOString();
      }

      const batteryRef = doc(db, "pits", pitId, "batteries", batteryId);
      await updateDoc(batteryRef, data);
      toast({ title: "Status Updated", description: `${battery.label || batteryId} is now ${newStatus}` });
    } catch (err) {
      toast({ variant: "destructive", title: "Update Failed" });
    } finally {
      setUpdating(false);
    }
  }

  async function saveReading() {
    if (!battery) return;
    setUpdating(true);
    try {
      const batteryRef = doc(db, "pits", pitId, "batteries", batteryId);
      await updateDoc(batteryRef, {
        internalResistance: parseFloat(newResistance) || battery.internalResistance,
        lastReadingAt: new Date().toISOString()
      });
      setEditingReading(false);
      toast({ title: "Reading Updated" });
    } catch (err) {
      toast({ variant: "destructive", title: "Failed to save reading" });
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return (
    <div className="h-screen flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (!battery) return (
    <div className="h-screen flex flex-col items-center justify-center px-10 text-center gap-4">
      <AlertCircle className="w-12 h-12 text-destructive" />
      <h2 className="text-xl font-bold">Battery Not Found</h2>
      <Button onClick={() => router.push(`/pit/${pitId}`)}>Return to Dashboard</Button>
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen">
      <header className="p-6 flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ChevronLeft className="w-7 h-7" />
        </Button>
        <h1 className="text-2xl font-black text-white">{battery.label || batteryId}</h1>
        <div className="w-10" />
      </header>

      <main className="px-6 pb-20 space-y-6">
        <Card className="bg-card/50 overflow-hidden border-none shadow-xl">
          <CardContent className="p-8 flex flex-col items-center text-center gap-6">
            <div className={`p-6 rounded-full bg-white/5 border-4 transition-colors ${
              battery.status === 'READY' ? 'border-status-ready shadow-[0_0_20px_rgba(34,197,94,0.3)]' : 
              battery.status === 'CHARGING' ? 'border-status-charging shadow-[0_0_20px_rgba(234,179,8,0.3)]' : 
              battery.status === 'USED' ? 'border-status-used shadow-[0_0_20px_rgba(239,68,68,0.3)]' : 'border-status-cooling shadow-[0_0_20px_rgba(59,130,246,0.3)]'
            }`}>
              <Zap className={`w-12 h-12 ${
                 battery.status === 'READY' ? 'text-status-ready' : 
                 battery.status === 'CHARGING' ? 'text-status-charging' : 
                 battery.status === 'USED' ? 'text-status-used' : 'text-status-cooling'
              }`} />
            </div>
            <div className="space-y-2">
              <StatusBadge status={battery.status as any} className="text-sm px-4 py-1" />
              <div className="text-5xl font-black">{battery.chargePercentage}%</div>
            </div>
            
            <div className="grid grid-cols-2 w-full gap-4 pt-4 border-t border-white/5">
              <div className="flex flex-col items-center">
                <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Resistance</span>
                <span className="text-lg font-bold text-accent">{battery.internalResistance} mΩ</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Match</span>
                <span className="text-lg font-bold text-white">{battery.lastUsedMatchNumber || "0"}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4">
          <Button 
            disabled={updating}
            onClick={() => updateStatus('READY')}
            className="h-24 flex-col gap-2 bg-status-ready hover:bg-status-ready/90 active:scale-95 transition-transform"
          >
            <Check className="w-6 h-6" />
            <span className="font-bold uppercase text-[10px] tracking-widest">Mark Ready</span>
          </Button>
          
          <Button 
            disabled={updating}
            onClick={() => updateStatus('CHARGING')}
            className="h-24 flex-col gap-2 bg-status-charging text-black hover:bg-status-charging/90 active:scale-95 transition-transform"
          >
            <RefreshCw className="w-6 h-6" />
            <span className="font-bold uppercase text-[10px] tracking-widest">Start Charge</span>
          </Button>

          <Button 
            disabled={updating}
            onClick={() => updateStatus('USED')}
            className="h-24 flex-col gap-2 bg-status-used hover:bg-status-used/90 active:scale-95 transition-transform"
          >
            <Zap className="w-6 h-6" />
            <span className="font-bold uppercase text-[10px] tracking-widest">Mark Used</span>
          </Button>

          <Button 
            disabled={updating}
            onClick={() => updateStatus('COOLING')}
            className="h-24 flex-col gap-2 bg-status-cooling hover:bg-status-cooling/90 active:scale-95 transition-transform"
          >
            <Thermometer className="w-6 h-6" />
            <span className="font-bold uppercase text-[10px] tracking-widest">Cool Down</span>
          </Button>
        </div>

        <Card className="bg-white/5 border-none">
          <CardContent className="p-4 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Pit Records</h3>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-accent text-xs font-bold"
                onClick={() => setEditingReading(!editingReading)}
              >
                {editingReading ? 'Cancel' : 'Update Reading'}
              </Button>
            </div>
            
            {editingReading ? (
              <div className="flex gap-2">
                <Input 
                  type="number" 
                  value={newResistance}
                  onChange={(e) => setNewResistance(e.target.value)}
                  placeholder="mΩ Resistance"
                  className="bg-background"
                />
                <Button onClick={saveReading} className="bg-accent font-bold">Save</Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs text-white/40 font-medium">
                <AlertCircle className="w-3 h-3" />
                <span>Last updated: {battery.lastReadingAt ? new Date(battery.lastReadingAt).toLocaleString() : 'Never'}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
