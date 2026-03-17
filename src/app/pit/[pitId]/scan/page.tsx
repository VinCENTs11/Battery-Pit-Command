"use client";

import { use, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChevronLeft, QrCode, Search, AlertCircle, Camera } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

export default function ScanPage({ params }: { params: Promise<{ pitId: string }> }) {
  const { pitId } = use(params);
  const router = useRouter();
  const { toast } = useToast();
  const [manualId, setManualId] = useState("");
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: 'Camera Access Denied',
          description: 'Please enable camera permissions in your browser settings to scan QR codes.',
        });
      }
    };

    getCameraPermission();

    return () => {
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
    };
  }, [toast]);

  const handleScan = (id: string) => {
    if (id.trim()) {
      router.push(`/pit/${pitId}/battery/${id.toUpperCase().trim()}`);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center p-6 text-center">
      <header className="w-full flex justify-between items-center py-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ChevronLeft className="w-7 h-7" />
        </Button>
        <span className="font-black text-xs tracking-widest text-white/50 uppercase">Scanner Active</span>
        <div className="w-10" />
      </header>

      <main className="flex-1 flex flex-col items-center justify-center w-full max-w-xs gap-8">
        <div className="relative w-full aspect-square max-w-[280px]">
          {/* Camera Feed */}
          <video 
            ref={videoRef} 
            className="w-full h-full object-cover rounded-[2rem] bg-white/5" 
            autoPlay 
            muted 
            playsInline
          />
          
          {/* Animated Scanner UI */}
          <div className="absolute inset-0 border-4 border-accent rounded-[2rem] opacity-50 pointer-events-none"></div>
          <div className="absolute inset-4 border border-white/10 rounded-[1.5rem] flex items-center justify-center pointer-events-none">
            {!hasCameraPermission && <Camera className="w-16 h-16 text-white/5" />}
          </div>
          
          {hasCameraPermission && (
            <div className="absolute top-0 left-0 w-full h-1 bg-accent/80 shadow-[0_0_15px_rgba(77,125,255,0.8)] animate-[scan_3s_ease-in-out_infinite]"></div>
          )}
        </div>

        {hasCameraPermission === false && (
          <Alert variant="destructive" className="bg-destructive/10 border-destructive/20 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Camera Required</AlertTitle>
            <AlertDescription className="text-xs">
              Manual entry enabled below. To use the scanner, grant camera access.
            </AlertDescription>
          </Alert>
        )}

        <div className="space-y-6 w-full">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-white tracking-tight uppercase">Scanning Pit</h2>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Point at battery QR Code</p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-white/10"></div>
              <span className="text-[10px] font-black text-white/20 tracking-[0.3em] uppercase">Manual ID</span>
              <div className="h-px flex-1 bg-white/10"></div>
            </div>

            <div className="flex gap-2">
              <Input 
                value={manualId} 
                onChange={(e) => setManualId(e.target.value)}
                placeholder="Enter Battery ID" 
                className="bg-white/5 border-white/10 h-12 text-center font-bold tracking-widest"
                onKeyDown={(e) => e.key === 'Enter' && handleScan(manualId)}
              />
              <Button size="icon" onClick={() => handleScan(manualId)} className="bg-accent h-12 w-12 rounded-xl">
                <Search className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </main>

      <style jsx>{`
        @keyframes scan {
          0%, 100% { top: 5%; }
          50% { top: 95%; }
        }
      `}</style>
    </div>
  );
}
