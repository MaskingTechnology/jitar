
import type { ValidationResult } from '@jitar/validation';

const invalidResult: ValidationResult =
{
    valid: false,
    errors:
    [
        "Unknown field 'unknown'",
        "Field 'url' is required",
        "Field 'gateway.monitorInterval' is less than 1",
        "Field 'proxy.gateway' is not a valid URL",
        "Field 'proxy.repository' is required",
        "Field 'standalone.segments' is required",
        "Field 'worker.segments' is required",
        "Field 'worker.reportInterval' is greater than 2147483647"
    ]
};

export const VALIDATION_RESULTS =
{
    INVALID: invalidResult
};
