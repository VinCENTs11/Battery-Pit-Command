"use client";

import { use, useState, useEffect } from "react";
import { doc, getDoc, updateDoc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/status-badge";
import { ChevronLeft, Zap, Thermometer, Hash, Check, RefreshCw, AlertCircle, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Battery } from "@/ai/flows/recommend-best-battery";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

export default function BatteryPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id } = use(params);
  const { toast } = useToast();
  const [battery, setBattery] = useState<Battery | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [editingReading, setEditingReading] = useState(false);
  const [newResistance, setNewResistance] = useState("");

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "batteries", id), (doc) => {
      if (doc.exists()) {
        setBattery({ ...doc.data() as Battery, id: doc.id });
        setNewResistance(doc.data().internalResistance?.toString() || "");
      }
      setLoading(false);
    });
    return () => unsub();
  }, [id]);

  async function updateStatus(newStatus: 'READY' | 'CHARGING' | 'USED' | 'COOLING') {
    if (!battery) return;
    setUpdating(true);
    try {
      const data: Partial<Battery> = { status: newStatus };
      
      // Auto-increment match number if marked as used
      if (newStatus === 'USED') {
        data.lastUsedMatchNumber = (battery.lastUsedMatchNumber || 0) + 1;
        data.chargePercentage = Math.max(0, battery.chargePercentage - 40); // Simulate drop
      } else if (newStatus === 'READY') {
        data.chargePercentage = 100;
      }

      await updateDoc(doc(db, "batteries", id), data);
      toast({ title: "Status Updated", description: `${id} is now ${newStatus}` });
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
      await updateDoc(doc(db, "batteries", id), {
        internalResistance: parseFloat(newResistance) || battery.internalResistance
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
      <Button onClick={() => router.push('/')}>Return to Dashboard</Button>
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen">
      <header className="p-6 flex items-center justify-between">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ChevronLeft className="w-7 h-7" />
        </Button>
        <h1 className="text-2xl font-black text-white">{id}</h1>
        <div className="w-10" /> {/* Spacer */}
      </header>

      <main className="px-6 pb-20 space-y-6">
        {/* State Card */}
        <Card className="bg-card/50 overflow-hidden border-none shadow-xl">
          <CardContent className="p-8 flex flex-col items-center text-center gap-6">
            <div className={`p-6 rounded-full bg-white/5 border-4 ${
              battery.status === 'READY' ? 'border-status-ready' : 
              battery.status === 'CHARGING' ? 'border-status-charging' : 
              battery.status === 'USED' ? 'border-status-used' : 'border-status-cooling'
            }`}>
              <Zap className={`w-12 h-12 ${
                 battery.status === 'READY' ? 'text-status-ready' : 
                 battery.status === 'CHARGING' ? 'text-status-charging' : 
                 battery.status === 'USED' ? 'text-status-used' : 'text-status-cooling'
              }`} />
            </div>
            <div className="space-y-2">
              <StatusBadge status={battery.status} className="text-sm px-4 py-1" />
              <div className="text-5xl font-black">{battery.chargePercentage}%</div>
            </div>
            
            <div className="grid grid-cols-2 w-full gap-4 pt-4 border-t border-white/5">
              <div className="flex flex-col items-center">
                <span className="text-xs text-muted-foreground font-bold uppercase">Resistance</span>
                <span className="text-lg font-bold text-accent">{battery.internalResistance} mΩ</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-muted-foreground font-bold uppercase">Last Match</span>
                <span className="text-lg font-bold text-white">{battery.lastUsedMatchNumber}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action Grid */}
        <div className="grid grid-cols-2 gap-4">
          <Button 
            disabled={updating}
            onClick={() => updateStatus('READY')}
            className="h-24 flex-col gap-2 bg-status-ready hover:bg-status-ready/90 action-button-active"
          >
            <Check className="w-6 h-6" />
            <span className="font-bold">Mark Ready</span>
          </Button>
          
          <Button 
            disabled={updating}
            onClick={() => updateStatus('CHARGING')}
            className="h-24 flex-col gap-2 bg-status-charging text-black hover:bg-status-charging/90 action-button-active"
          >
            <RefreshCw className="w-6 h-6" />
            <span className="font-bold">Start Charge</span>
          </Button>

          <Button 
            disabled={updating}
            onClick={() => updateStatus('USED')}
            className="h-24 flex-col gap-2 bg-status-used hover:bg-status-used/90 action-button-active"
          >
            <Zap className="w-6 h-6" />
            <span className="font-bold">Mark Used</span>
          </Button>

          <Button 
            disabled={updating}
            onClick={() => updateStatus('COOLING')}
            className="h-24 flex-col gap-2 bg-status-cooling hover:bg-status-cooling/90 action-button-active"
          >
            <Thermometer className="w-6 h-6" />
            <span className="font-bold">Cool Down</span>
          </Button>
        </div>

        {/* Reading Update */}
        <Card className="bg-white/5 border-none">
          <CardContent className="p-4 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Pit Checks</h3>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-accent"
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
                <Button onClick={saveReading} className="bg-accent">Save</Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm text-white/60">
                <AlertCircle className="w-4 h-4" />
                <span>Last checked today at {new Date().toLocaleTimeString()}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}