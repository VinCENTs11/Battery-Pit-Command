
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth, useFirestore, useUser } from "@/firebase";
import { signInAnonymously } from "firebase/auth";
import { collection, query, where, getDocs, doc, updateDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { Loader2, Plus, LogIn, Battery as BatteryIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function EntryPage() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const [accessCode, setAccessCode] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isUserLoading && !user) {
      signInAnonymously(auth);
    }
  }, [user, isUserLoading, auth]);

  async function handleJoin() {
    const cleanedCode = accessCode.trim().toUpperCase();
    if (!cleanedCode || !user) return;
    setLoading(true);
    try {
      const q = query(collection(db, "pits"), where("accessCode", "==", cleanedCode));
      const snap = await getDocs(q);
      
      if (snap.empty) {
        toast({ 
          variant: "destructive", 
          title: "Pit Not Found", 
          description: "Check your access code and try again." 
        });
      } else {
        const pitDoc = snap.docs[0];
        const pitId = pitDoc.id;
        const pitData = pitDoc.data();
        
        // Ensure user is in the members map to satisfy subcollection rules
        if (!pitData.members || !pitData.members[user.uid]) {
          await updateDoc(doc(db, "pits", pitId), {
            [`members.${user.uid}`]: true,
            updatedAt: serverTimestamp(),
            // Explicitly include accessCode to satisfy security rule equality check
            accessCode: pitData.accessCode 
          });
        }
        
        toast({ title: "Connected", description: "Joining pit server..." });
        router.push(`/pit/${pitId}`);
      }
    } catch (err) {
      console.error("Join error:", err);
      toast({ 
        variant: "destructive", 
        title: "Access Denied", 
        description: "Could not join this pit. Please verify the code." 
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate() {
    if (!user) return;
    setLoading(true);
    try {
      const pitId = Math.random().toString(36).substring(2, 9);
      const generatedCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      
      await setDoc(doc(db, "pits", pitId), {
        id: pitId,
        name: "Spartatroniks 3512 Pit",
        accessCode: generatedCode,
        ownerId: user.uid,
        members: { [user.uid]: true },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      toast({ title: "Pit Created", description: `Your access code is: ${generatedCode}` });
      router.push(`/pit/${pitId}`);
    } catch (err) {
      console.error("Creation error:", err);
      toast({ 
        variant: "destructive", 
        title: "Creation Failed", 
        description: "Please try again." 
      });
    } finally {
      setLoading(false);
    }
  }

  if (isUserLoading) return (
    <div className="h-screen flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-b from-background to-card/20">
      <div className="flex flex-col items-center gap-4 mb-12 text-center">
        <div className="p-4 rounded-3xl bg-primary shadow-2xl shadow-primary/20">
          <BatteryIcon className="w-12 h-12 text-white" />
        </div>
        <div>
          <h1 className="text-4xl font-black tracking-tighter">SPARTATRONIKS</h1>
          <p className="text-primary font-black tracking-widest text-xl">3512</p>
        </div>
        <p className="text-muted-foreground font-medium max-w-xs mt-2">
          Collaborative battery management for robotics teams.
        </p>
      </div>

      <div className="w-full max-w-sm space-y-4">
        <Card className="border-none shadow-xl bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-xl font-bold">Join a Pit</CardTitle>
            <CardDescription>Enter the access code shared by your team.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input 
              placeholder="e.g. AB1234" 
              className="text-center text-2xl font-black tracking-widest uppercase h-14"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            />
            <Button className="w-full h-12 text-lg font-bold" onClick={handleJoin} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : <LogIn className="mr-2" />}
              Join Server
            </Button>
          </CardContent>
        </Card>

        <div className="flex items-center gap-4 px-2">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[10px] font-black text-white/30 tracking-widest uppercase">OR START NEW</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <Button variant="outline" className="w-full h-12 border-primary/20 hover:bg-primary/5" onClick={handleCreate} disabled={loading}>
          <Plus className="mr-2" />
          Create New Pit
        </Button>
      </div>
    </div>
  );
}
