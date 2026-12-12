
import { describe, expect, it } from 'vitest';

import { ESClass, ESFunction } from '@jitar/analysis';

import CircularExport from '../../../src/source/segment/errors/CircularExport';
import MissingModuleExport from '../../../src/source/segment/errors/MissingModuleExport';
import ModuleNotFound from '../../../src/source/segment/errors/ModuleNotFound';

import { FILENAMES, MEMBER_LOCATORS } from './fixtures';

const locator = MEMBER_LOCATORS.GENERAL;

describe('source/segment/MemberLocator', () =>
{
    describe('.locate(filename, importKey)', () =>
    {
        describe('declarations', () =>
        {
            it('should locate a named exported function', () =>
            {
                const { model, trace } = locator.locate(FILENAMES.MATH, 'add');

                expect(model).toBeInstanceOf(ESFunction);
                expect(model.identifiers).toEqual(['add']);
                expect(trace).toEqual([
                    { filename: FILENAMES.MATH, importKey: 'add' }
                ]);
            });

            it('should locate a default exported function', () =>
            {
                const { model, trace } = locator.locate(FILENAMES.GREET, 'default');

                expect(model).toBeInstanceOf(ESFunction);
                expect(model.identifiers).toEqual(['greet']);
                expect(trace).toEqual([
                    { filename: FILENAMES.GREET, importKey: 'default' }
                ]);
            });

            it('should locate a function exported under an alias', () =>
            {
                const { model, trace } = locator.locate(FILENAMES.MATH, 'minus');

                expect(model).toBeInstanceOf(ESFunction);
                expect(model.identifiers).toEqual(['subtract']);
                expect(trace).toEqual([
                    { filename: FILENAMES.MATH, importKey: 'minus' }
                ]);
            });

            it('should locate an exported class', () =>
            {
                const { model, trace } = locator.locate(FILENAMES.MATH, 'Calculator');

                expect(model).toBeInstanceOf(ESClass);
                expect(model.identifiers).toEqual(['Calculator']);
                expect(trace).toEqual([
                    { filename: FILENAMES.MATH, importKey: 'Calculator' }
                ]);
            });
        });

        describe('re-exports', () =>
        {
            it('should trace a re-exported default export to its declaration', () =>
            {
                const { model, trace } = locator.locate(FILENAMES.INDEX, 'greet');

                expect(model).toBeInstanceOf(ESFunction);
                expect(model.identifiers).toEqual(['greet']);
                expect(trace).toEqual([
                    { filename: FILENAMES.INDEX, importKey: 'greet' },
                    { filename: FILENAMES.GREET, importKey: 'default' }
                ]);
            });

            it('should trace a re-export under an alias to its declaration', () =>
            {
                const { model, trace } = locator.locate(FILENAMES.INDEX, 'sum');

                expect(model).toBeInstanceOf(ESFunction);
                expect(model.identifiers).toEqual(['add']);
                expect(trace).toEqual([
                    { filename: FILENAMES.INDEX, importKey: 'sum' },
                    { filename: FILENAMES.MATH, importKey: 'add' }
                ]);
            });

            it('should trace a re-export from a root module to its declaration', () =>
            {
                const { model, trace } = locator.locate(FILENAMES.ROOT, 'greet');

                expect(model).toBeInstanceOf(ESFunction);
                expect(model.identifiers).toEqual(['greet']);
                expect(trace).toEqual([
                    { filename: FILENAMES.ROOT, importKey: 'greet' },
                    { filename: FILENAMES.INDEX, importKey: 'greet' },
                    { filename: FILENAMES.GREET, importKey: 'default' }
                ]);
            });

            // TODO: Add tests for star re-exports (export * from '...') once they are supported
        });

        describe('imports', () =>
        {
            it('should trace an exported default import to its declaration', () =>
            {
                const { model, trace } = locator.locate(FILENAMES.FACADE, 'greet');

                expect(model).toBeInstanceOf(ESFunction);
                expect(model.identifiers).toEqual(['greet']);
                expect(trace).toEqual([
                    { filename: FILENAMES.FACADE, importKey: 'greet' },
                    { filename: FILENAMES.GREET, importKey: 'default' }
                ]);
            });

            it('should trace an exported named import through multiple modules to its declaration', () =>
            {
                const { model, trace } = locator.locate(FILENAMES.FACADE, 'sum');

                expect(model).toBeInstanceOf(ESFunction);
                expect(model.identifiers).toEqual(['add']);
                expect(trace).toEqual([
                    { filename: FILENAMES.FACADE, importKey: 'sum' },
                    { filename: FILENAMES.INDEX, importKey: 'sum' },
                    { filename: FILENAMES.MATH, importKey: 'add' }
                ]);
            });

            it('should trace an aliased import exported under another alias to its declaration', () =>
            {
                const { model, trace } = locator.locate(FILENAMES.ALIASES, 'hello');

                expect(model).toBeInstanceOf(ESFunction);
                expect(model.identifiers).toEqual(['greet']);
                expect(trace).toEqual([
                    { filename: FILENAMES.ALIASES, importKey: 'hello' },
                    { filename: FILENAMES.INDEX, importKey: 'greet' },
                    { filename: FILENAMES.GREET, importKey: 'default' }
                ]);
            });
        });

        describe('errors', () =>
        {
            it('should throw a missing module export error when the member is imported but not exported', () =>
            {
                const run = () => locator.locate(FILENAMES.ALIASES, 'add');

                expect(run).toThrow(new MissingModuleExport(FILENAMES.ALIASES, 'add'));
            });

            it('should throw a module not found error when the module does not exist', () =>
            {
                const run = () => locator.locate(FILENAMES.MISSING, 'add');

                expect(run).toThrow(new ModuleNotFound(FILENAMES.MISSING));
            });

            it('should throw a module not found error when a re-exported module does not exist', () =>
            {
                const run = () => locator.locate(FILENAMES.BROKEN, 'lost');

                expect(run).toThrow(new ModuleNotFound(FILENAMES.MISSING));
            });

            it('should throw a missing module export error when the member is not exported', () =>
            {
                const run = () => locator.locate(FILENAMES.MATH, 'unknown');

                expect(run).toThrow(new MissingModuleExport(FILENAMES.MATH, 'unknown'));
            });

            it('should throw a missing module export error when the member is declared but not exported', () =>
            {
                const run = () => locator.locate(FILENAMES.MATH, 'subtract');

                expect(run).toThrow(new MissingModuleExport(FILENAMES.MATH, 'subtract'));
            });

            it('should throw a missing module export error when the exported member has no declaration', () =>
            {
                const run = () => locator.locate(FILENAMES.BROKEN, 'missing');

                expect(run).toThrow(new MissingModuleExport(FILENAMES.BROKEN, 'missing'));
            });

            it('should throw a circular export error when modules re-export a member from each other', () =>
            {
                const run = () => locator.locate(FILENAMES.CYCLE_FIRST, 'looped');

                expect(run).toThrow(new CircularExport(FILENAMES.CYCLE_FIRST, 'looped'));
            });

            it('should throw a circular export error when a module imports the member it exports from itself', () =>
            {
                const run = () => locator.locate(FILENAMES.CYCLE_SELF, 'itself');

                expect(run).toThrow(new CircularExport(FILENAMES.CYCLE_SELF, 'itself'));
            });
        });
    });
});
