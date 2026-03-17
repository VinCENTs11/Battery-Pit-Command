'use server';
/**
 * @fileOverview This file implements the Genkit flow for recommending the best battery for the next match.
 *
 * - recommendBestBattery - A function that recommends the best battery based on various criteria.
 * - RecommendBestBatteryInput - The input type for the recommendBestBattery function.
 * - RecommendBestBatteryOutput - The return type for the recommendBestBattery function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Input schema for a single battery
const BatterySchema = z.object({
  id: z.string().describe('Unique identifier for the battery.'),
  chargePercentage: z.number().min(0).max(130).describe('Current charge level (up to 130%).'),
  internalResistance: z.number().min(0).describe('Internal resistance in milliohms (mΩ). Lower is better.'),
  status: z.enum(['READY', 'CHARGING', 'USED', 'LOW']).describe('Current status of the battery.'),
  lastUsedMatchNumber: z.union([z.number(), z.string()]).describe('Last match used.'),
});
export type Battery = z.infer<typeof BatterySchema>;

const RecommendBestBatteryInputSchema = z.object({
  batteries: z.array(BatterySchema).describe('A list of all available batteries.'),
});
export type RecommendBestBatteryInput = z.infer<typeof RecommendBestBatteryInputSchema>;

const RecommendBestBatteryOutputSchema = z.object({
  id: z.string().describe('The ID of the recommended battery.'),
  reason: z.string().describe('A brief explanation for why this battery was recommended.'),
});
export type RecommendBestBatteryOutput = z.infer<typeof RecommendBestBatteryOutputSchema>;

export async function recommendBestBattery(input: RecommendBestBatteryInput): Promise<RecommendBestBatteryOutput> {
  return recommendBestBatteryFlow(input);
}

const bestBatteryPrompt = ai.definePrompt({
  name: 'bestBatteryPrompt',
  input: { schema: z.object({ bestBattery: BatterySchema }) },
  output: { schema: RecommendBestBatteryOutputSchema },
  prompt: `You are an expert pit crew assistant for Spartatroniks 3512. Explain why this battery is the optimal choice for the next match.

The recommended battery is:
- ID: {{{bestBattery.id}}}
- Charge Percentage: {{{bestBattery.chargePercentage}}}% (Max 130%)
- Internal Resistance: {{{bestBattery.internalResistance}}} mΩ
- Status: {{{bestBattery.status}}}

Highlight that we prioritize LOW internal resistance and HIGH charge (up to 130%). Be concise and encouraging for the pit crew.
`,
});

const recommendBestBatteryFlow = ai.defineFlow(
  {
    name: 'recommendBestBatteryFlow',
    inputSchema: RecommendBestBatteryInputSchema,
    outputSchema: RecommendBestBatteryOutputSchema,
  },
  async (input) => {
    const { batteries } = input;

    // Filter for READY batteries only
    const availableBatteries = batteries.filter(battery =>
      battery.status === 'READY'
    );

    if (availableBatteries.length === 0) {
      return {
        id: 'N/A',
        reason: 'No batteries are currently marked as READY. Check the charging queue.',
      };
    }

    // Sort criteria for Spartatroniks:
    // 1. Lowest Internal Resistance (Highest performance)
    // 2. Highest Charge (Up to 130%)
    availableBatteries.sort((a, b) => {
      // Primary: Internal Resistance (ascending)
      if (a.internalResistance !== b.internalResistance) {
        return a.internalResistance - b.internalResistance;
      }
      // Secondary: Charge (descending)
      return b.chargePercentage - a.chargePercentage;
    });

    const bestBattery = availableBatteries[0];

    const { output } = await bestBatteryPrompt({ bestBattery });
    return output!;
  }
);
