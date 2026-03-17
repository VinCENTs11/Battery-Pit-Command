"use client";

import { useState, useEffect } from 'react';
import { recommendBestBattery, type RecommendBestBatteryOutput, type Battery } from '@/ai/flows/recommend-best-battery';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export function RecommendationView({ batteries, pitId }: { batteries: Battery[], pitId: string }) {
  const [recommendation, setRecommendation] = useState<RecommendBestBatteryOutput | null>(null);
  const [loading, setLoading] = useState(false);

  async function getRecommendation() {
    if (!batteries || batteries.length === 0) return;
    setLoading(true);
    try {
      const result = await recommendBestBattery({ batteries });
      setRecommendation(result);
    } catch (err) {
      console.error("Failed to fetch recommendation:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    getRecommendation();
  }, [batteries.length]);

  if (!batteries || batteries.length === 0) return null;

  return (
    <Card className="border-primary/30 bg-primary/5 overflow-hidden shadow-lg backdrop-blur-md">
      <CardContent className="p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-primary/20 rounded-full">
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <h3 className="text-[10px] font-black uppercase tracking-widest text-primary">Best Match Choice</h3>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={getRecommendation}
            disabled={loading}
            className="h-8 text-[10px] font-black uppercase tracking-widest text-primary hover:bg-primary/10"
          >
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : "Recalculate"}
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center gap-3 py-2">
            <div className="w-10 h-10 rounded-lg bg-white/5 animate-pulse" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/3 bg-white/5 rounded animate-pulse" />
              <div className="h-3 w-3/4 bg-white/5 rounded animate-pulse" />
            </div>
          </div>
        ) : recommendation && recommendation.id !== 'N/A' ? (
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1">
              <div className="text-2xl font-black text-white">{recommendation.id}</div>
              <p className="text-xs text-muted-foreground leading-relaxed mt-1 italic font-medium">
                "{recommendation.reason}"
              </p>
            </div>
            <Link href={`/pit/${pitId}/battery/${recommendation.id}`}>
              <Button size="icon" className="rounded-2xl w-12 h-12 bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20">
                <ArrowRight className="w-6 h-6" />
              </Button>
            </Link>
          </div>
        ) : (
          <p className="text-[10px] text-muted-foreground italic font-black uppercase tracking-widest py-2">No batteries ready for competition.</p>
        )}
      </CardContent>
    </Card>
  );
}
