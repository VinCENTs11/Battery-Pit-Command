"use client";

import { use, useMemo, useState } from "react";
import { useCollection, useDoc, useMemoFirebase, useFirestore } from "@/firebase";
import { collection, doc, query, orderBy, setDoc, serverTimestamp } from "firebase/firestore";
import { BatteryCard } from "@/components/battery-card";
import { RecommendationView } from "@/components/recommendation-view";
import { QrCode, Settings, Loader2, Share2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function PitDashboard({ params }: { params: Promise<{ pitId: string }> }) {
  const { pitId } = use(params);
  const { toast } = useToast();
  const db = useFirestore();

  const [newBatteryLabel, setNewBatteryLabel] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  // Memoize references
  const pitRef = useMemoFirebase(() => doc(db, "pits", pitId), [db, pitId]);
  const { data: pit } = useDoc(pitRef);

  const batteriesQuery = useMemoFirebase(() => 
    query(collection(db, "pits", pitId, "batteries"), orderBy("label", "asc")), 
    [db, pitId]
  );
  const { data: batteries, isLoading } = useCollection(batteriesQuery);

  const stats = useMemo(() => {
    const defaultStats = { READY: 0, CHARGING: 0, USED: 0, COOLING: 0 };
    if (!batteries) return defaultStats;
    return batteries.reduce((acc, b) => {
      acc[b.status as keyof typeof defaultStats] = (acc[b.status as keyof typeof defaultStats] || 0) + 1;
      return acc;
    }, { ...defaultStats });
  }, [batteries]);

  const copyCode = () => {
    if (pit?.accessCode) {
      navigator.clipboard.writeText(pit.accessCode);
      toast({ title: "Code Copied", description: "Share this with your team." });
    }
  };

  async function handleAddBattery() {
    if (!newBatteryLabel.trim()) return;
    setIsAdding(true);
    try {
      const batteryId = newBatteryLabel.trim().toUpperCase().replace(/\s+/g, '-');
      const batteryRef = doc(db, "pits", pitId, "batteries", batteryId);
      
      await setDoc(batteryRef, {
        id: batteryId,
        pitId: pitId,
        label: newBatteryLabel.trim(),
        chargePercentage: 100,
        status: 'READY',
        lastUsedMatchNumber: "0",
        internalResistance: 0.05,
        lastStatusChangeAt: new Date().toISOString(),
        lastReadingAt: new Date().toISOString(),
        qrCodePayload: batteryId,
        pitMembers: pit?.members || { [pit?.ownerId || ""]: true }
      });

      toast({ title: "Battery Added", description: `${newBatteryLabel} is now in your pit.` });
      setNewBatteryLabel("");
      setIsAddDialogOpen(false);
    } catch (err) {
      toast({ variant: "destructive", title: "Error", description: "Could not add battery." });
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className="flex flex-col min-h-screen pb-20">
      <header className="px-6 pt-10 pb-6 flex flex-col gap-1">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <h1 className="text-3xl font-black font-headline tracking-tighter text-white">
              {pit?.name || "PIT COMMAND"}
            </h1>
            <div className="flex items-center gap-2 group cursor-pointer" onClick={copyCode}>
              <span className="text-muted-foreground text-xs font-bold tracking-widest uppercase">
                CODE: <span className="text-primary font-black">{pit?.accessCode || "..."}</span>
              </span>
              <Share2 className="w-3 h-3 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </div>
          <div className="flex gap-2">
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/10">
                  <Plus className="w-6 h-6" />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-white/10">
                <DialogHeader>
                  <DialogTitle className="text-xl font-black uppercase tracking-tight">Add Battery</DialogTitle>
                  <DialogDescription className="text-muted-foreground text-xs font-bold uppercase">
                    Enter a label for the new battery (e.g. B1, ALPHA-1).
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <Label htmlFor="label" className="text-[10px] font-black uppercase text-muted-foreground mb-2 block">Battery Label</Label>
                  <Input
                    id="label"
                    value={newBatteryLabel}
                    onChange={(e) => setNewBatteryLabel(e.target.value)}
                    placeholder="B12"
                    className="bg-background border-white/10 h-12 text-lg font-bold"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddBattery()}
                  />
                </div>
                <DialogFooter>
                  <Button 
                    onClick={handleAddBattery} 
                    disabled={isAdding || !newBatteryLabel.trim()}
                    className="w-full bg-primary font-black uppercase tracking-widest h-12"
                  >
                    {isAdding ? <Loader2 className="animate-spin" /> : "Add to Pit"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Link href={`/pit/${pitId}/admin`}>
              <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/10">
                <Settings className="w-6 h-6" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="px-6 mb-8">
        <div className="grid grid-cols-4 gap-2">
          {Object.entries(stats).map(([status, count]) => (
            <div key={status} className="flex flex-col items-center bg-white/5 p-2 rounded-xl border border-white/5">
              <span className="text-xs font-bold text-muted-foreground mb-1">{status.charAt(0)}</span>
              <span className={`text-lg font-black ${
                status === 'READY' ? 'text-status-ready' : 
                status === 'CHARGING' ? 'text-status-charging' : 
                status === 'USED' ? 'text-status-used' : 'text-status-cooling'
              }`}>
                {count}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="px-6 mb-8">
        <RecommendationView batteries={batteries || []} pitId={pitId} />
      </section>

      <main className="px-6 flex-1">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold tracking-tight text-white/90">Inventory</h2>
          <span className="text-xs text-muted-foreground font-medium">{(batteries || []).length} Total</span>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm">Synchronizing pit data...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {(batteries || []).map(battery => (
              <BatteryCard key={battery.id} battery={battery} pitId={pitId} />
            ))}
            {(batteries || []).length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center gap-4 border-2 border-dashed border-white/10 rounded-2xl">
                <div className="p-4 bg-white/5 rounded-full">
                  <Plus className="w-10 h-10 text-white/20" />
                </div>
                <div className="space-y-1">
                  <p className="text-white font-medium">No batteries found</p>
                  <Button 
                    variant="link" 
                    onClick={() => setIsAddDialogOpen(true)}
                    className="text-primary p-0 h-auto font-bold uppercase tracking-widest text-xs"
                  >
                    Add Your First Battery
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <div className="fixed bottom-8 right-6 z-50 flex flex-col gap-4">
        <Link href={`/pit/${pitId}/scan`}>
          <Button size="icon" className="w-14 h-14 rounded-2xl shadow-2xl bg-accent hover:bg-accent/90 action-button-active">
            <QrCode className="w-7 h-7 text-white" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
