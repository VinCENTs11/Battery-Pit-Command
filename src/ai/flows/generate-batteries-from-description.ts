'use server';
/**
 * @fileOverview A Genkit flow for generating battery entries from a natural language description.
 *
 * - generateBatteriesFromDescription - A function that handles the battery generation process.
 * - GenerateBatteriesFromDescriptionInput - The input type for the generateBatteriesFromDescription function.
 * - GenerateBatteriesFromDescriptionOutput - The return type for the generateBatteriesFromDescription function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateBatteriesFromDescriptionInputSchema = z.object({
  description: z
    .string()
    .describe('A natural language description of the batteries to generate.'),
});
export type GenerateBatteriesFromDescriptionInput = z.infer<
  typeof GenerateBatteriesFromDescriptionInputSchema
>;

const BatteryOutputSchema = z.object({
  id: z.string().describe('The unique identifier for the battery.'),
  chargePercentage: z
    .number()
    .min(0)
    .max(100)
    .default(100)
    .describe('The current charge percentage of the battery.'),
  internalResistance: z
    .number()
    .min(0)
    .default(0.05)
    .describe('The internal resistance of the battery.'),
  status: z
    .enum(['READY', 'CHARGING', 'USED', 'COOLING'])
    .default('READY')
    .describe('The current status of the battery.'),
  lastUsedMatchNumber: z
    .string()
    .default('N/A')
    .describe('The match number when the battery was last used.'),
  timestamp: z
    .string()
    .datetime()
    .describe(
      'The ISO 8601 timestamp of the last update. This will be automatically set by the system if not provided.'
    ),
});

const GenerateBatteriesFromDescriptionOutputSchema = z.array(BatteryOutputSchema);
export type GenerateBatteriesFromDescriptionOutput = z.infer<
  typeof GenerateBatteriesFromDescriptionOutputSchema
>;

const prompt = ai.definePrompt({
  name: 'generateBatteriesFromDescriptionPrompt',
  input: {schema: GenerateBatteriesFromDescriptionInputSchema},
  output: {schema: GenerateBatteriesFromDescriptionOutputSchema},
  prompt: `You are an assistant that generates a list of battery objects based on a natural language description.
For each battery, you must generate the following fields:
- id (string): A unique identifier for the battery.
- chargePercentage (number): The current charge percentage, default to 100 if not specified.
- internalResistance (number): The internal resistance, default to 0.05 if not specified.
- status (string): The current status, choose from "READY", "CHARGING", "USED", "COOLING". Default to "READY" if not specified.
- lastUsedMatchNumber (string): The match number when the battery was last used, default to "N/A".
- timestamp (string): The ISO 8601 timestamp of the last update. This will be automatically set by the system at the time of generation, so you can omit it from your output.

Your output must be a JSON array of battery objects.

Example:
Description: "Generate 2 batteries named Alpha1 and Beta2"
Output:
[
  {
    "id": "Alpha1",
    "chargePercentage": 100,
    "internalResistance": 0.05,
    "status": "READY",
    "lastUsedMatchNumber": "N/A"
  },
  {
    "id": "Beta2",
    "chargePercentage": 100,
    "internalResistance": 0.05,
    "status": "READY",
    "lastUsedMatchNumber": "N/A"
  }
]

Description: "Generate 3 batteries: B1, B2, B3. B1 is at 80% charge, B2 is charging."
Output:
[
  {
    "id": "B1",
    "chargePercentage": 80,
    "internalResistance": 0.05,
    "status": "READY",
    "lastUsedMatchNumber": "N/A"
  },
  {
    "id": "B2",
    "chargePercentage": 100,
    "internalResistance": 0.05,
    "status": "CHARGING",
    "lastUsedMatchNumber": "N/A"
  },
  {
    "id": "B3",
    "chargePercentage": 100,
    "internalResistance": 0.05,
    "status": "READY",
    "lastUsedMatchNumber": "N/A"
  }
]

Current Description: {{{description}}}
`,
});

const generateBatteriesFromDescriptionFlow = ai.defineFlow(
  {
    name: 'generateBatteriesFromDescriptionFlow',
    inputSchema: GenerateBatteriesFromDescriptionInputSchema,
    outputSchema: GenerateBatteriesFromDescriptionOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);

    const batteriesWithTimestamps = output!.map((battery) => ({
      ...battery,
      // Explicitly set the timestamp to the current time upon generation.
      // This ensures consistency and reflects the actual creation time in the system.
      timestamp: new Date().toISOString(),
    }));

    return batteriesWithTimestamps;
  },
);

export async function generateBatteriesFromDescription(
  input: GenerateBatteriesFromDescriptionInput,
): Promise<GenerateBatteriesFromDescriptionOutput> {
  return generateBatteriesFromDescriptionFlow(input);
}
