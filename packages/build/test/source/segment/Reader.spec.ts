
import { describe, expect, it } from 'vitest';

import { ESClass, ESFunction } from '@jitar/analysis';
import { FileNotFound } from '@jitar/sourcing';

import ConflictingImplementation from '../../../src/source/segment/errors/ConflictingImplementation';
import ConflictingProcedure from '../../../src/source/segment/errors/ConflictingProcedure';
import DuplicateImplementation from '../../../src/source/segment/errors/DuplicateImplementation';
import FileNotLoaded from '../../../src/source/segment/errors/FileNotLoaded';
import FunctionNotAsync from '../../../src/source/segment/errors/FunctionNotAsync';
import InvalidAccessLevel from '../../../src/source/segment/errors/InvalidAccessLevel';
import InvalidFilename from '../../../src/source/segment/errors/InvalidFilename';
import InvalidVersion from '../../../src/source/segment/errors/InvalidVersion';
import InvalidModuleExport from '../../../src/source/segment/errors/InvalidModuleExport';
import ModuleNotFound from '../../../src/source/segment/errors/ModuleNotFound';
import ReadingSegmentFailed from '../../../src/source/segment/errors/ReadingSegmentFailed';
import type Class from '../../../src/source/segment/models/Class';
import type Module from '../../../src/source/segment/models/Module';
import type Segment from '../../../src/source/segment/models/Segment';

import { FILENAMES, SEGMENT_FILES, SEGMENT_READERS } from './fixtures';

const reader = SEGMENT_READERS.GENERAL;

async function readSegment(filename: string): Promise<Segment>
{
    const segmentation = await reader.readAll([filename]);

    return segmentation.segments[0];
}

describe('source/segment/Reader', () =>
{
    describe('.readAll(filenames)', () =>
    {
        describe('segments', () =>
        {
            it('should read a segment for each segment file', async () =>
            {
                const segmentation = await reader.readAll([SEGMENT_FILES.DEFAULTS, SEGMENT_FILES.NESTED]);

                expect(segmentation.segments).toHaveLength(2);
                expect(segmentation.segments[0].name).toBe('defaults');
                expect(segmentation.segments[1].name).toBe('remote');
            });

            it('should only remove the .json extension from the segment name', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.JSON_IN_NAME);

                expect(segment.name).toBe('orders.jsonapi');
            });

            it('should read segments that configure the same implementation in the same way', async () =>
            {
                const segmentation = await reader.readAll([SEGMENT_FILES.CONFIGURED, SEGMENT_FILES.SAME_CONFIGURED]);

                expect(segmentation.segments).toHaveLength(2);
            });

            it.each([
                ['version', SEGMENT_FILES.CONFLICT_VERSION, 'conflictVersion'],
                ['access', SEGMENT_FILES.CONFLICT_ACCESS, 'conflictAccess'],
                ['alias', SEGMENT_FILES.CONFLICT_ALIAS, 'conflictAlias']
            ])('should throw a conflicting implementation error when segments configure an implementation with a different %s', async (_, filename, segmentName) =>
            {
                const promise = reader.readAll([SEGMENT_FILES.CONFIGURED, filename]);

                await expect(promise).rejects.toEqual(new ConflictingImplementation(FILENAMES.MATH, 'add', 'configured', segmentName));
            });

            it('should read segments that contain the same procedure through different modules', async () =>
            {
                const segmentation = await reader.readAll([SEGMENT_FILES.DIRECTORY, SEGMENT_FILES.DIRECT_GREET]);

                expect(segmentation.segments[0].hasProcedure('domain/greet')).toBeTruthy();
                expect(segmentation.segments[1].hasProcedure('domain/greet')).toBeTruthy();
            });

            it.each([
                ['a version in another segment', SEGMENT_FILES.SPLIT_FIRST, 'splitFirst', SEGMENT_FILES.SPLIT_SECOND, 'splitSecond'],
                ['another function with the same version', SEGMENT_FILES.SPLIT_FIRST, 'splitFirst', SEGMENT_FILES.SPLIT_SAME_VERSION, 'splitSameVersion'],
                ['a missing version', SEGMENT_FILES.VERSIONS, 'versions', SEGMENT_FILES.SPLIT_FIRST, 'splitFirst']
            ])('should throw a conflicting procedure error when segments contain a procedure with %s', async (_, filename, segmentName, otherFilename, otherSegmentName) =>
            {
                const promise = reader.readAll([filename, otherFilename]);

                await expect(promise).rejects.toEqual(new ConflictingProcedure('domain/add', segmentName, otherSegmentName));
            });

            it('should read an empty segmentation without segment files', async () =>
            {
                const segmentation = await reader.readAll([]);

                expect(segmentation.segments).toHaveLength(0);
            });
        });

        describe('modules', () =>
        {
            it('should register a segmented module with its imports', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.CONFIGURED);

                const module = segment.getModule(FILENAMES.MATH) as Module;

                expect(segment.modules).toHaveLength(1);
                expect(module.segmented).toBeTruthy();
                expect(module.location).toBe('domain');
                expect(Object.keys(module.imports)).toEqual(['add', 'minus']);
            });

            it('should resolve a folder to its index module', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.DIRECTORY);

                const hasModule = segment.hasModule(FILENAMES.INDEX);

                expect(hasModule).toBeTruthy();
            });

            it('should normalize the module filename and import keys', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.NOTATION);

                const module = segment.getModule(FILENAMES.MATH) as Module;

                expect(segment.modules).toHaveLength(1);
                expect(Object.keys(module.imports)).toEqual(['add']);
                expect(segment.hasProcedure('domain/add')).toBeTruthy();
            });

            it('should register the re-exporting modules as unsegmented with the import access', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.DIRECTORY);

                const module = segment.getModule(FILENAMES.GREET) as Module;

                expect(segment.modules).toHaveLength(2);
                expect(segment.getSegmentedModules()).toEqual([segment.getModule(FILENAMES.INDEX)]);
                expect(module.segmented).toBeFalsy();
                expect(module.imports).toEqual({ default: { access: 'public' } });
                expect(module.members).toHaveLength(0);
            });

            it('should register all modules in a re-export chain', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.ROOT);

                const filenames = segment.modules.map(module => module.filename);

                expect(filenames).toEqual([FILENAMES.ROOT, FILENAMES.INDEX, FILENAMES.GREET]);
                expect(segment.getSegmentedModules()).toEqual([segment.getModule(FILENAMES.ROOT)]);
            });

            it.each([
                ['first', SEGMENT_FILES.RE_EXPORT_FIRST],
                ['last', SEGMENT_FILES.RE_EXPORT_LAST]
            ])('should keep the configured imports of a segmented module when its re-exporting module is listed %s', async (_, filename) =>
            {
                const segment = await readSegment(filename);

                const module = segment.getModule(FILENAMES.GREET) as Module;
                const implementation = segment.getProcedure('domain/welcome')?.implementations[0];

                expect(module.segmented).toBeTruthy();
                expect(module.imports).toEqual({ default: { as: 'welcome', access: 'protected', version: '1.2.0' } });
                expect(implementation?.access).toBe('protected');
                expect(implementation?.version).toBe('1.2.0');
                expect(segment.hasProcedure('domain/greet')).toBeTruthy();
            });
        });

        describe('procedures', () =>
        {
            it('should register a procedure with the default access and version', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.DEFAULTS);

                const procedure = segment.getProcedure('domain/add');
                const implementation = procedure?.implementations[0];

                expect(segment.procedures).toHaveLength(1);
                expect(procedure?.implementations).toHaveLength(1);
                expect(implementation?.id).toBe('$1');
                expect(implementation?.importKey).toBe('add');
                expect(implementation?.fqn).toBe('domain/add');
                expect(implementation?.access).toBe('private');
                expect(implementation?.version).toBe('0.0.0');
                expect(implementation?.model).toBeInstanceOf(ESFunction);
                expect(implementation?.model.identifier).toBe('add');
            });

            it('should register procedures with the configured access, version and name', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.CONFIGURED);

                const add = segment.getProcedure('domain/add')?.implementations[0];
                const deduct = segment.getProcedure('domain/deduct')?.implementations[0];

                expect(segment.procedures).toHaveLength(2);
                expect(add?.id).toBe('$1');
                expect(add?.access).toBe('public');
                expect(add?.version).toBe('1.2.3');
                expect(deduct?.id).toBe('$2');
                expect(deduct?.importKey).toBe('minus');
                expect(deduct?.access).toBe('protected');
                expect(deduct?.version).toBe('0.0.0');
                expect(deduct?.model.identifier).toBe('subtract');
            });

            it('should name a procedure after its declaration when it is exported under an alias', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.CLASSES);

                const hasProcedure = segment.hasProcedure('domain/subtract');

                expect(hasProcedure).toBeTruthy();
            });

            it('should register implementations with the same name under one procedure', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.VERSIONS);

                const procedure = segment.getProcedure('domain/add');
                const versions = procedure?.implementations.map(implementation => implementation.version);
                const importKeys = procedure?.implementations.map(implementation => implementation.importKey);

                expect(segment.procedures).toHaveLength(1);
                expect(versions).toEqual(['1.0.0', '2.0.0']);
                expect(importKeys).toEqual(['add', 'minus']);
            });

            it('should add the implementations to the module members', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.CONFIGURED);

                const module = segment.getModule(FILENAMES.MATH) as Module;

                expect(module.implementations).toHaveLength(2);
                expect(module.importsImplementation('add')).toBeTruthy();
                expect(module.importsImplementation('minus')).toBeTruthy();
            });
        });

        describe('classes', () =>
        {
            it('should register a class', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.CLASSES);

                const clazz = segment.classes[0] as Class;
                const module = segment.getModule(FILENAMES.MATH) as Module;

                expect(segment.classes).toHaveLength(1);
                expect(clazz.id).toBe('$1');
                expect(clazz.importKey).toBe('Calculator');
                expect(clazz.fqn).toBe('domain/Calculator');
                expect(clazz.model).toBeInstanceOf(ESClass);
                expect(module.classes).toEqual([clazz]);
                expect(module.implementations).toHaveLength(1);
            });
        });

        describe('fully qualified names', () =>
        {
            it('should prefix the name with the module location', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.DIRECTORY);

                const hasProcedure = segment.hasProcedure('domain/greet');

                expect(hasProcedure).toBeTruthy();
            });

            it('should use the location for a default export of an index module', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.INDEX_DEFAULT);

                const procedure = segment.getProcedure('shop');

                expect(segment.procedures).toHaveLength(1);
                expect(procedure?.implementations[0].model.identifier).toBe('order');
            });

            it('should prefix the name with the location for a default export of a module whose filename ends with index.js', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.REINDEX_DEFAULT);

                const procedure = segment.getProcedure('shop/reindex');

                expect(segment.procedures).toHaveLength(1);
                expect(procedure?.implementations[0].model.identifier).toBe('reindex');
            });

            it('should name an anonymous default export after its module filename', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.ANONYMOUS_DEFAULT);

                const hasProcedure = segment.hasProcedure('domain/report');

                expect(segment.procedures).toHaveLength(1);
                expect(hasProcedure).toBeTruthy();
            });

            it('should name an anonymous default export after its configured alias', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.ANONYMOUS_DEFAULT_ALIAS);

                const hasProcedure = segment.hasProcedure('domain/createReport');

                expect(segment.procedures).toHaveLength(1);
                expect(hasProcedure).toBeTruthy();
            });

            it('should name an anonymous default export in the root folder after its module filename', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.ANONYMOUS_ROOT);

                const hasProcedure = segment.hasProcedure('summary');

                expect(segment.procedures).toHaveLength(1);
                expect(hasProcedure).toBeTruthy();
            });

            it('should name a re-exported anonymous default export after the filename of its declaring module', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.ANONYMOUS_RE_EXPORT);

                const hasProcedure = segment.hasProcedure('reports/monthly');

                expect(segment.procedures).toHaveLength(1);
                expect(hasProcedure).toBeTruthy();
            });

            it('should use the name only for a module in the root folder', async () =>
            {
                const segment = await readSegment(SEGMENT_FILES.ROOT);

                const hasProcedure = segment.hasProcedure('greet');

                expect(segment.procedures).toHaveLength(1);
                expect(hasProcedure).toBeTruthy();
            });
        });

        describe('errors', () =>
        {
            it('should throw a function not async error when a function is not async', async () =>
            {
                const promise = reader.readAll([SEGMENT_FILES.SYNC]);

                await expect(promise).rejects.toEqual(new ReadingSegmentFailed(SEGMENT_FILES.SYNC, new FunctionNotAsync(FILENAMES.SYNC, 'syncGreet')));
            });

            it('should throw a duplicate implementation error when two implementations have the same name and version', async () =>
            {
                const promise = reader.readAll([SEGMENT_FILES.DUPLICATE_VERSION]);

                await expect(promise).rejects.toEqual(new ReadingSegmentFailed(SEGMENT_FILES.DUPLICATE_VERSION, new DuplicateImplementation('domain/add', '0.0.0')));
            });

            it('should throw an invalid access level error when an implementation has an unknown access level', async () =>
            {
                const promise = reader.readAll([SEGMENT_FILES.INVALID_ACCESS]);

                await expect(promise).rejects.toEqual(new ReadingSegmentFailed(SEGMENT_FILES.INVALID_ACCESS, new InvalidAccessLevel(FILENAMES.MATH, 'add', 'Public')));
            });

            it('should throw an invalid version error when an implementation has a version that cannot be parsed', async () =>
            {
                const promise = reader.readAll([SEGMENT_FILES.INVALID_VERSION]);

                await expect(promise).rejects.toEqual(new ReadingSegmentFailed(SEGMENT_FILES.INVALID_VERSION, new InvalidVersion(FILENAMES.MATH, 'add', '1.2.3.4')));
            });

            it('should throw an invalid module export error when the export is not a function or class', async () =>
            {
                const promise = reader.readAll([SEGMENT_FILES.VALUES]);

                await expect(promise).rejects.toEqual(new ReadingSegmentFailed(SEGMENT_FILES.VALUES, new InvalidModuleExport(FILENAMES.VALUES, 'value')));
            });

            it('should throw a module not found error when the module does not exist', async () =>
            {
                const promise = reader.readAll([SEGMENT_FILES.MISSING_MODULE]);

                await expect(promise).rejects.toEqual(new ReadingSegmentFailed(SEGMENT_FILES.MISSING_MODULE, new ModuleNotFound(FILENAMES.MISSING)));
            });

            it('should throw a file not loaded error when the segment file does not exist', async () =>
            {
                const fileNotFound = new FileNotFound(SEGMENT_FILES.MISSING);

                const promise = reader.readAll([SEGMENT_FILES.MISSING]);

                await expect(promise).rejects.toEqual(new ReadingSegmentFailed(SEGMENT_FILES.MISSING, new FileNotLoaded(SEGMENT_FILES.MISSING, fileNotFound)));
                await expect(promise).rejects.toHaveProperty('cause.cause', fileNotFound);
            });

            it('should throw a file not loaded error when the segment file is not valid JSON', async () =>
            {
                const promise = reader.readAll([SEGMENT_FILES.INVALID_JSON]);

                // The JSON parse message is engine specific, so only the type of the cause is checked.
                await expect(promise).rejects.toThrow(new ReadingSegmentFailed(SEGMENT_FILES.INVALID_JSON, undefined));
                await expect(promise).rejects.toHaveProperty('cause', expect.any(FileNotLoaded));
                await expect(promise).rejects.toHaveProperty('cause.cause', expect.any(SyntaxError));
            });

            it('should throw an invalid filename error when the segment filename has no file name', async () =>
            {
                const promise = reader.readAll([SEGMENT_FILES.TRAILING_SLASH]);

                await expect(promise).rejects.toEqual(new ReadingSegmentFailed(SEGMENT_FILES.TRAILING_SLASH, new InvalidFilename(SEGMENT_FILES.TRAILING_SLASH)));
            });

            // TODO: Add tests for module filenames with a leading slash once the file manager accepts them
        });
    });
});
