
"use client";

import { use, useMemo, useState, useEffect } from "react";
import { useCollection, useDoc, useMemoFirebase, useFirestore, useUser } from "@/firebase";
import { collection, doc, query, orderBy, setDoc, updateDoc } from "firebase/firestore";
import { BatteryCard } from "@/components/battery-card";
import { RecommendationView } from "@/components/recommendation-view";
import { QrCode, Settings, Loader2, Share2, Plus, Search, Sword, LayoutGrid, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export default function PitDashboard({ params }: { params: Promise<{ pitId: string }> }) {
  const { pitId } = use(params);
  const router = useRouter();
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();

  const [newBatteryLabel, setNewBatteryLabel] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [matchMode, setMatchMode] = useState(false);

  // Search and Filter State
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortOrder, setSortOrder] = useState("LABEL_ASC");

  // Memoize references
  const pitRef = useMemoFirebase(() => doc(db, "pits", pitId), [db, pitId]);
  const { data: pit, isLoading: isPitLoading } = useDoc(pitRef);

  // Guard: Determine if user is a member
  const isMember = useMemo(() => {
    if (!pit || !user) return false;
    return pit.ownerId === user.uid || (pit.members && pit.members[user.uid] === true);
  }, [pit, user]);

  useEffect(() => {
    if (!isPitLoading && user && pit) {
      if (!isMember) {
        toast({ variant: "destructive", title: "Access Denied", description: "You are not a member of this pit." });
        router.push('/');
      }
    }
  }, [pit, isPitLoading, user, router, toast, isMember]);

  const batteriesQuery = useMemoFirebase(() => {
    if (!isMember) return null;
    return query(collection(db, "pits", pitId, "batteries"));
  }, [db, pitId, isMember]);
  
  const { data: batteries, isLoading: isBatteriesLoading } = useCollection(batteriesQuery);

  const filteredBatteries = useMemo(() => {
    if (!batteries) return [];
    
    let result = [...batteries].filter(b => {
      const matchesSearch = (b.label || "").toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "ALL" || b.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    result.sort((a, b) => {
      const valA = (val: any) => Number(val) || 0;
      switch (sortOrder) {
        case "LABEL_ASC": return (a.label || "").localeCompare(b.label || "", undefined, { numeric: true, sensitivity: 'base' });
        case "CHARGE_DESC": return valA(b.chargePercentage) - valA(a.chargePercentage);
        case "RESISTANCE_ASC": return valA(a.internalResistance) - valA(b.internalResistance);
        case "USED_DESC": return valA(b.lastUsedMatchNumber) - valA(a.lastUsedMatchNumber);
        case "USED_ASC": return valA(a.lastUsedMatchNumber) - valA(b.lastUsedMatchNumber);
        default: return 0;
      }
    });

    return result;
  }, [batteries, searchTerm, statusFilter, sortOrder]);

  const matchLineup = useMemo(() => {
    if (!batteries) return [];
    const available = batteries.filter(b => b.status === 'READY');
    
    const locked = available.filter(b => b.isLockedForMatch).sort((a, b) => 
      (new Date(a.lockedAt || 0).getTime()) - (new Date(b.lockedAt || 0).getTime())
    );

    const others = available.filter(b => !b.isLockedForMatch).sort((a, b) => {
      if (a.internalResistance !== b.internalResistance) {
        return a.internalResistance - b.internalResistance;
      }
      return (Number(a.lastUsedMatchNumber) || 0) - (Number(b.lastUsedMatchNumber) || 0);
    });

    return [...locked, ...others].slice(0, 3);
  }, [batteries]);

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
    if (!newBatteryLabel.trim() || !user || !pit) return;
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
        updatedAt: new Date().toISOString(),
        isLockedForMatch: false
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

  async function handleUnlockAll() {
    if (!batteries) return;
    const locked = batteries.filter(b => b.isLockedForMatch);
    for (const b of locked) {
      updateDoc(doc(db, "pits", pitId, "batteries", b.id), { isLockedForMatch: false });
    }
    toast({ title: "Lineup Cleared", description: "All batteries unlocked." });
  }

  if (isPitLoading) return (
    <div className="h-screen flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen pb-20 bg-background">
      <header className="px-6 pt-10 pb-6 flex flex-col gap-1">
        <div className="flex justify-between items-start">
          <div className="space-y-1">
            <h1 className="text-4xl font-black font-headline tracking-tighter text-white">
              SPARTATRONIKS 3512
            </h1>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 group cursor-pointer" onClick={copyCode}>
                <span className="text-muted-foreground text-[10px] font-bold tracking-widest uppercase">
                  SERVER CODE: <span className="text-primary font-black">{pit?.accessCode || "..."}</span>
                </span>
                <Share2 className="w-3 h-3 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <span className="text-[10px] font-black text-accent tracking-[0.4em] uppercase">READY CHARGING USED LOW</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/pit/${pitId}/admin`}>
              <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/10 rounded-2xl">
                <Settings className="w-6 h-6" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {matchMode && (
        <section className="px-6 mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="p-6 bg-red-600/10 border-2 border-red-600/30 rounded-[2.5rem] backdrop-blur-xl space-y-6">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Sword className="w-5 h-5 text-red-500" />
                <h2 className="text-xl font-black uppercase tracking-tighter text-red-500">Match Lineup</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={handleUnlockAll} className="text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white">
                <X className="w-3 h-3 mr-1" /> Reset Lineup
              </Button>
            </div>
            
            <div className="grid grid-cols-1 gap-4">
              {matchLineup.map((b, i) => (
                <div key={b.id} className={cn(
                  "flex items-center justify-between p-4 rounded-2xl border transition-all",
                  i === 0 ? "bg-red-600 border-red-500 shadow-xl" : "bg-white/5 border-white/5"
                )}>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-60">
                      {i === 0 ? "PRIMARY" : `BACKUP ${i}`}
                    </span>
                    <span className="text-2xl font-black tracking-tighter">{b.label}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xl font-black">{b.internalResistance} mΩ</span>
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-60">{b.chargePercentage}% Charge</span>
                  </div>
                </div>
              ))}
              {matchLineup.length === 0 && (
                <p className="text-center py-6 text-red-500/60 font-black text-xs uppercase tracking-widest">
                  No batteries ready for competition.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {!matchMode && (
        <>
          <section className="px-6 mb-8">
            <div className="grid grid-cols-4 gap-3">
              {Object.entries(stats).map(([status, count]) => (
                <div key={status} className="flex flex-col items-center bg-white/5 p-4 rounded-3xl border border-white/5 backdrop-blur-md">
                  <span className="text-[10px] font-black text-muted-foreground mb-1 tracking-widest uppercase">{status}</span>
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

          <section className="px-6 mb-8 space-y-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
              <Input 
                placeholder="Search battery name..." 
                className="pl-11 h-12 bg-white/5 border-white/5 rounded-2xl focus:ring-primary/50"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[140px] h-10 bg-white/5 border-white/5 rounded-xl text-xs font-black uppercase tracking-widest">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">ALL STATUSES</SelectItem>
                  <SelectItem value="READY">READY</SelectItem>
                  <SelectItem value="CHARGING">CHARGING</SelectItem>
                  <SelectItem value="USED">USED</SelectItem>
                  <SelectItem value="LOW">LOW</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortOrder} onValueChange={setSortOrder}>
                <SelectTrigger className="w-[180px] h-10 bg-white/5 border-white/5 rounded-xl text-xs font-black uppercase tracking-widest">
                  <SelectValue placeholder="Sort By" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LABEL_ASC">LABEL (0-9)</SelectItem>
                  <SelectItem value="CHARGE_DESC">HIGHEST CHARGE</SelectItem>
                  <SelectItem value="RESISTANCE_ASC">LOWEST RESISTANCE</SelectItem>
                  <SelectItem value="USED_DESC">MOST USED</SelectItem>
                  <SelectItem value="USED_ASC">LEAST USED</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </section>
        </>
      )}

      <main className="px-6 flex-1">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-black tracking-tight text-white/90 uppercase">
              {matchMode ? "Match Selection" : "Active Inventory"}
            </h2>
            <div className="flex items-center gap-2">
              <Button 
                variant={matchMode ? "default" : "secondary"} 
                size="sm" 
                onClick={() => setMatchMode(!matchMode)}
                className={cn(
                  "font-black uppercase tracking-widest rounded-xl transition-all h-8 px-3 text-[10px]",
                  matchMode ? "bg-red-600 hover:bg-red-700 shadow-[0_0_15px_rgba(220,38,38,0.3)]" : "bg-white/10"
                )}
              >
                <Sword className="w-3 h-3 mr-1.5" />
                {matchMode ? "ACTIVE MATCH" : "MATCH MODE"}
              </Button>
              
              {!matchMode && (
                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="h-8 w-8 p-0 rounded-lg border-white/10 hover:bg-white/5 hover:text-white">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-card border-white/10 rounded-[2rem]">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-black uppercase tracking-tight">New Battery Entry</DialogTitle>
                      <DialogDescription className="text-muted-foreground text-[10px] font-black uppercase tracking-widest">
                        Initializes with default READY status.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="py-6">
                      <Label htmlFor="label" className="text-[10px] font-black uppercase text-muted-foreground mb-2 block tracking-widest">Battery Identifier</Label>
                      <Input
                        id="label"
                        value={newBatteryLabel}
                        onChange={(e) => setNewBatteryLabel(e.target.value)}
                        placeholder="e.g. 1"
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
              )}
            </div>
          </div>
          <span className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">
            {isBatteriesLoading ? "..." : filteredBatteries.length} Units
          </span>
        </div>

        {isBatteriesLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-muted-foreground">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
            <p className="text-[10px] font-black uppercase tracking-widest">Syncing Pits...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredBatteries.map(battery => (
              <BatteryCard key={battery.id} battery={battery} pitId={pitId} />
            ))}
            {filteredBatteries.length === 0 && !isBatteriesLoading && (
              <div className="flex flex-col items-center justify-center py-24 text-center gap-6 border-2 border-dashed border-white/5 rounded-[2.5rem]">
                <div className="p-6 bg-white/5 rounded-full">
                  <LayoutGrid className="w-12 h-12 text-white/10" />
                </div>
                <div className="space-y-2">
                  <p className="text-white font-black uppercase tracking-tight text-lg">Empty Inventory</p>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">Add batteries or adjust filters</p>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {!matchMode && (
        <div className="fixed bottom-10 right-6 z-50">
          <Link href={`/pit/${pitId}/scan`}>
            <Button size="icon" className="w-16 h-16 rounded-[1.5rem] shadow-2xl bg-accent hover:bg-accent/90 action-button-active">
              <QrCode className="w-8 h-8 text-white" />
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
