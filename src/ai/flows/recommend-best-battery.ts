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
  id: z.string().describe('Unique identifier for the battery (e.g., "B1").'),
  chargePercentage: z.number().min(0).max(100).describe('Current charge level of the battery (0-100%).'),
  internalResistance: z.number().min(0).describe('Internal resistance of the battery in milliohms (mΩ). Lower is better.'),
  status: z.enum(['READY', 'CHARGING', 'USED', 'COOLING']).describe('Current status of the battery.'),
  lastUsedMatchNumber: z.number().min(0).describe('The last match number the battery was used in. 0 if never used, higher number indicates more recent use.'),
});
export type Battery = z.infer<typeof BatterySchema>;

const RecommendBestBatteryInputSchema = z.object({
  batteries: z.array(BatterySchema).describe('A list of all available batteries with their current stats.'),
});
export type RecommendBestBatteryInput = z.infer<typeof RecommendBestBatteryInputSchema>;

const RecommendedBatteryOutputSchema = z.object({
  id: z.string().describe('The ID of the recommended battery.'),
  reason: z.string().describe('A brief explanation for why this battery was recommended.'),
});
export type RecommendBestBatteryOutput = z.infer<typeof RecommendedBatteryOutputSchema>;

export async function recommendBestBattery(input: RecommendBestBatteryInput): Promise<RecommendBestBatteryOutput> {
  return recommendBestBatteryFlow(input);
}

const bestBatteryPrompt = ai.definePrompt({
  name: 'bestBatteryPrompt',
  input: { schema: z.object({ bestBattery: BatterySchema }) }, // Only pass the best battery identified by the flow
  output: { schema: RecommendedBatteryOutputSchema },
  prompt: `You are an expert pit crew assistant. Your task is to explain why a specific battery has been recommended as the best choice for the next match, based on provided criteria.

The recommended battery is:
- ID: {{{bestBattery.id}}}
- Charge Percentage: {{{bestBattery.chargePercentage}}}%
- Internal Resistance: {{{bestBattery.internalResistance}}} mΩ
- Status: {{{bestBattery.status}}}
- Last Used Match: {{{bestBattery.lastUsedMatchNumber}}}

Explain concisely why this battery is the best choice for the next match, considering the following priorities:
1.  Highest charge percentage.
2.  Lowest internal resistance.
3.  Batteries that are cooling or recently used (status 'COOLING' or 'USED') were automatically excluded from consideration.

Your explanation should be helpful for a pit crew member to quickly understand the recommendation.
`,
});

const recommendBestBatteryFlow = ai.defineFlow(
  {
    name: 'recommendBestBatteryFlow',
    inputSchema: RecommendBestBatteryInputSchema,
    outputSchema: RecommendedBatteryOutputSchema,
  },
  async (input) => {
    const { batteries } = input;

    // 1. Filter out cooling or recently used batteries
    const availableBatteries = batteries.filter(battery =>
      battery.status !== 'COOLING' && battery.status !== 'USED'
    );

    if (availableBatteries.length === 0) {
      // If no suitable batteries are found, return a default or error.
      return {
        id: 'N/A',
        reason: 'No suitable batteries are currently available. All batteries are either cooling, recently used, or in an unsuitable state.',
      };
    }

    // 2. Sort the remaining batteries based on criteria
    // Priority: Highest charge percentage, then lowest internal resistance
    availableBatteries.sort((a, b) => {
      // Primary sort: chargePercentage (descending)
      if (b.chargePercentage !== a.chargePercentage) {
        return b.chargePercentage - a.chargePercentage;
      }
      // Secondary sort: internalResistance (ascending)
      return a.internalResistance - b.internalResistance;
    });

    const bestBattery = availableBatteries[0];

    // 3. Use the LLM to generate a reason for the recommendation
    const { output } = await bestBatteryPrompt({ bestBattery });
    return output!;
  }
);
