"use client";

import { useState } from "react";
import { generateBatteriesFromDescription } from "@/ai/flows/generate-batteries-from-description";
import { collection, doc, writeBatch, deleteDoc, getDocs, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ChevronLeft, Plus, Loader2, Trash2, Save, Wand2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { useBatteries } from "@/hooks/use-batteries";

export default function AdminPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { batteries } = useBatteries();
  const [description, setDescription] = useState("Generate 12 batteries named B1 through B12 with default settings.");
  const [loading, setLoading] = useState(false);

  async function handleBulkGenerate() {
    if (!description.trim()) return;
    setLoading(true);
    try {
      const generated = await generateBatteriesFromDescription({ description });
      const batch = writeBatch(db);
      
      generated.forEach(bat => {
        const ref = doc(db, "batteries", bat.id);
        batch.set(ref, {
          chargePercentage: bat.chargePercentage,
          internalResistance: bat.internalResistance,
          status: bat.status,
          lastUsedMatchNumber: 0,
          timestamp: new Date().toISOString()
        });
      });

      await batch.commit();
      toast({ title: "Batteries Generated", description: `Added ${generated.length} entries.` });
    } catch (err) {
      toast({ variant: "destructive", title: "Generation Failed" });
    } finally {
      setLoading(false);
    }
  }

  async function deleteBattery(id: string) {
    if (!confirm(`Delete ${id}?`)) return;
    try {
      await deleteDoc(doc(db, "batteries", id));
      toast({ title: "Deleted" });
    } catch (err) {
      toast({ variant: "destructive", title: "Delete Failed" });
    }
  }

  async function clearAll() {
    if (!confirm("WIPE ALL BATTERIES? This cannot be undone.")) return;
    setLoading(true);
    try {
      const q = query(collection(db, "batteries"));
      const snap = await getDocs(q);
      const batch = writeBatch(db);
      snap.docs.forEach(d => batch.delete(d.ref));
      await batch.commit();
      toast({ title: "Inventory Cleared" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="p-6 flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.push('/')}>
          <ChevronLeft className="w-7 h-7" />
        </Button>
        <h1 className="text-2xl font-black">ADMIN TOOLS</h1>
      </header>

      <main className="p-6 space-y-8 flex-1">
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Wand2 className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold uppercase tracking-widest text-primary">Smart Setup</h2>
          </div>
          <Card className="bg-white/5 border-primary/20">
            <CardContent className="p-4 space-y-4">
              <p className="text-xs text-muted-foreground">Describe your battery batch and the AI will create them instantly.</p>
              <Textarea 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="bg-background min-h-[100px] border-white/10"
                placeholder="e.g. Generate B1 to B20..."
              />
              <Button 
                onClick={handleBulkGenerate} 
                className="w-full bg-primary" 
                disabled={loading}
              >
                {loading ? <Loader2 className="animate-spin mr-2" /> : <Plus className="mr-2" />}
                Generate Batch
              </Button>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-destructive" />
              <h2 className="text-lg font-bold uppercase tracking-widest text-destructive">Inventory Management</h2>
            </div>
            <Button variant="outline" size="sm" onClick={clearAll} className="text-destructive border-destructive/20 hover:bg-destructive/10">Wipe All</Button>
          </div>
          
          <div className="grid grid-cols-1 gap-2">
            {batteries.map(bat => (
              <div key={bat.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/5">
                <span className="font-bold text-white">{bat.id}</span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-white/20 hover:text-destructive"
                  onClick={() => deleteBattery(bat.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            {batteries.length === 0 && <p className="text-center py-10 text-muted-foreground italic text-sm">No items in database</p>}
          </div>
        </section>
      </main>
    </div>
  );
}