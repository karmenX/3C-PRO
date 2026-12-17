import { z } from 'zod';

export const HealthResponseSchema = z.object({
    status: z.literal('UP'),
    service: z.literal('3C-PRO')
});

export type HealthResponse = z.infer<
    typeof HealthResponseSchema
>;