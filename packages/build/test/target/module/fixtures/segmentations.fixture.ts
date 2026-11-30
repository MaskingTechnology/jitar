
import { Segmentation } from '../../../../src/source';

import { SEGMENTS } from './segments.fixture';

const noSegmentation = new Segmentation([]);
const bankSegmentation = new Segmentation([SEGMENTS.BANK]);
const bankAuditSegmentation = new Segmentation([SEGMENTS.BANK, SEGMENTS.AUDIT]);
const reportDefaultSegmentation = new Segmentation([SEGMENTS.REPORT_DEFAULT]);

export const SEGMENTATIONS =
{
    NONE: noSegmentation,
    BANK: bankSegmentation,
    BANK_AUDIT: bankAuditSegmentation,
    REPORT_DEFAULT: reportDefaultSegmentation
};
