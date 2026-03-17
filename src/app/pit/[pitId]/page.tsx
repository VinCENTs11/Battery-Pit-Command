
"use client";

import { use, useMemo, useState } from "react";
import { useCollection, useDoc, useMemoFirebase, useFirestore, useUser } from "@/firebase";
import { collection, doc, query, orderBy, setDoc } from "firebase/firestore";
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
  const { user } = useUser();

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
    const defaultStats = { READY: 0, CHARGING: 0, USED: 0, LOW: 0 };
    if (!batteries) return defaultStats;
    return batteries.reduce((acc, b) => {
      const status = b.status as keyof typeof defaultStats;
      if (acc[status] !== undefined) {
        acc[status]++;
      }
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
    if (!newBatteryLabel.trim() || !user) return;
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
        lastFullAt: new Date().toISOString(),
        qrCodePayload: batteryId,
        creatorId: user.uid,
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
    <div className="flex flex-col min-h-screen pb-20 bg-background">
      <header className="px-6 pt-10 pb-6 flex flex-col gap-1">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <h1 className="text-4xl font-black font-headline tracking-tighter text-white">
              {pit?.name || "PIT COMMAND"}
            </h1>
            <div className="flex items-center gap-2 group cursor-pointer" onClick={copyCode}>
              <span className="text-muted-foreground text-xs font-bold tracking-widest uppercase">
                SERVER CODE: <span className="text-primary font-black">{pit?.accessCode || "..."}</span>
              </span>
              <Share2 className="w-3 h-3 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
          </div>
          <div className="flex gap-2">
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/10 rounded-2xl">
                  <Plus className="w-6 h-6" />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-card border-white/10 rounded-[2rem]">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-black uppercase tracking-tight">New Battery Entry</DialogTitle>
                  <DialogDescription className="text-muted-foreground text-[10px] font-black uppercase tracking-widest">
                    Entry will be tagged to your account for deletion rights.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-6">
                  <Label htmlFor="label" className="text-[10px] font-black uppercase text-muted-foreground mb-2 block tracking-widest">Battery Identifier</Label>
                  <Input
                    id="label"
                    value={newBatteryLabel}
                    onChange={(e) => setNewBatteryLabel(e.target.value)}
                    placeholder="e.g. ALPHA-01"
                    className="bg-background border-white/10 h-14 text-2xl font-black tracking-tighter"
                    onKeyDown={(e) => e.key === 'Enter' && handleAddBattery()}
                  />
                </div>
                <DialogFooter>
                  <Button 
                    onClick={handleAddBattery} 
                    disabled={isAdding || !newBatteryLabel.trim()}
                    className="w-full bg-primary font-black uppercase tracking-widest h-14 rounded-2xl text-lg shadow-xl shadow-primary/20"
                  >
                    {isAdding ? <Loader2 className="animate-spin" /> : "Deploy to Pit"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Link href={`/pit/${pitId}/admin`}>
              <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/10 rounded-2xl">
                <Settings className="w-6 h-6" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="px-6 mb-10">
        <div className="grid grid-cols-4 gap-3">
          {Object.entries(stats).map(([status, count]) => (
            <div key={status} className="flex flex-col items-center bg-white/5 p-4 rounded-3xl border border-white/5 backdrop-blur-md">
              <span className="text-[10px] font-black text-muted-foreground mb-1 tracking-widest uppercase">{status.charAt(0)}</span>
              <span className={`text-2xl font-black ${
                status === 'READY' ? 'text-status-ready' : 
                status === 'CHARGING' ? 'text-status-charging' : 
                status === 'USED' ? 'text-status-used' : 'text-red-500'
              }`}>
                {count}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="px-6 mb-10">
        <RecommendationView batteries={batteries || []} pitId={pitId} />
      </section>

      <main className="px-6 flex-1">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-black tracking-tight text-white/90 uppercase">Active Inventory</h2>
          <span className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">{(batteries || []).length} Units</span>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted-foreground">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
            <p className="text-[10px] font-black uppercase tracking-widest">Syncing Pits...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {(batteries || []).map(battery => (
              <BatteryCard key={battery.id} battery={battery} pitId={pitId} />
            ))}
            {(batteries || []).length === 0 && (
              <div className="flex flex-col items-center justify-center py-24 text-center gap-6 border-2 border-dashed border-white/5 rounded-[2.5rem]">
                <div className="p-6 bg-white/5 rounded-full">
                  <Plus className="w-12 h-12 text-white/10" />
                </div>
                <div className="space-y-2">
                  <p className="text-white font-black uppercase tracking-tight text-lg">Hangar Empty</p>
                  <Button 
                    variant="link" 
                    onClick={() => setIsAddDialogOpen(true)}
                    className="text-primary p-0 h-auto font-black uppercase tracking-[0.2em] text-[10px]"
                  >
                    Add Battery Entry
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <div className="fixed bottom-10 right-6 z-50">
        <Link href={`/pit/${pitId}/scan`}>
          <Button size="icon" className="w-16 h-16 rounded-[1.5rem] shadow-2xl bg-accent hover:bg-accent/90 action-button-active">
            <QrCode className="w-8 h-8 text-white" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
