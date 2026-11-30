
import { FILENAMES } from './filenames.fixture';

// Imports a folder that is resolved to its index module
const greetingCode = `
import { config } from './config';
export async function greet(name) { return name; }
`;

const farewellCode = `
export async function farewell(name) { return name; }
`;

const invalidCode = `
export async function {
`;

export const MODULE_CONTENTS =
{
    [FILENAMES.GREETING]: greetingCode,
    [FILENAMES.FAREWELL]: farewellCode,
    [FILENAMES.INVALID]: invalidCode
};
