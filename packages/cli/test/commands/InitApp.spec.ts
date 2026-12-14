
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import MissingArgument from '../../src/errors/MissingArgument';

import { ARGUMENT_PROCESSORS, COMMANDS, initManager, memoryConsole, OUTPUTS, VALUES } from './fixtures';

const initApp = COMMANDS.INIT_APP;

beforeEach(() =>
{
    memoryConsole.clear();

    vi.stubGlobal('console', memoryConsole);
});

afterEach(() =>
{
    vi.unstubAllGlobals();
});

describe('commands/InitApp', () =>
{
    // The project itself is created by the InitManager, which copies files and is not tested here.
    // The command gets a MemoryInitManager that records the last project it should create.

    describe('.execute(args)', () =>
    {
        it('should create the project in the default location', async () =>
        {
            await initApp.execute(ARGUMENT_PROCESSORS.INIT);

            expect(initManager.rootPath).toBe(VALUES.DEFAULT_LOCATION);
            expect(initManager.projectName).toBe(VALUES.PROJECT_NAME);
            expect(initManager.templateName).toBe(VALUES.TEMPLATE_NAME);
        });

        it('should create the project in the given location', async () =>
        {
            await initApp.execute(ARGUMENT_PROCESSORS.INIT_WITH_LOCATION);

            expect(initManager.rootPath).toBe(VALUES.LOCATION);
            expect(initManager.projectName).toBe(VALUES.PROJECT_NAME);
        });

        it('should show the path of a project in the default location', async () =>
        {
            await initApp.execute(ARGUMENT_PROCESSORS.INIT);

            expect(memoryConsole.messages).toEqual([OUTPUTS.INIT_STARTED, OUTPUTS.INIT_NEXT_STEPS]);
        });

        it('should show the path of a project in the given location', async () =>
        {
            await initApp.execute(ARGUMENT_PROCESSORS.INIT_WITH_LOCATION);

            expect(memoryConsole.messages).toEqual([OUTPUTS.INIT_STARTED, OUTPUTS.INIT_NEXT_STEPS_WITH_LOCATION]);
        });

        it('should throw when the name argument is missing', async () =>
        {
            const promise = initApp.execute(ARGUMENT_PROCESSORS.INIT_WITHOUT_NAME);

            await expect(promise).rejects.toEqual(new MissingArgument('--name'));
        });

        it('should throw when the template argument is missing', async () =>
        {
            const promise = initApp.execute(ARGUMENT_PROCESSORS.INIT_WITHOUT_TEMPLATE);

            await expect(promise).rejects.toEqual(new MissingArgument('--template'));
        });
    });
});
