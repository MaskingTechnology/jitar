
import type { ValidationResult } from '@jitar/validation';

const invalidResult: ValidationResult =
{
    valid: false,
    errors:
    [
        "Unknown field 'unknown'",
        "Field 'url' is required",
        "Field 'proxy.gateway' is not a valid URL",
        "Field 'proxy.repository' is required",
        "Field 'standalone.segments' is required",
        "Field 'worker.segments' is required"
    ]
};

export const VALIDATION_RESULTS =
{
    INVALID: invalidResult
};
