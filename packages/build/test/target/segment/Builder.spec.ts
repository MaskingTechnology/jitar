
import { beforeEach, describe, expect, it } from 'vitest';

import { InvalidVersionNumber } from '@jitar/execution';
import { InvalidLocation } from '@jitar/sourcing';

import BuildingSegmentFailed from '../../../src/target/segment/errors/BuildingSegmentFailed';

import { APPLICATIONS, BUILDERS, FILENAMES, MESSAGES, OUTPUTS, SEGMENTS, fileSystem, writer } from './fixtures';

const builder = BUILDERS.GENERAL;

beforeEach(() =>
{
    fileSystem.clear();
    writer.clear();
});

describe('target/segment/Builder', () =>
{
    describe('.build(application)', () =>
    {
        it('should not write any segment file for an application without segments', async () =>
        {
            await builder.build(APPLICATIONS.UNSEGMENTED);

            expect(fileSystem.filenames).toHaveLength(0);
            expect(writer.messages).toHaveLength(0);
        });

        it('should write a segment file with its classes and procedures for a single segment', async () =>
        {
            await builder.build(APPLICATIONS.SINGLE_SEGMENT);

            expect(fileSystem.filenames).toEqual([FILENAMES.ORDER_SEGMENT]);
            expect(fileSystem.getContent(FILENAMES.ORDER_SEGMENT)).toBe(OUTPUTS.ORDER_SEGMENT);
        });

        it('should write a segment file for every segment', async () =>
        {
            await builder.build(APPLICATIONS.MULTI_SEGMENT);

            expect(fileSystem.filenames).toEqual([FILENAMES.ORDER_SEGMENT, FILENAMES.REPORTING_SEGMENT]);
            expect(fileSystem.getContent(FILENAMES.ORDER_SEGMENT)).toBe(OUTPUTS.ORDER_SEGMENT);
            expect(fileSystem.getContent(FILENAMES.REPORTING_SEGMENT)).toBe(OUTPUTS.REPORTING_SEGMENT);
        });

        it('should write a segment file for a segment without modules', async () =>
        {
            await builder.build(APPLICATIONS.EMPTY_SEGMENT);

            expect(fileSystem.filenames).toEqual([FILENAMES.EMPTY_SEGMENT]);
            expect(fileSystem.getContent(FILENAMES.EMPTY_SEGMENT)).toBe(OUTPUTS.EMPTY_SEGMENT);
        });

        it('should log the build of every segment', async () =>
        {
            await builder.build(APPLICATIONS.MULTI_SEGMENT);

            expect(writer.messages).toHaveLength(2);
            expect(writer.messages[0]).toMatch(MESSAGES.ORDER_BUILT);
            expect(writer.messages[1]).toMatch(MESSAGES.REPORTING_BUILT);
        });

        it('should log the build of a segment without modules', async () =>
        {
            await builder.build(APPLICATIONS.EMPTY_SEGMENT);

            expect(writer.messages).toHaveLength(1);
            expect(writer.messages[0]).toMatch(MESSAGES.EMPTY_BUILT);
        });

        it('should throw a building segment failed error when a segment file cannot be written', async () =>
        {
            const promise = builder.build(APPLICATIONS.OUTSIDE_SEGMENT);

            await expect(promise).rejects.toEqual(new BuildingSegmentFailed(SEGMENTS.OUTSIDE.name, new InvalidLocation(FILENAMES.OUTSIDE_SEGMENT)));
        });

        it('should throw a building segment failed error when a segment file cannot be generated', async () =>
        {
            const promise = builder.build(APPLICATIONS.INVALID_VERSION);

            await expect(promise).rejects.toEqual(new BuildingSegmentFailed(SEGMENTS.INVALID_VERSION.name, new InvalidVersionNumber('1.2.3.4')));
        });
    });
});
