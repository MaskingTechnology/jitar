
import { beforeAll, describe, expect, it } from 'vitest';

import ApplicationModuleNotFound from '../src/errors/ApplicationModuleNotFound';
import ApplicationNotRead from '../src/errors/ApplicationNotRead';
import ApplicationSegmentNotFound from '../src/errors/ApplicationSegmentNotFound';
import MixedModule from '../src/errors/MixedModule';
import ReadingSegmentFailed from '../src/source/segment/errors/ReadingSegmentFailed';

import { BUILD_HELPERS, FILENAMES, OUTPUTS, SEGMENT_NAMES } from './fixtures';

const generalHelper = BUILD_HELPERS.GENERAL;
const unreadHelper = BUILD_HELPERS.UNREAD;

beforeAll(async () =>
{
    await generalHelper.readApplication();
});

describe('BuildHelper', () =>
{
    // The content of the code is covered by the generator tests,
    // the selection of segments by the segmentation tests,
    // and the reading of the application by the reader tests.

    describe('.readApplication()', () =>
    {
        // Reading a valid application is already done before all tests

        it('should throw a reading segment failed error when the application cannot be read', async () =>
        {
            const promise = BUILD_HELPERS.INVALID_SEGMENTS.readApplication();

            await expect(promise).rejects.toThrow(ReadingSegmentFailed);
        });
    });

    describe('.includesModule(filename)', () =>
    {
        it('should include a module of the application', () =>
        {
            const includesModule = generalHelper.includesModule(FILENAMES.ACCOUNT);

            expect(includesModule).toBeTruthy();
        });

        it('should not include a module that is not part of the application', () =>
        {
            const includesModule = generalHelper.includesModule(FILENAMES.MISSING);

            expect(includesModule).toBeFalsy();
        });

        it('should throw an application not read error when the application is not read', () =>
        {
            const run = () => unreadHelper.includesModule(FILENAMES.ACCOUNT);

            expect(run).toThrow(new ApplicationNotRead());
        });
    });

    describe('.ignoresModule(filename)', () =>
    {
        it('should ignore a module that matches an ignore pattern', () =>
        {
            const ignoresModule = generalHelper.ignoresModule(FILENAMES.IGNORED);

            expect(ignoresModule).toBeTruthy();
        });

        it('should ignore a matching module that does not exist', () =>
        {
            const ignoresModule = generalHelper.ignoresModule(FILENAMES.MISSING_IGNORED);

            expect(ignoresModule).toBeTruthy();
        });

        it('should not ignore other modules', () =>
        {
            const ignoresModule = generalHelper.ignoresModule(FILENAMES.MISSING);

            expect(ignoresModule).toBeFalsy();
        });
    });

    describe('.generateModuleCode(filename, segmentNames)', () =>
    {
        it('should generate remote code when none of the segments of the module are given', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.PAYMENT, [SEGMENT_NAMES.OTHER]);

            expect(code).toBe(OUTPUTS.PAYMENT_REMOTE);
        });

        it('should not generate code when one of the segments of the module is given', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.PAYMENT, [SEGMENT_NAMES.OTHER, SEGMENT_NAMES.BANK]);

            expect(code).toBeUndefined();
        });

        it('should not generate code when the given segments contain all procedures together', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.ARCHIVE, [SEGMENT_NAMES.ARCHIVING, SEGMENT_NAMES.REPORTING]);

            expect(code).toBeUndefined();
        });

        it('should not generate code for an unsegmented module', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.TRANSFER);

            expect(code).toBeUndefined();
        });

        it('should not generate code for a segmented module without implementations', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.STATEMENT);

            expect(code).toBeUndefined();
        });

        it('should throw a mixed module error when the given segments only contain some procedures', () =>
        {
            const run = () => generalHelper.generateModuleCode(FILENAMES.ARCHIVE, [SEGMENT_NAMES.ARCHIVING]);

            expect(run).toThrow(new MixedModule(FILENAMES.ARCHIVE));
        });

        it('should throw an application module not found error when the module is not part of the application', () =>
        {
            const run = () => generalHelper.generateModuleCode(FILENAMES.MISSING);

            expect(run).toThrow(new ApplicationModuleNotFound(FILENAMES.MISSING));
        });

        it('should throw an application not read error when the application is not read', () =>
        {
            const run = () => unreadHelper.generateModuleCode(FILENAMES.ACCOUNT);

            expect(run).toThrow(new ApplicationNotRead());
        });
    });

    describe('.generateSegmentCode(segmentName)', () =>
    {
        it('should generate the segment code', () =>
        {
            const code = generalHelper.generateSegmentCode(SEGMENT_NAMES.BANK);

            expect(code).toBe(OUTPUTS.BANK_SEGMENT);
        });

        it('should throw an application segment not found error when the segment does not exist', () =>
        {
            const run = () => generalHelper.generateSegmentCode(SEGMENT_NAMES.MISSING);

            expect(run).toThrow(new ApplicationSegmentNotFound(SEGMENT_NAMES.MISSING));
        });

        it('should throw an application not read error when the application is not read', () =>
        {
            const run = () => unreadHelper.generateSegmentCode(SEGMENT_NAMES.BANK);

            expect(run).toThrow(new ApplicationNotRead());
        });
    });
});
