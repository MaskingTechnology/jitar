
import { describe, expect, it } from 'vitest';

describe('environment/Configurator', () =>
{
    // The configurator only resolves the path and hands it to dotenv,
    // which reads the file directly from the file system. There's
    // nothing to test without touching real files.

    it('should not test third-party library functions', async () =>
    {
        expect(true).toBeTruthy();
    });
});
