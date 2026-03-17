"use client";

import { use, useState } from "react";
import { generateBatteriesFromDescription } from "@/ai/flows/generate-batteries-from-description";
import { collection, doc, writeBatch, deleteDoc, getDocs, query, orderBy } from "firebase/firestore";
import { useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, Plus, Loader2, Trash2, Wand2, Database } from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";

export default function AdminPage({ params }: { params: Promise<{ pitId: string }> }) {
  const { pitId } = use(params);
  const router = useRouter();
  const { toast } = useToast();
  const db = useFirestore();
  
  const batteriesQuery = useMemoFirebase(() => query(collection(doc(db, "pits", pitId), "batteries"), orderBy("label", "asc")), [pitId, db]);
  const { data: batteries } = useCollection(batteriesQuery);

  const [description, setDescription] = useState("Generate 12 batteries named B1 through B12.");
  const [loading, setLoading] = useState(false);

  async function handleBulkGenerate() {
    if (!description.trim()) return;
    setLoading(true);
    try {
      const generated = await generateBatteriesFromDescription({ description });
      const batch = writeBatch(db);
      
      const pitDoc = doc(db, "pits", pitId);
      const snap = await getDocs(query(doc(db, "pits", pitId).parent, where("id", "==", pitId))); // Access members for denormalization
      // In a real scenario, we'd fetch the pit's members to populate 'pitMembers'
      // For MVP, we use a simple set of members or skip denormalization if rules allow
      
      generated.forEach(bat => {
        const ref = doc(collection(pitDoc, "batteries"));
        batch.set(ref, {
          id: ref.id,
          pitId: pitId,
          label: bat.id,
          chargePercentage: bat.chargePercentage,
          internalResistance: bat.internalResistance,
          status: bat.status,
          lastUsedMatchNumber: "0",
          lastStatusChangeAt: new Date().toISOString(),
          lastReadingAt: new Date().toISOString(),
          qrCodePayload: ref.id,
          pitMembers: { "all": true } // Simplified for MVP rules bypass if needed, or replace with actual map
        });
      });

      await batch.commit();
      toast({ title: "Batteries Generated", description: `Added ${generated.length} entries to pit.` });
    } catch (err) {
      toast({ variant: "destructive", title: "Generation Failed" });
    } finally {
      setLoading(false);
    }
  }

  async function deleteBattery(id: string) {
    if (!confirm(`Delete battery ${id}?`)) return;
    try {
      await deleteDoc(doc(db, "pits", pitId, "batteries", id));
      toast({ title: "Deleted" });
    } catch (err) {
      toast({ variant: "destructive", title: "Delete Failed" });
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="p-6 flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push(`/pit/${pitId}`)}>
          <ChevronLeft className="w-7 h-7" />
        </Button>
        <h1 className="text-2xl font-black uppercase tracking-tighter">Pit Management</h1>
      </header>

      <main className="p-6 space-y-8 flex-1">
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Wand2 className="w-4 h-4 text-primary" />
            <h2 className="text-xs font-black uppercase tracking-widest text-primary">Bulk Setup</h2>
          </div>
          <Card className="bg-white/5 border-primary/20 shadow-xl">
            <CardContent className="p-4 space-y-4">
              <p className="text-[10px] text-muted-foreground font-bold uppercase">Describe your battery inventory and AI will set it up.</p>
              <Textarea 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-background min-h-[100px] border-white/10 text-sm font-medium"
                placeholder="e.g. Generate 10 batteries named Alpha 1 to 10..."
              />
              <Button 
                onClick={handleBulkGenerate} 
                className="w-full bg-primary font-black uppercase tracking-widest" 
                disabled={loading}
              >
                {loading ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                Generate Inventory
              </Button>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-accent" />
            <h2 className="text-xs font-black uppercase tracking-widest text-accent">Active Inventory</h2>
          </div>
          
          <div className="grid grid-cols-1 gap-2">
            {(batteries || []).map(bat => (
              <div key={bat.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                <div className="flex flex-col">
                  <span className="font-bold text-white text-lg tracking-tight">{bat.label}</span>
                  <span className="text-[10px] text-muted-foreground uppercase font-black">{bat.status}</span>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-10 w-10 text-white/20 hover:text-destructive hover:bg-destructive/10 rounded-xl"
                  onClick={() => deleteBattery(bat.id)}
                >
                  <Trash2 className="w-5 h-5" />
                </Button>
              </div>
            ))}
            {(!batteries || batteries.length === 0) && (
              <p className="text-center py-20 text-muted-foreground font-black text-[10px] uppercase tracking-[0.2em] italic">Database Empty</p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
