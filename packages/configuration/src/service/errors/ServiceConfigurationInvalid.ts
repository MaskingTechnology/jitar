
import type { ValidationResult } from '@jitar/validation';

const BREAK = '\n => ';

export default class ServiceConfigurationInvalid extends Error
{
    public constructor(filename: string, validation: ValidationResult)
    {
        const errorMessages = validation.errors.join(BREAK);

        super(`Invalid service configuration '${filename}'${BREAK}${errorMessages}`);
    }
}
