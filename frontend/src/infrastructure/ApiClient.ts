import { request } from 'node:http';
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

// Response of the ML VM, forwarded unchanged by the backend's /api/ml/predict.
const predictionSchema = z.object({
    prediction: z.number().int().min(1).max(10),
    func_no: z.number().int().nonnegative(),
    mock: z.boolean(),
    model: z.string().trim().min(1),
    version_id: z.number().int().nonnegative(),
    output: z.string()
}).transform(vm => ({
    score: vm.prediction,
    active_model: vm.model,
    version_id: vm.version_id,
    message: vm.output,
    func_no: vm.func_no,
    mock: vm.mock
}));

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

    private async requestJson(path: string, payload?: string, minimumMs = 0): Promise<unknown> {
        const { baseUrl, timeoutMs: configured } = this.getRequestConfiguration();
        const timeoutMs = Math.max(configured, minimumMs);
        const url = new URL(baseUrl + path);
        const method = payload === undefined ? 'GET' : 'POST';
        const headers = { Accept: 'application/json', 'Content-Type': 'application/json' };
        const controller = new AbortController();
        const signal = controller.signal;
        let timer: ReturnType<typeof setTimeout> | undefined;
        // Bound the entire request, including connection setup and reading the body.
        const deadline = new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
                reject(new Error(`${method} ${path} timed out after ${timeoutMs} ms`));
                controller.abort();
            }, timeoutMs);
        });

        const send = async (): Promise<unknown> => {
            if (url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) {
                // Avoid the Extension Host fetch/proxy layer for loopback requests.
                return new Promise((resolve, reject) => {
                    const req = request(url, { method, headers, signal, agent: false }, res => {
                        res.on('error', reject);
                        if (res.statusCode !== 200) {
                            res.resume();
                            reject(new Error(`${path} returned HTTP ${res.statusCode}`));
                            return;
                        }
                        let text = '';
                        res.setEncoding('utf8');
                        res.on('data', chunk => { text += chunk; });
                        res.on('end', () => {
                            try {
                                resolve(JSON.parse(text));
                            } catch (error) {
                                reject(error);
                            }
                        });
                    });
                    req.on('error', reject);
                    req.end(payload);
                });
            }
            const response = await fetch(url, { method, headers, body: payload, signal });
            if (!response.ok) {
                throw new Error(`${path} returned HTTP ${response.status}`);
            }
            return response.json();
        };
        try {
            return await Promise.race([send(), deadline]);
        } finally {
            clearTimeout(timer);
        }
    }

    public async refactor(code: string) {
        const response = await this.requestJson('/api/refactor', JSON.stringify({ code }), 60000);
        return z.object({
            refactoredCode: z.string().trim().min(1),
            model: z.string()
        }).parse(response);
    }

    public async checkHealth(): Promise<HealthResponse> {
        return HealthResponseSchema.parse(await this.requestJson('/api/health'));
    }

    public async predictComplexity(
        features: CodeFeatures,
        versionId?: number
    ): Promise<PredictionResponse> {
        const body = {
            features: featuresSchema.parse(features),
            ml_model: versionId === undefined
                ? undefined
                : { version_id: z.number().int().nonnegative().parse(versionId) }
        };

        return predictionSchema.parse(
            await this.requestJson('/api/ml/predict', JSON.stringify(body))
        );
    }
}
