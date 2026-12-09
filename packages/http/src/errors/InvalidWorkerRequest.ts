
import { BadRequest } from '@jitar/errors';
import type { ValidationResult } from '@jitar/validation';

const BREAK = '\n => ';

export default class InvalidWorkerRequest extends BadRequest
{
    constructor(validation: ValidationResult)
    {
        const errorMessages = validation.errors.join(BREAK);

        super(`Invalid worker request${BREAK}${errorMessages}`);
    }
}
