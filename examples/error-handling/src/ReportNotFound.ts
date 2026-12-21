
import { NotFound } from 'jitar';

// This custom error class extends one of Jitar's errors.
// Jitar uses its status code (404) for the response.
// For serialization purposes, the constructor parameters must be readable.

export default class ReportNotFound extends NotFound
{
    #year: number;

    constructor(year: number)
    {
        super(`No report found for year ${year}`);

        this.#year = year;
    }

    get year() { return this.#year; }
}
