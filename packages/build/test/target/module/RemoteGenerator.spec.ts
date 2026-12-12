
import { describe, expect, it } from 'vitest';

import { OUTPUTS, REMOTE_GENERATORS } from './fixtures';

describe('target/module/RemoteGenerator', () =>
{
    describe('.generate()', () =>
    {
        it('should generate run calls for public and throwing functions for private implementations', () =>
        {
            const code = REMOTE_GENERATORS.ACCOUNT.generate();

            expect(code).toBe(OUTPUTS.ACCOUNT_REMOTE);
        });

        it('should generate implementations shared by multiple segments only once', () =>
        {
            const code = REMOTE_GENERATORS.ACCOUNT_SHARED.generate();

            expect(code).toBe(OUTPUTS.ACCOUNT_REMOTE);
        });

        it('should export a default implementation as default', () =>
        {
            const code = REMOTE_GENERATORS.REPORT_DEFAULT.generate();

            expect(code).toBe(OUTPUTS.REPORT_DEFAULT_REMOTE);
        });

        it('should export an aliased implementation under its alias', () =>
        {
            const code = REMOTE_GENERATORS.REPORT_ALIAS.generate();

            expect(code).toBe(OUTPUTS.REPORT_ALIAS_REMOTE);
        });

        it('should pass the values of destructured and default value parameters as named arguments', () =>
        {
            const code = REMOTE_GENERATORS.REPORT_DESTRUCTURED.generate();

            expect(code).toBe(OUTPUTS.REPORT_DESTRUCTURED_REMOTE);
        });

        it('should pass the value of a rest parameter by its spread name', () =>
        {
            const code = REMOTE_GENERATORS.REPORT_REST.generate();

            expect(code).toBe(OUTPUTS.REPORT_REST_REMOTE);
        });

        it('should pass renamed properties by their key and nested properties by their own names', () =>
        {
            const code = REMOTE_GENERATORS.REPORT_PROPERTIES.generate();

            expect(code).toBe(OUTPUTS.REPORT_PROPERTIES_REMOTE);
        });
    });
});
