"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth, useFirestore, useUser } from "@/firebase";
import { signInAnonymously } from "firebase/auth";
import { collection, query, where, getDocs, doc, updateDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { PlaceHolderImages } from "@/lib/placeholder-images";

export default function EntryPage() {
  const router = useRouter();
  const { toast } = useToast();
  const auth = useAuth();
  const db = useFirestore();
  const { user, isUserLoading } = useUser();
  const [accessCode, setAccessCode] = useState("");
  const [loading, setLoading] = useState(false);

  const teamLogo = PlaceHolderImages.find(img => img.id === 'team-logo');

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
        
        await updateDoc(doc(db, "pits", pitId), {
          [`members.${user.uid}`]: true,
          updatedAt: serverTimestamp()
        });
        
        toast({ title: "Connected", description: "Joining pit server..." });
        router.push(`/pit/${pitId}`);
      }
    } catch (err) {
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
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-b from-background to-primary/20">
      <div className="flex flex-col items-center gap-4 mb-10 text-center">
        {teamLogo && (
          <div className="relative w-64 h-64 rounded-[3rem] overflow-hidden shadow-2xl border-4 border-primary/20 bg-white">
            <Image 
              src={teamLogo.imageUrl} 
              alt={teamLogo.description} 
              fill 
              className="object-contain p-2"
              data-ai-hint={teamLogo.imageHint}
            />
          </div>
        )}
        <div className="space-y-1">
          <h1 className="text-5xl font-black tracking-tighter text-white">SPARTATRONIKS</h1>
          <p className="text-primary-foreground bg-primary px-6 py-1 inline-block rounded-full font-black tracking-[0.2em] text-3xl">
            3512
          </p>
        </div>
        <p className="text-muted-foreground font-black max-w-xs mt-2 uppercase tracking-[0.3em] text-[10px]">
          Official Pit Management System
        </p>
      </div>

      <div className="w-full max-w-sm space-y-4">
        <Card className="border-none shadow-2xl bg-card/80 backdrop-blur-md rounded-[2.5rem]">
          <CardHeader className="pb-2">
            <CardTitle className="text-xl font-black uppercase tracking-tight">Access Terminal</CardTitle>
            <CardDescription className="text-[10px] font-black uppercase tracking-widest opacity-60">Enter server access code</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input 
              placeholder="CODE" 
              className="text-center text-3xl font-black tracking-[0.2em] uppercase h-16 bg-background/50 border-white/5 rounded-2xl"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            />
            <Button className="w-full h-16 text-xl font-black uppercase tracking-widest rounded-3xl shadow-xl shadow-primary/20" onClick={handleJoin} disabled={loading}>
              {loading ? <Loader2 className="animate-spin" /> : "Authorize Link"}
            </Button>
          </CardContent>
        </Card>

        <div className="flex items-center gap-4 px-6 py-2">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[10px] font-black text-white/20 tracking-[0.4em] uppercase whitespace-nowrap">Initial Boot</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <Button 
          variant="outline" 
          className="w-full h-14 border-primary/40 bg-primary/5 hover:bg-primary/10 text-primary-foreground font-black uppercase tracking-widest rounded-2xl" 
          onClick={handleCreate} 
          disabled={loading}
        >
          Initialize New Pit
        </Button>
      </div>

      <footer className="mt-12 text-center">
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/40">
          Vincent Sanchez Team 3512 Electrical Sub team - Battery Pit Command
        </p>
      </footer>
    </div>
  );
}
