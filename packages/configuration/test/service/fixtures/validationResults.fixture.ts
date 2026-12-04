
import type { ValidationResult } from '@jitar/validation';

const invalidResult: ValidationResult =
{
    valid: false,
    errors:
    [
        "Unknown field 'unknown'",
        "Field 'proxy.gateway' is not a valid URL",
        "Field 'proxy.repository' is required",
        "Field 'worker.segments' is required"
    ]
};

// A non-existing file results in an empty configuration
const missingResult: ValidationResult =
{
    valid: false,
    errors:
    [
        "Field 'url' is required"
    ]
};

export const VALIDATION_RESULTS =
{
    INVALID: invalidResult,
    MISSING: missingResult
};
