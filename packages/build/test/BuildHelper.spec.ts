
import { beforeAll, describe, expect, it } from 'vitest';

import ApplicationModuleNotFound from '../src/errors/ApplicationModuleNotFound';
import ApplicationNotRead from '../src/errors/ApplicationNotRead';
import ApplicationSegmentNotFound from '../src/errors/ApplicationSegmentNotFound';
import ModuleNotFound from '../src/source/segment/errors/ModuleNotFound';
import ReadingSegmentFailed from '../src/source/segment/errors/ReadingSegmentFailed';

import { BUILD_HELPERS, FILENAMES, OUTPUTS, PATHS, SEGMENT_NAMES } from './fixtures';

const generalHelper = BUILD_HELPERS.GENERAL;
const unreadHelper = BUILD_HELPERS.UNREAD;

beforeAll(async () =>
{
    await generalHelper.readApplication();
});

describe('BuildHelper', () =>
{
    describe('.readApplication()', () =>
    {
        // Reading a valid application is already done before all tests

        it('should throw a reading segment failed error when a segment refers to a missing module', async () =>
        {
            const invalidSegmentsHelper = BUILD_HELPERS.INVALID_SEGMENTS;

            const promise = invalidSegmentsHelper.readApplication();

            await expect(promise).rejects.toEqual(new ReadingSegmentFailed(PATHS.INVALID_SEGMENT_FILE, new ModuleNotFound(FILENAMES.MISSING)));
        });
    });

    describe('.includesModule(filename)', () =>
    {
        it('should include a module of the application', () =>
        {
            const includesAccount = generalHelper.includesModule(FILENAMES.ACCOUNT);
            const includesTransfer = generalHelper.includesModule(FILENAMES.TRANSFER);

            expect(includesAccount).toBeTruthy();
            expect(includesTransfer).toBeTruthy();
        });

        it('should not include a module that is ignored by the configuration', () =>
        {
            const includesModule = generalHelper.includesModule(FILENAMES.IGNORED);

            expect(includesModule).toBeFalsy();
        });

        it('should not include a module that does not exist', () =>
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

    describe('.generateModuleCode(filename, segmentNames)', () =>
    {
        it('should generate local code for an unsegmented module', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.TRANSFER);

            expect(code).toBe(OUTPUTS.TRANSFER_LOCAL);
        });

        it('should generate the same local code for an unsegmented module with segment names', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.TRANSFER, [SEGMENT_NAMES.BANK]);

            expect(code).toBe(OUTPUTS.TRANSFER_LOCAL);
        });

        it('should generate local code for a segmented module when one of its segments is given', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.ACCOUNT, [SEGMENT_NAMES.OTHER, SEGMENT_NAMES.BANK]);

            expect(code).toBe(OUTPUTS.ACCOUNT_LOCAL);
        });

        it('should import implementations of the same segment from the segment module when one of its segments is given', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.PAYMENT, [SEGMENT_NAMES.BANK]);

            expect(code).toBe(OUTPUTS.PAYMENT_BANK);
        });

        it('should generate remote code for a segmented module that imports another segmented module', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.PAYMENT);

            expect(code).toBe(OUTPUTS.PAYMENT_REMOTE);
        });

        it('should generate remote code for a segmented module when none of its segments are given', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.ACCOUNT, [SEGMENT_NAMES.OTHER]);

            expect(code).toBe(OUTPUTS.ACCOUNT_REMOTE);
        });

        it('should generate remote code for a segmented module without segment names', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.ACCOUNT);

            expect(code).toBe(OUTPUTS.ACCOUNT_REMOTE);
        });

        it('should generate local code for a segmented module without implementations when none of its segments are given', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.STATEMENT);

            expect(code).toBe(OUTPUTS.STATEMENT_LOCAL);
        });

        it('should generate local code for a module that is only part of a segment through a re-export', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.REPORT);

            expect(code).toBe(OUTPUTS.REPORT_LOCAL);
        });

        it('should generate remote code for a segmented module that re-exports an implementation', () =>
        {
            const code = generalHelper.generateModuleCode(FILENAMES.REPORTING_INDEX);

            expect(code).toBe(OUTPUTS.REPORTING_INDEX_REMOTE);
        });

        it('should throw an application module not found error when the module does not exist', () =>
        {
            const run = () => generalHelper.generateModuleCode(FILENAMES.MISSING);

            expect(run).toThrow(new ApplicationModuleNotFound(FILENAMES.MISSING));
        });

        it('should throw an application module not found error when the module is ignored', () =>
        {
            const run = () => generalHelper.generateModuleCode(FILENAMES.IGNORED);

            expect(run).toThrow(new ApplicationModuleNotFound(FILENAMES.IGNORED));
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
