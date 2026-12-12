
import { describe, expect, it } from 'vitest';

import { Request, RunModes, StatusCodes, Version } from '@jitar/execution';
import { ModuleNotLoaded } from '@jitar/sourcing';

import States from '../src/definitions/States';
import InvalidMiddleware from '../src/errors/InvalidMiddleware';
import InvalidMiddlewareModule from '../src/errors/InvalidMiddlewareModule';
import StartingMiddlewareManagerFailed from '../src/errors/StartingMiddlewareManagerFailed';

import { FILENAMES, MIDDLEWARE_CLASSES, MIDDLEWARE_MANAGERS, MIDDLEWARES } from './fixtures';

const generalManager = MIDDLEWARE_MANAGERS.GENERAL;
const emptyManager = MIDDLEWARE_MANAGERS.EMPTY;

function createRequest(): Request
{
    return new Request('test', Version.DEFAULT, new Map(), new Map(), RunModes.NORMAL);
}

describe('MiddlewareManager', () =>
{
    describe('.state', () =>
    {
        it('should be stopped when not started', () =>
        {
            const state = emptyManager.state;

            expect(state).toBe(States.STOPPED);
        });
    });

    describe('.start()', () =>
    {
        it('should load the middleware files and become started', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.STARTABLE;

            await manager.start();

            expect(manager.state).toBe(States.STARTED);
            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.FIRST)).toBe(MIDDLEWARES.FIRST);
            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.THIRD)).toBe(MIDDLEWARES.THIRD);
        });

        it('should not load the middleware files again when already started', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.STARTED_TWICE;
            await manager.start();

            await manager.start();

            const response = await manager.handle(createRequest());
            expect(manager.state).toBe(States.STARTED);
            expect(response.result).toBe('1'); // Would be '11' when loaded twice
        });

        it('should wait for the running start when already starting', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.STARTED_CONCURRENTLY;
            const first = manager.start();

            await manager.start();

            const response = await manager.handle(createRequest());
            expect(manager.state).toBe(States.STARTED);
            expect(response.result).toBe('1'); // Would be undefined when not loaded yet, '11' when loaded twice
            await first;
        });

        it('should throw when the running start fails while already starting', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.INVALID_FILE_STARTED_CONCURRENTLY;
            const first = manager.start();

            const second = manager.start();

            await expect(second).rejects.toEqual(new StartingMiddlewareManagerFailed(new InvalidMiddlewareModule(FILENAMES.INVALID)));
            await expect(first).rejects.toEqual(new StartingMiddlewareManagerFailed(new InvalidMiddlewareModule(FILENAMES.INVALID)));
            expect(manager.state).toBe(States.STOPPED);
        });

        it('should throw and stay stopped when a middleware file cannot be loaded', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.NON_EXISTING_FILE;

            const promise = manager.start();

            await expect(promise).rejects.toEqual(new StartingMiddlewareManagerFailed(new ModuleNotLoaded(FILENAMES.NON_EXISTING, undefined)));
            expect(manager.state).toBe(States.STOPPED);
        });

        it('should throw and stay stopped when a middleware file has an invalid middleware', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.INVALID_FILE;

            const promise = manager.start();

            await expect(promise).rejects.toEqual(new StartingMiddlewareManagerFailed(new InvalidMiddlewareModule(FILENAMES.INVALID)));
            expect(manager.state).toBe(States.STOPPED);
        });

        it('should keep the middleware unchanged when a later middleware file has an invalid middleware', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.PARTIALLY_INVALID_FILE;

            const promise = manager.start();

            await expect(promise).rejects.toEqual(new StartingMiddlewareManagerFailed(new InvalidMiddlewareModule(FILENAMES.INVALID)));
            expect(manager.state).toBe(States.STOPPED);
            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.FIRST)).toBeUndefined(); // Loaded from the valid file
            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.SECOND)).toBe(MIDDLEWARES.SECOND); // Added before starting
        });
    });

    describe('.stop()', () =>
    {
        // The failure path can't be reached, because clearing the middleware never throws

        it('should clear all middleware and become stopped', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.STOPPABLE;
            await manager.start();

            await manager.stop();

            expect(manager.state).toBe(States.STOPPED);
            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.FIRST)).toBeUndefined(); // Loaded from file
            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.THIRD)).toBeUndefined(); // Added directly
        });

        it('should not clear the middleware when not started', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.UNSTARTED;

            await manager.stop();

            expect(manager.state).toBe(States.STOPPED);
            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.FIRST)).toBe(MIDDLEWARES.FIRST);
        });
    });

    describe('.loadMiddleware(filename)', () =>
    {
        it('should load and add the middleware from a file', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.LOADABLE;

            await manager.loadMiddleware(FILENAMES.FIRST);

            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.FIRST)).toBe(MIDDLEWARES.FIRST);
        });

        it('should throw when the file cannot be loaded', async () =>
        {
            const promise = emptyManager.loadMiddleware(FILENAMES.NON_EXISTING);

            await expect(promise).rejects.toEqual(new ModuleNotLoaded(FILENAMES.NON_EXISTING, undefined));
        });

        it('should throw when the file has an invalid middleware', async () =>
        {
            const promise = emptyManager.loadMiddleware(FILENAMES.INVALID);

            await expect(promise).rejects.toEqual(new InvalidMiddlewareModule(FILENAMES.INVALID));
        });

        it('should throw when the file has no default export', async () =>
        {
            const promise = emptyManager.loadMiddleware(FILENAMES.NO_DEFAULT);

            await expect(promise).rejects.toEqual(new InvalidMiddlewareModule(FILENAMES.NO_DEFAULT));
        });
    });

    describe('.addMiddleware(middleware)', () =>
    {
        it('should add a valid middleware', () =>
        {
            const manager = MIDDLEWARE_MANAGERS.ADDABLE;

            manager.addMiddleware(MIDDLEWARES.SECOND);

            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.SECOND)).toBe(MIDDLEWARES.SECOND);
        });

        it('should throw when the middleware has no handle method', () =>
        {
            const run = () => emptyManager.addMiddleware(MIDDLEWARES.INVALID);

            expect(run).toThrow(new InvalidMiddleware());
        });

        it('should throw when the handle of the middleware is not a function', () =>
        {
            const run = () => emptyManager.addMiddleware(MIDDLEWARES.NON_FUNCTION_HANDLE);

            expect(run).toThrow(new InvalidMiddleware());
        });
    });

    describe('.getMiddleware(type)', () =>
    {
        it('should get an added middleware by its type', () =>
        {
            const middleware = generalManager.getMiddleware(MIDDLEWARE_CLASSES.SECOND);

            expect(middleware).toBe(MIDDLEWARES.SECOND);
        });

        it('should not get a middleware that is not added', () =>
        {
            const middleware = emptyManager.getMiddleware(MIDDLEWARE_CLASSES.SECOND);

            expect(middleware).toBeUndefined();
        });
    });

    describe('.clearMiddlewares()', () =>
    {
        it('should remove all middleware', () =>
        {
            const manager = MIDDLEWARE_MANAGERS.CLEARABLE;

            manager.clearMiddlewares();

            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.FIRST)).toBeUndefined();
            expect(manager.getMiddleware(MIDDLEWARE_CLASSES.THIRD)).toBeUndefined();
        });
    });

    describe('.handle(request)', () =>
    {
        it('should execute the middleware in the order they were added', async () =>
        {
            const request = createRequest();

            const response = await generalManager.handle(request);

            expect(response.result).toBe('123');
            expect(request.getHeader('first')).toBe('yes');
            expect(request.getHeader('second')).toBe('yes');
            expect(request.getHeader('third')).toBe('yes');
            expect(request.getHeader('last')).toBe('3'); // The last middleware to be called is the last one added
        });

        it('should return a default response without middleware', async () =>
        {
            const request = createRequest();

            const response = await emptyManager.handle(request);

            expect(response.status).toBe(StatusCodes.OK);
            expect(response.result).toBeUndefined();
        });

        it('should reject when a middleware fails', async () =>
        {
            const manager = MIDDLEWARE_MANAGERS.FAILING;

            const promise = manager.handle(createRequest());

            await expect(promise).rejects.toEqual(new Error('Middleware failed'));
        });
    });
});
