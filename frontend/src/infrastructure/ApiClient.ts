
import {
    HealthResponse,
    HealthResponseSchema
} from '../contracts/HealthResponseSchema';

import type { ConfigurationManager } from './ConfigurationManager';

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
}
