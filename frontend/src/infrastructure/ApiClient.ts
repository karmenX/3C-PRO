import { z } from 'zod';
import type { CodeFeatures } from '../analysis/FeatureExtractor';

import {
    HealthResponse,
    HealthResponseSchema
} from '../contracts/HealthResponseSchema';

import type { ConfigurationManager } from './ConfigurationManager';

// Whitelist the numeric fields so source text never enters a prediction.
const count = z.number().int().nonnegative();
const featuresSchema = z.object({
    LOC: count, nesting_level: count, if: count, else: count,
    for: count, while: count, switch: count, and_or: count,
    ternary: count, break: count, pointer: count,
    recursive: z.union([z.literal(0), z.literal(1)]),
    no_of_parameters: count
});

const predictionSchema = z.object({
    score: z.number().int().min(1).max(10),
    version_id: z.number().int(),
    active_model: z.string().trim().min(1)
});

export type PredictionResponse = z.infer<typeof predictionSchema>;

export class ApiClient {

    constructor(
        private readonly configurationManager: ConfigurationManager
    ) {}

    private getRequestConfiguration(): {
        baseUrl: string;
        timeoutMs: number;
    } {
        const configuration =
            this.configurationManager.getConfiguration();

        const rawUrl = configuration.backendUrl.trim();

        let parsedUrl: URL;

        try {
            parsedUrl = new URL(rawUrl);
        } catch {
            throw new Error(
                'Invalid backend URL. Check 3C-PRO settings.'
            );
        }

        if (
            parsedUrl.protocol !== 'http:' &&
            parsedUrl.protocol !== 'https:'
        ) {
            throw new Error(
                'Backend URL must use HTTP or HTTPS.'
            );
        }

        if (
            parsedUrl.username ||
            parsedUrl.password ||
            parsedUrl.search ||
            parsedUrl.hash
        ) {
            throw new Error(
                'Backend URL must not contain credentials, query parameters or fragments.'
            );
        }

        const timeoutMs = configuration.requestTimeout;

        if (
            !Number.isInteger(timeoutMs) ||
            timeoutMs < 1000 ||
            timeoutMs > 120000
        ) {
            throw new Error(
                'Request timeout must be between 1000 and 120000 milliseconds.'
            );
        }

        return {
            baseUrl: parsedUrl.href.replace(/\/+$/, ''),
            timeoutMs
        };
    }

    public async checkHealth(): Promise<HealthResponse> {

        const { baseUrl, timeoutMs } =
            this.getRequestConfiguration();

        const url = `${baseUrl}/api/health`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            },
            signal: AbortSignal.timeout(timeoutMs)
        });

        if (!response.ok) {
            throw new Error(
                `Backend request failed: HTTP ${response.status}`
            );
        }

        const data: unknown = await response.json();

        return HealthResponseSchema.parse(data);
    }

    public async predictComplexity(
        features: CodeFeatures,
        versionId?: number
    ): Promise<PredictionResponse> {
        const { baseUrl, timeoutMs } = this.getRequestConfiguration();
        const body = {
            features: featuresSchema.parse(features),
            ml_model: versionId === undefined
                ? undefined
                : { version_id: z.number().int().parse(versionId) }
        };

        const response = await fetch(`${baseUrl}/api/predictions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(timeoutMs)
        });

        if (!response.ok) {
            throw new Error(`Prediction failed: HTTP ${response.status}`);
        }

        return predictionSchema.parse(await response.json());
    }
}
