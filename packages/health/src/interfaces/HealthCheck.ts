
interface HealthCheck
{
    readonly name: string;

    readonly timeout?: number;

    isHealthy(): Promise<boolean>;
}

export default HealthCheck;
