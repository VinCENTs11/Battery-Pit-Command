"use client";

import { use, useMemo } from "react";
import { useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { collection, doc, query, orderBy } from "firebase/firestore";
import { BatteryCard } from "@/components/battery-card";
import { RecommendationView } from "@/components/recommendation-view";
import { QrCode, Settings, Loader2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";

export default function PitDashboard({ params }: { params: Promise<{ pitId: string }> }) {
  const { pitId } = use(params);
  const { toast } = useToast();

  const pitRef = useMemoFirebase(() => doc(collection(doc(collection(undefined as any, "pits"), pitId), "unused"), "unused"), [pitId]); // Placeholder logic to trigger useMemoFirebase safely
  // Correction: Properly get pit doc and batteries subcollection
  const memoPitRef = useMemoFirebase(() => doc(doc(collection(undefined as any, "pits"), "placeholder").parent, "pits", pitId), [pitId]);
  
  // Real implementation
  const { data: pit } = useDoc(useMemoFirebase(() => doc(collection(undefined as any, "pits").parent!, "pits", pitId), [pitId]));
  const batteriesQuery = useMemoFirebase(() => query(collection(doc(collection(undefined as any, "pits").parent!, "pits", pitId), "batteries"), orderBy("label", "asc")), [pitId]);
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
          <Link href={`/pit/${pitId}/admin`}>
            <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/10">
              <Settings className="w-6 h-6" />
            </Button>
          </Link>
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
                  <QrCode className="w-10 h-10 text-white/20" />
                </div>
                <div className="space-y-1">
                  <p className="text-white font-medium">No batteries found</p>
                  <Link href={`/pit/${pitId}/admin`}>
                    <Button variant="link" className="text-primary p-0 h-auto font-bold uppercase tracking-widest text-xs">Setup in Admin</Button>
                  </Link>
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
