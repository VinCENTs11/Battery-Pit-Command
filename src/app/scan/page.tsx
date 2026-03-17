"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ChevronLeft, QrCode, Search, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function ScanPage() {
  const router = useRouter();
  const [manualId, setManualId] = useState("");

  const handleScan = (id: string) => {
    if (id.trim()) {
      router.push(`/battery/${id.toUpperCase().trim()}`);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 text-center">
      <header className="absolute top-0 left-0 p-6">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ChevronLeft className="w-7 h-7" />
        </Button>
      </header>

      <div className="relative w-64 h-64 mb-12">
        {/* Animated Scanner Frame */}
        <div className="absolute inset-0 border-4 border-accent rounded-3xl opacity-50"></div>
        <div className="absolute inset-2 border border-white/20 rounded-2xl flex items-center justify-center">
          <QrCode className="w-20 h-20 text-white/10" />
        </div>
        <div className="absolute top-0 left-0 w-full h-1 bg-accent/80 shadow-[0_0_15px_rgba(77,125,255,0.8)] animate-[scan_2s_ease-in-out_infinite]"></div>
      </div>

      <style jsx>{`
        @keyframes scan {
          0%, 100% { top: 0%; }
          50% { top: 100%; }
        }
      `}</style>

      <div className="space-y-6 w-full max-w-xs">
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-white">READY TO SCAN</h2>
          <p className="text-sm text-muted-foreground">Align QR code within the frame</p>
        </div>

        <div className="pt-8 space-y-4">
          <div className="flex items-center gap-2">
            <div className="h-px flex-1 bg-white/10"></div>
            <span className="text-[10px] font-black text-white/30 tracking-widest uppercase">OR MANUAL ENTRY</span>
            <div className="h-px flex-1 bg-white/10"></div>
          </div>

          <div className="flex gap-2">
            <Input 
              value={manualId} 
              onChange={(e) => setManualId(e.target.value)}
              placeholder="Enter Battery ID" 
              className="bg-white/5 border-white/10"
              onKeyDown={(e) => e.key === 'Enter' && handleScan(manualId)}
            />
            <Button size="icon" onClick={() => handleScan(manualId)} className="bg-accent">
              <Search className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}