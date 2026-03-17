
"use client";

import { use, useState, useEffect, useMemo, useRef } from "react";
import { doc, updateDoc, onSnapshot, collection, addDoc, query, orderBy, limit, deleteDoc } from "firebase/firestore";
import { useFirestore, useUser, useCollection, useMemoFirebase } from "@/firebase";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { StatusBadge, type StatusType } from "@/components/status-badge";
import { ChevronLeft, Zap, Check, RefreshCw, AlertCircle, Loader2, Save, History, Edit3, QrCode as QrIcon, X, Trash2, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { QRCodeSVG } from "qrcode.react";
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

export default function BatteryPage({ params }: { params: Promise<{ pitId: string, batteryId: string }> }) {
  const router = useRouter();
  const { pitId, batteryId } = use(params);
  const { toast } = useToast();
  const db = useFirestore();
  const { user } = useUser();
  
  const qrRef = useRef<SVGSVGElement>(null);
  const [battery, setBattery] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [editing, setEditing] = useState(false);

  // Form states for editing
  const [editLabel, setEditLabel] = useState("");
  const [editCharge, setEditCharge] = useState(100);
  const [editResistance, setEditResistance] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editMatch, setEditMatch] = useState("");

  // History query
  const historyQuery = useMemoFirebase(() => 
    query(collection(db, "pits", pitId, "batteries", batteryId, "history"), orderBy("timestamp", "desc"), limit(20)),
    [pitId, batteryId, db]
  );
  const { data: history } = useCollection(historyQuery);

  useEffect(() => {
    const batteryRef = doc(db, "pits", pitId, "batteries", batteryId);
    const unsub = onSnapshot(batteryRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setBattery({ ...data, id: snap.id });
        setEditLabel(data.label || "");
        setEditCharge(data.chargePercentage || 0);
        setEditResistance(data.internalResistance?.toString() || "");
        setEditNotes(data.notes || "");
        setEditMatch(data.lastUsedMatchNumber || "0");
      }
      setLoading(false);
    });
    return () => unsub();
  }, [db, pitId, batteryId]);

  const qrUrl = useMemo(() => {
    if (typeof window === 'undefined') return "";
    return `${window.location.origin}/pit/${pitId}/battery/${batteryId}`;
  }, [pitId, batteryId]);

  const downloadQRCode = () => {
    const svg = qrRef.current;
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL("image/png");
      const downloadLink = document.createElement("a");
      downloadLink.download = `QR-${battery.label || batteryId}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
      toast({ title: "QR Code Exported", description: "Image saved to your device gallery." });
    };

    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  async function logHistory(status: string, charge: number, notes: string = "") {
    try {
      await addDoc(collection(db, "pits", pitId, "batteries", batteryId, "history"), {
        status,
        charge,
        timestamp: new Date().toISOString(),
        notes
      });
    } catch (e) {
      console.error("History logging failed", e);
    }
  }

  async function updateStatus(newStatus: StatusType) {
    if (!battery) return;
    setUpdating(true);
    try {
      const data: any = { 
        status: newStatus, 
        lastStatusChangeAt: new Date().toISOString() 
      };
      
      if (newStatus === 'READY') {
        data.chargePercentage = 100;
        data.lastFullAt = new Date().toISOString();
      }

      const batteryRef = doc(db, "pits", pitId, "batteries", batteryId);
      await updateDoc(batteryRef, data);
      await logHistory(newStatus, data.chargePercentage || battery.chargePercentage);
      
      toast({ title: "Status Updated", description: `${battery.label} is now ${newStatus}` });
    } catch (err) {
      toast({ variant: "destructive", title: "Update Failed" });
    } finally {
      setUpdating(false);
    }
  }

  async function handleSave() {
    if (!battery) return;
    setUpdating(true);
    try {
      const chargeVal = Math.min(130, Math.max(0, editCharge));
      const batteryRef = doc(db, "pits", pitId, "batteries", batteryId);
      
      const updateData: any = {
        label: editLabel,
        chargePercentage: chargeVal,
        internalResistance: parseFloat(editResistance) || 0,
        notes: editNotes,
        lastUsedMatchNumber: editMatch,
        lastReadingAt: new Date().toISOString()
      };

      if (chargeVal >= 100 && battery.chargePercentage < 100) {
        updateData.lastFullAt = new Date().toISOString();
      }

      await updateDoc(batteryRef, updateData);
      await logHistory(battery.status, chargeVal, "Manual parameter update");
      
      setEditing(false);
      toast({ title: "Battery Updated" });
    } catch (err) {
      toast({ variant: "destructive", title: "Save Failed" });
    } finally {
      setUpdating(false);
    }
  }

  async function handleDelete() {
    if (!battery) return;
    try {
      await deleteDoc(doc(db, "pits", pitId, "batteries", batteryId));
      toast({ title: "Battery Deleted", description: "Entry permanently removed from pit." });
      router.push(`/pit/${pitId}`);
    } catch (err) {
      toast({ variant: "destructive", title: "Delete Failed", description: "Only creators or owners can delete items." });
    }
  }

  if (loading) return (
    <div className="h-screen flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  if (!battery) return (
    <div className="h-screen flex flex-col items-center justify-center px-10 text-center gap-4">
      <AlertCircle className="w-12 h-12 text-destructive" />
      <h2 className="text-xl font-bold">Battery Not Found</h2>
      <Button onClick={() => router.push(`/pit/${pitId}`)}>Return to Dashboard</Button>
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <header className="p-6 flex items-center justify-between sticky top-0 bg-background/80 backdrop-blur-md z-10">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ChevronLeft className="w-7 h-7" />
        </Button>
        <h1 className="text-2xl font-black text-white">{battery.label}</h1>
        <Button 
          variant={editing ? "default" : "secondary"}
          size="sm"
          onClick={() => setEditing(!editing)}
          className={`font-black uppercase tracking-widest px-4 h-9 rounded-xl ${editing ? 'bg-primary' : 'bg-white/10'}`}
        >
          {editing ? <><X className="mr-2 w-4 h-4" /> Cancel</> : <><Edit3 className="mr-2 w-4 h-4" /> Edit</>}
        </Button>
      </header>

      <main className="px-6 pb-24 space-y-8 max-w-2xl mx-auto w-full">
        {/* Main Dashboard Info */}
        {!editing && (
          <Card className="bg-card/30 border-none shadow-2xl backdrop-blur-xl">
            <CardContent className="p-8 space-y-8">
              <div className="flex flex-col items-center text-center gap-4">
                <div className={`p-8 rounded-[2.5rem] bg-white/5 border-2 transition-all ${
                  battery.status === 'READY' ? 'border-status-ready shadow-[0_0_40px_rgba(34,197,94,0.15)]' : 
                  battery.status === 'CHARGING' ? 'border-status-charging shadow-[0_0_40px_rgba(234,179,8,0.15)]' : 
                  battery.status === 'USED' ? 'border-status-used shadow-[0_0_40px_rgba(239,68,68,0.15)]' : 'border-red-900 shadow-[0_0_40px_rgba(153,27,27,0.15)]'
                }`}>
                  <Zap className={`w-16 h-16 ${
                     battery.status === 'READY' ? 'text-status-ready' : 
                     battery.status === 'CHARGING' ? 'text-status-charging' : 
                     battery.status === 'USED' ? 'text-status-used' : 'text-red-500'
                  }`} />
                </div>
                <div className="space-y-2">
                  <StatusBadge status={battery.status as any} className="text-sm px-6 py-1.5" />
                  <div className="text-7xl font-black tracking-tighter">{battery.chargePercentage}%</div>
                  <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted-foreground">
                    Last Full: {battery.lastFullAt ? new Date(battery.lastFullAt).toLocaleString() : 'Never'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 py-6 border-y border-white/5">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Internal Resistance</span>
                  <div className="text-2xl font-bold text-accent">{battery.internalResistance} mΩ</div>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Match Tracking</span>
                  <div className="text-2xl font-bold text-white">#{battery.lastUsedMatchNumber || "0"}</div>
                </div>
              </div>

              {battery.notes && (
                <div className="bg-white/5 p-4 rounded-2xl italic text-sm text-white/70 border border-white/5">
                  "{battery.notes}"
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {editing ? (
          <Card className="bg-white/5 border-primary/20 shadow-xl rounded-[2rem]">
            <CardHeader>
              <CardTitle className="text-xl font-black uppercase tracking-tight">Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Display Name / Label</label>
                <Input value={editLabel} onChange={(e) => setEditLabel(e.target.value)} className="bg-background h-12 rounded-xl text-lg font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Charge % (Max 130)</label>
                  <Input type="number" max={130} value={editCharge} onChange={(e) => setEditCharge(parseInt(e.target.value) || 0)} className="bg-background h-12 rounded-xl text-lg font-bold" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Resistance (mΩ)</label>
                  <Input type="number" step="0.01" value={editResistance} onChange={(e) => setEditResistance(e.target.value)} className="bg-background h-12 rounded-xl text-lg font-bold" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Match Counter</label>
                <Input value={editMatch} onChange={(e) => setEditMatch(e.target.value)} className="bg-background h-12 rounded-xl text-lg font-bold" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Notes</label>
                <Textarea value={editNotes} onChange={(e) => setEditNotes(e.target.value)} className="bg-background min-h-[120px] rounded-xl text-sm" placeholder="Technical notes..." />
              </div>
              
              <div className="flex flex-col gap-3">
                <Button onClick={handleSave} className="w-full bg-primary font-black uppercase tracking-widest h-14 rounded-2xl">
                  <Save className="mr-2" /> Save Changes
                </Button>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" className="w-full text-destructive hover:bg-destructive/10 font-black uppercase tracking-widest h-14 rounded-2xl">
                      <Trash2 className="mr-2 w-4 h-4" /> Delete Battery
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent className="bg-card border-white/10 rounded-3xl">
                    <AlertDialogHeader>
                      <AlertDialogTitle className="font-black uppercase">Permanent Deletion</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will remove the battery and all service history. This action is irreversible.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel className="rounded-xl font-bold">Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90 rounded-xl font-black uppercase">
                        Confirm Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <Button disabled={updating} onClick={() => updateStatus('READY')} className="h-28 flex-col gap-2 bg-status-ready hover:bg-status-ready/90 rounded-3xl">
              <Check className="w-8 h-8" />
              <span className="font-black uppercase text-[10px] tracking-widest">Mark Ready</span>
            </Button>
            <Button disabled={updating} onClick={() => updateStatus('CHARGING')} className="h-28 flex-col gap-2 bg-status-charging text-black hover:bg-status-charging/90 rounded-3xl">
              <RefreshCw className="w-8 h-8" />
              <span className="font-black uppercase text-[10px] tracking-widest">Start Charge</span>
            </Button>
            <Button disabled={updating} onClick={() => updateStatus('USED')} className="h-28 flex-col gap-2 bg-status-used hover:bg-status-used/90 rounded-3xl">
              <Zap className="w-8 h-8" />
              <span className="font-black uppercase text-[10px] tracking-widest">Mark Used</span>
            </Button>
            <Button disabled={updating} onClick={() => updateStatus('LOW')} className="h-28 flex-col gap-2 bg-red-900 hover:bg-red-800 rounded-3xl">
              <AlertCircle className="w-8 h-8" />
              <span className="font-black uppercase text-[10px] tracking-widest">Flag Low</span>
            </Button>
          </div>
        )}

        {/* History Section */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-black uppercase tracking-tight">Service History</h2>
          </div>
          <div className="space-y-3">
            {history?.map((entry: any) => (
              <div key={entry.id} className="p-6 bg-white/5 rounded-3xl border border-white/5 flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <div className="text-5xl font-black text-white">{entry.charge}%</div>
                  <StatusBadge status={entry.status as any} className="px-4 py-1" />
                </div>
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  {new Date(entry.timestamp).toLocaleString()}
                </p>
                {entry.notes && <p className="text-sm text-white/50 border-t border-white/5 pt-2 mt-1">{entry.notes}</p>}
              </div>
            ))}
            {(!history || history.length === 0) && (
              <p className="text-center py-10 text-muted-foreground font-black text-[10px] uppercase tracking-widest">No history recorded</p>
            )}
          </div>
        </div>

        {/* QR Code Section */}
        <Card className="bg-white/5 border-none rounded-[2rem] overflow-hidden">
          <CardContent className="p-8 flex flex-col items-center text-center gap-6">
            <div className="p-4 bg-white rounded-3xl shadow-xl">
              <QRCodeSVG ref={qrRef} value={qrUrl} size={180} level="H" includeMargin={true} />
            </div>
            <div className="space-y-4 w-full">
              <div className="space-y-1">
                <h3 className="text-lg font-black uppercase tracking-tight">QR Asset Link</h3>
                <p className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.2em]">
                  Linked ID: <span className="text-primary">{batteryId}</span>
                </p>
              </div>
              <Button onClick={downloadQRCode} variant="outline" className="w-full rounded-2xl border-white/10 hover:bg-white/5 font-black uppercase tracking-widest h-12">
                <Download className="mr-2 w-4 h-4" /> Save to Gallery
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
