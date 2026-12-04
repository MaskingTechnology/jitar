
import { afterEach, describe, expect, it } from 'vitest';

import { ProcedureNotAccessible, Request, RunModes, Version } from '@jitar/execution';

import RuntimeAlreadyRegistered from '../src/errors/RuntimeAlreadyRegistered';

import { ERRORS, GLOBALS, RUNTIMES, VALUES, resetGlobals } from './fixtures';

afterEach(() =>
{
    resetGlobals();
});

describe('Runtime', () =>
{
    describe('globals', () =>
    {
        it('should register the __run function and the ProcedureNotAccessible error class', () =>
        {
            RUNTIMES.PUBLIC();

            const run = GLOBALS.RUN;

            expect(run).toBeInstanceOf(Function);
            expect(GLOBALS.PROCEDURE_NOT_ACCESSIBLE).toBe(ProcedureNotAccessible);
        });

        it('should throw when another runtime is already registered', () =>
        {
            RUNTIMES.PUBLIC();

            const build = () => RUNTIMES.PROTECTED();

            expect(build).toThrow(new RuntimeAlreadyRegistered());
        });
    });

    describe('__run(fqn, versionNumber, args, sourceRequest)', () =>
    {
        it('should return the result of a successful request', async () =>
        {
            RUNTIMES.PUBLIC();

            const result = await GLOBALS.RUN('procedure', '1.0.0', {});

            expect(result).toBe(VALUES.RUNTIME_RESULT);
        });

        it('should throw the result of a failed request', async () =>
        {
            RUNTIMES.PUBLIC();

            const promise = GLOBALS.RUN(VALUES.FAILING_FQN, '1.0.0', {});

            await expect(promise).rejects.toBe(ERRORS.RUN);
        });

        it('should transform the call into a normal request', async () =>
        {
            const publicRuntime = RUNTIMES.PUBLIC();

            await GLOBALS.RUN('procedure', '1.2.3', { name: 'Jitar' });

            const request = publicRuntime.lastRequest as Request;
            expect(request.fqn).toBe('procedure');
            expect(request.version.toString()).toBe('1.2.3');
            expect(request.getArgument('name')).toBe('Jitar');
            expect(request.mode).toBe(RunModes.NORMAL);
        });

        it('should copy the headers of the source request', async () =>
        {
            const publicRuntime = RUNTIMES.PUBLIC();
            const headers = new Map().set('x-custom', 'value');
            const sourceRequest = new Request('source', Version.DEFAULT, new Map(), headers, RunModes.NORMAL);

            await GLOBALS.RUN('procedure', '1.0.0', {}, sourceRequest);

            const request = publicRuntime.lastRequest as Request;
            expect(request.getHeader('x-custom')).toBe('value');
        });

        it('should add the trust key header when the runtime has a trust key', async () =>
        {
            const protectedRuntime = RUNTIMES.PROTECTED();

            await GLOBALS.RUN('procedure', '1.0.0', {});

            const request = protectedRuntime.lastRequest as Request;
            expect(request.getHeader(VALUES.TRUST_KEY_HEADER)).toBe(VALUES.TRUST_KEY);
        });

        it('should not add the trust key header when the runtime has no trust key', async () =>
        {
            const publicRuntime = RUNTIMES.PUBLIC();

            await GLOBALS.RUN('procedure', '1.0.0', {});

            const request = publicRuntime.lastRequest as Request;
            expect(request.hasHeader(VALUES.TRUST_KEY_HEADER)).toBeFalsy();
        });
    });
});
