import {
    HealthResponse,
    HealthResponseSchema
} from '../contracts/HealthResponseSchema';

export class ApiClient {

    constructor(
        private readonly baseUrl: string,
        private readonly timeoutMs: number = 5000
    ) {}

    public async checkHealth(): Promise<HealthResponse> {

        const url = `${this.baseUrl}/api/health`;

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            },
            signal: AbortSignal.timeout(this.timeoutMs)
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