"use client";

import { useBatteries } from "@/hooks/use-batteries";
import { BatteryCard } from "@/components/battery-card";
import { RecommendationView } from "@/components/recommendation-view";
import { QrCode, PlusCircle, Settings, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Home() {
  const { batteries, loading } = useBatteries();

  const stats = {
    READY: batteries.filter(b => b.status === 'READY').length,
    CHARGING: batteries.filter(b => b.status === 'CHARGING').length,
    USED: batteries.filter(b => b.status === 'USED').length,
    COOLING: batteries.filter(b => b.status === 'COOLING').length,
  };

  return (
    <div className="flex flex-col min-h-screen pb-20">
      {/* Header */}
      <header className="px-6 pt-10 pb-6 flex flex-col gap-1">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-black font-headline tracking-tighter text-white">
            PIT COMMAND
          </h1>
          <Link href="/admin">
            <Button variant="ghost" size="icon" className="text-white/60 hover:text-white hover:bg-white/10">
              <Settings className="w-6 h-6" />
            </Button>
          </Link>
        </div>
        <p className="text-muted-foreground text-sm font-medium">Robotics Battery Management</p>
      </header>

      {/* Stats Bar */}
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

      {/* Smart Rec */}
      <section className="px-6 mb-8">
        <RecommendationView batteries={batteries} />
      </section>

      {/* Battery List */}
      <main className="px-6 flex-1">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold tracking-tight text-white/90">Inventory</h2>
          <span className="text-xs text-muted-foreground font-medium">{batteries.length} Total</span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-sm">Synchronizing data...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {batteries.map(battery => (
              <BatteryCard key={battery.id} battery={battery} />
            ))}
            {batteries.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center gap-4 border-2 border-dashed border-white/10 rounded-2xl">
                <PlusCircle className="w-10 h-10 text-white/20" />
                <div className="space-y-1">
                  <p className="text-white font-medium">No batteries found</p>
                  <Link href="/admin">
                    <Button variant="link" className="text-primary p-0 h-auto">Setup in Admin</Button>
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Quick Action FAB */}
      <div className="fixed bottom-8 right-6 z-50 flex flex-col gap-4">
        <Link href="/scan">
          <Button size="icon" className="w-14 h-14 rounded-2xl shadow-2xl bg-accent hover:bg-accent/90 action-button-active">
            <QrCode className="w-7 h-7 text-white" />
          </Button>
        </Link>
      </div>
    </div>
  );
}