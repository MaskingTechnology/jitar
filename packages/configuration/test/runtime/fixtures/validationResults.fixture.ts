
import type { ValidationResult } from '@jitar/validation';

const invalidResult: ValidationResult =
{
    valid: false,
    errors:
    [
        "Unknown field 'unknown'",
        "Field 'source' is not a string"
    ]
};

export const VALIDATION_RESULTS =
{
    INVALID: invalidResult
};
