
import { describe, expect, it } from 'vitest';

import { ModuleNotLoaded } from '@jitar/sourcing';

import RunModes from '../src/definitions/RunModes';
import StatusCodes from '../src/definitions/StatusCodes';
import ImplementationNotFound from '../src/errors/ImplementationNotFound';
import InvalidSegment from '../src/errors/InvalidSegment';
import MissingParameterValue from '../src/errors/MissingParameterValue';
import ProcedureNotFound from '../src/errors/ProcedureNotFound';
import StartingExecutionManagerFailed from '../src/errors/StartingExecutionManagerFailed';
import Request from '../src/models/Request';
import type Segment from '../src/models/Segment';
import Version from '../src/models/Version';

import { CLASSES, CLASS_IMPLEMENTATIONS, PROCEDURES } from './models/fixtures';

import { EXECUTION_MANAGERS, FILENAMES } from './fixtures';

const executionManager = EXECUTION_MANAGERS.GENERAL;

describe('ExecutionManager', () =>
{
    describe('.start()', () =>
    {
        it('should load all segment files', async () =>
        {
            const startableManager = EXECUTION_MANAGERS.STARTABLE;

            await startableManager.start();

            expect(startableManager.hasExposedProcedure('public')).toBeTruthy();
            expect(startableManager.hasClass('Person')).toBeTruthy();
        });

        it('should throw a starting failed error when a segment file cannot be loaded', async () =>
        {
            const unstartableManager = EXECUTION_MANAGERS.UNSTARTABLE;

            const promise = unstartableManager.start();

            await expect(promise).rejects.toEqual(new StartingExecutionManagerFailed(new ModuleNotLoaded(FILENAMES.NON_EXISTING, undefined)));
            await expect(promise).rejects.toHaveProperty('cause', new ModuleNotLoaded(FILENAMES.NON_EXISTING, undefined));
        });

        it('should throw a starting failed error when a segment file is invalid', async () =>
        {
            const invalidSegmentManager = EXECUTION_MANAGERS.INVALID_SEGMENT;

            const promise = invalidSegmentManager.start();

            await expect(promise).rejects.toEqual(new StartingExecutionManagerFailed(new InvalidSegment(FILENAMES.INVALID)));
            await expect(promise).rejects.toHaveProperty('cause', new InvalidSegment(FILENAMES.INVALID));
        });

        it('should not keep the segments loaded before a failure, but keep the segments added before starting', async () =>
        {
            const rollbackManager = EXECUTION_MANAGERS.ROLLBACK;

            const promise = rollbackManager.start();

            await expect(promise).rejects.toEqual(new StartingExecutionManagerFailed(new InvalidSegment(FILENAMES.INVALID)));
            expect(rollbackManager.hasClass('Person')).toBeFalsy();
            expect(rollbackManager.getProcedure('public')).toBe(PROCEDURES.HIDDEN_PUBLIC);
        });
    });

    describe('.stop()', () =>
    {
        it('should remove all segments', async () =>
        {
            const stoppableManager = EXECUTION_MANAGERS.STOPPABLE;

            await stoppableManager.stop();

            expect(stoppableManager.getExposedProcedureNames()).toHaveLength(0);
            expect(stoppableManager.getClassNames()).toHaveLength(0);
        });
    });

    describe('.loadSegment(filename)', () =>
    {
        const loadableManager = EXECUTION_MANAGERS.LOADABLE;

        it('should load a segment file', async () =>
        {
            await loadableManager.loadSegment(FILENAMES.GENERAL);

            expect(loadableManager.hasExposedProcedure('public')).toBeTruthy();
        });

        it('should throw an error when a segment file cannot be loaded', async () =>
        {
            const promise = loadableManager.loadSegment(FILENAMES.NON_EXISTING);

            await expect(promise).rejects.toEqual(new ModuleNotLoaded(FILENAMES.NON_EXISTING, undefined));
        });

        it('should throw an error when a segment file is invalid', async () =>
        {
            const promise = loadableManager.loadSegment(FILENAMES.INVALID);

            await expect(promise).rejects.toEqual(new InvalidSegment(FILENAMES.INVALID));
            await expect(promise).rejects.toHaveProperty('filename', FILENAMES.INVALID);
        });
    });

    describe('.addSegment(segment)', () =>
    {
        // Adding a valid segment is already done in the fixture

        it('should not add an invalid segment', () =>
        {
            const run = () => executionManager.addSegment({} as Segment);

            expect(run).toThrow(new InvalidSegment());
        });
    });

    describe('.getClassNames()', () =>
    {
        it('should contain all class names', () =>
        {
            const classNames = executionManager.getClassNames();

            expect(classNames).toEqual(['Person']);
        });
    });

    describe('.hasClass(fqn)', () =>
    {
        it('should have an existing class', () =>
        {
            const hasClass = executionManager.hasClass('Person');

            expect(hasClass).toBeTruthy();
        });

        it('should not have a non-existing class', () =>
        {
            const hasClass = executionManager.hasClass('nonExisting');

            expect(hasClass).toBeFalsy();
        });
    });

    describe('.getClass(fqn)', () =>
    {
        it('should get an existing class', () =>
        {
            const clazz = executionManager.getClass('Person');

            expect(clazz).toBe(CLASSES.PERSON);
        });

        it('should not get a non-existing class', () =>
        {
            const clazz = executionManager.getClass('nonExisting');

            expect(clazz).toBeUndefined();
        });
    });

    describe('.getClassByImplementation(implementation)', () =>
    {
        it('should get a class by its implementation', () =>
        {
            const clazz = executionManager.getClassByImplementation(CLASS_IMPLEMENTATIONS.PERSON);

            expect(clazz).toBe(CLASSES.PERSON);
        });

        it('should not get a class for an unregistered implementation', () =>
        {
            const clazz = executionManager.getClassByImplementation(CLASS_IMPLEMENTATIONS.UNREGISTERED);

            expect(clazz).toBeUndefined();
        });
    });

    describe('.getExposedProcedureNames()', () =>
    {
        it('should contain all public and protected procedure names', () =>
        {
            const procedureNames = executionManager.getExposedProcedureNames();

            expect(procedureNames).toHaveLength(2);
            expect(procedureNames).toContain('protected');
            expect(procedureNames).toContain('public');
        });
    });

    describe('.hasExposedProcedure(fqn)', () =>
    {
        it('should have a public procedure', () =>
        {
            const hasProcedure = executionManager.hasExposedProcedure('public');

            expect(hasProcedure).toBeTruthy();
        });

        it('should not have a private procedure', () =>
        {
            const hasProcedure = executionManager.hasExposedProcedure('private');

            expect(hasProcedure).toBeFalsy();
        });
    });

    describe('.getProcedure(fqn)', () =>
    {
        it('should get an existing procedure', () =>
        {
            const procedure = executionManager.getProcedure('public');

            expect(procedure).toBe(PROCEDURES.PUBLIC);
        });

        it('should get a private procedure', () =>
        {
            const procedure = executionManager.getProcedure('private');

            expect(procedure).toBe(PROCEDURES.PRIVATE);
        });

        it('should not get a non-existing procedure', () =>
        {
            const procedure = executionManager.getProcedure('nonExisting');

            expect(procedure).toBeUndefined();
        });
    });

    describe('.run(request)', () =>
    {
        it('should run an existing procedure implementation', async () =>
        {
            const request = new Request('public', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const response = await executionManager.run(request);

            expect(response.status).toBe(StatusCodes.OK);
            expect(response.result).toBe('public');
        });

        it('should run a private procedure, because access levels are enforced by the caller', async () =>
        {
            const request = new Request('private', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const response = await executionManager.run(request);

            expect(response.result).toBe('private');
        });

        it('should run a procedure with arguments', async () =>
        {
            const args = new Map<string, unknown>([['mandatory', 'value']]);
            const request = new Request('parameter', Version.DEFAULT, args, new Map(), RunModes.NORMAL);

            const response = await executionManager.run(request);

            expect(response.result).toBe('value default');
        });

        it('should run a lower implementation version if no exact version is found', async () =>
        {
            const request = new Request('versioned', new Version(1, 0, 3), new Map(), new Map(), RunModes.NORMAL);

            const response = await executionManager.run(request);

            expect(response.result).toBe('1.0.0');
        });

        it('should bind the request as context of the procedure', async () =>
        {
            const request = new Request('context', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const response = await executionManager.run(request);

            expect(response.result).toBe(request);
        });

        it('should return an application error as response', async () =>
        {
            const request = new Request('broken', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const response = await executionManager.run(request);

            expect(response.status).toBe(StatusCodes.SERVER_ERROR);
            expect(response.result).toEqual(new Error('broken'));
        });

        it('should perform a dry-run', async () =>
        {
            const request = new Request('public', Version.DEFAULT, new Map(), new Map(), RunModes.DRY);

            const response = await executionManager.run(request);

            expect(response.status).toBe(StatusCodes.OK);
            expect(response.result).toBeUndefined();
        });

        it('should validate the arguments in a dry-run', async () =>
        {
            const request = new Request('parameter', Version.DEFAULT, new Map(), new Map(), RunModes.DRY);

            const promise = executionManager.run(request);

            await expect(promise).rejects.toEqual(new MissingParameterValue('mandatory'));
        });

        it('should not run a procedure with a missing argument', async () =>
        {
            const request = new Request('parameter', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const promise = executionManager.run(request);

            await expect(promise).rejects.toEqual(new MissingParameterValue('mandatory'));
        });

        it('should not run a non-existing procedure', async () =>
        {
            const request = new Request('nonExisting', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const promise = executionManager.run(request);

            await expect(promise).rejects.toEqual(new ProcedureNotFound('nonExisting'));
        });

        it('should not run a non-existing implementation', async () =>
        {
            const request = new Request('versioned', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);

            const promise = executionManager.run(request);

            await expect(promise).rejects.toEqual(new ImplementationNotFound('versioned', Version.DEFAULT.toString()));
        });

        it('should run a procedure with a rest parameter', async () =>
        {
            const args = new Map<string, unknown>([['...rest', [1, 2, 3]]]);
            const request = new Request('rest', Version.DEFAULT, args, new Map(), RunModes.NORMAL);

            const response = await executionManager.run(request);

            expect(response.result).toStrictEqual([1, 2, 3]);
        });

        it('should run a procedure with an array rest parameter', async () =>
        {
            const args = new Map<string, unknown>([['name', 'John Doe'], ['...rest', [1, 2, 3]]]);
            const request = new Request('restArray', Version.DEFAULT, args, new Map(), RunModes.NORMAL);

            const response = await executionManager.run(request);

            expect(response.result).toStrictEqual({ name: 'John Doe', rest: [1, 2, 3] });
        });

        it('should run a procedure with an object rest parameter', async () =>
        {
            const args = new Map<string, unknown>([['name', 'John Doe'], ['...rest', { first: 1, second: 2 }]]);
            const request = new Request('restObject', Version.DEFAULT, args, new Map(), RunModes.NORMAL);

            const response = await executionManager.run(request);

            expect(response.result).toStrictEqual({ name: 'John Doe', rest: { first: 1, second: 2 } });
        });
    });
});
