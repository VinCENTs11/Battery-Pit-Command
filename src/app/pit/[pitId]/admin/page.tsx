"use client";

import { use } from "react";
import { collection, doc, deleteDoc, query, orderBy } from "firebase/firestore";
import { useFirestore, useCollection, useMemoFirebase, useUser } from "@/firebase";
import { Button } from "@/components/ui/button";
import { ChevronLeft, Trash2, Database, AlertTriangle, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function AdminPage({ params }: { params: Promise<{ pitId: string }> }) {
  const { pitId } = use(params);
  const router = useRouter();
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  
  const batteriesQuery = useMemoFirebase(() => 
    query(collection(doc(db, "pits", pitId), "batteries"), orderBy("label", "asc")), 
    [pitId, db]
  );
  const { data: batteries } = useCollection(batteriesQuery);

  async function deleteBattery(id: string, label: string) {
    if (!confirm(`Permanently remove battery "${label || id}"?`)) return;
    try {
      await deleteDoc(doc(db, "pits", pitId, "batteries", id));
      toast({ title: "Battery Removed", description: `"${label}" was deleted.` });
    } catch (err) {
      toast({ variant: "destructive", title: "Delete Failed" });
    }
  }

  async function handleDeletePit() {
    try {
      await deleteDoc(doc(db, "pits", pitId));
      toast({ title: "Pit Deleted", description: "All pit data has been removed." });
      router.push('/');
    } catch (err) {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete pit. Permissions required." });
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
                  onClick={() => deleteBattery(bat.id, bat.label)}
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

        <section className="p-6 border border-white/5 rounded-2xl bg-white/5 space-y-4">
          <div className="space-y-2">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-white/40">Team Access</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              New members can join using your pit's access code from the main landing page. All members have permission to update battery statuses.
            </p>
          </div>

          <div className="pt-4 border-t border-white/5">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="w-full font-black uppercase tracking-widest h-12 rounded-xl">
                  <AlertTriangle className="mr-2 w-4 h-4" /> Delete Pit Server
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="bg-card border-white/10 rounded-3xl">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-xl font-black uppercase tracking-tight">Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription className="text-muted-foreground text-sm">
                    This will permanently delete the pit server and all its battery data. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-xl font-bold">Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeletePit} className="bg-destructive hover:bg-destructive/90 rounded-xl font-black uppercase tracking-widest">
                    Delete Server
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </section>
      </main>
    </div>
  );
}
