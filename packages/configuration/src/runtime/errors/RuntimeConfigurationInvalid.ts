
import type { ValidationResult } from '@jitar/validation';

const BREAK = '\n => ';

export default class RuntimeConfigurationInvalid extends Error
{
    constructor(filename: string, validation: ValidationResult)
    {
        const errorMessages = validation.errors.join(BREAK);

        super(`Invalid runtime configuration '${filename}'${BREAK}${errorMessages}`);
    }
}
