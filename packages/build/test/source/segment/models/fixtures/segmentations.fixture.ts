
import { Segmentation } from '../../../../../src/source';

import { SEGMENTS } from './segments.fixture';

const emptySegmentation = new Segmentation([]);
const bankSegmentation = new Segmentation([SEGMENTS.BANK]);
const bankAuditSegmentation = new Segmentation([SEGMENTS.BANK, SEGMENTS.AUDIT]);
const classSegmentation = new Segmentation([SEGMENTS.CLASS]);
const tracedSegmentation = new Segmentation([SEGMENTS.TRACED]);
const mixedSegmentation = new Segmentation([SEGMENTS.CLASS, SEGMENTS.BANK, SEGMENTS.TRACED]);

export const SEGMENTATIONS =
{
    EMPTY: emptySegmentation,
    BANK: bankSegmentation,
    BANK_AUDIT: bankAuditSegmentation,
    CLASS: classSegmentation,
    TRACED: tracedSegmentation,
    MIXED: mixedSegmentation
};
