
import { Segment, SegmentClass, SegmentImplementation, SegmentModule } from '../../../../../src/source';

import { FILENAMES } from './filenames.fixture';
import { MODELS } from './models.fixture';

// Contains the account module with an implementation
const bankSegment = new Segment('bank');
const bankAccountModule = new SegmentModule(FILENAMES.ACCOUNT, 'domain', { getBalance: { access: 'public' } }, true);

bankAccountModule.addMember(new SegmentImplementation('$1', 'getBalance', 'domain/getBalance', 'public', '0.0.0', MODELS.GET_BALANCE));
bankSegment.setModule(bankAccountModule);

// Contains the account module with the same implementation as the bank segment
const auditSegment = new Segment('audit');
const auditAccountModule = new SegmentModule(FILENAMES.ACCOUNT, 'domain', { getBalance: { access: 'public' } }, true);

auditAccountModule.addMember(new SegmentImplementation('$1', 'getBalance', 'domain/getBalance', 'public', '0.0.0', MODELS.GET_BALANCE));
auditSegment.setModule(auditAccountModule);

// Contains the account module with a class only, so it has no implementations
const classSegment = new Segment('class');
const classAccountModule = new SegmentModule(FILENAMES.ACCOUNT, 'domain', { Statement: {} }, true);

classAccountModule.addMember(new SegmentClass('$1', 'Statement', 'domain/Statement', MODELS.STATEMENT));
classSegment.setModule(classAccountModule);

// Contains the reporting index module only through a re-export trace, so it has no members
const tracedSegment = new Segment('traced');
const tracedIndexModule = new SegmentModule(FILENAMES.REPORTING_INDEX, 'domain/reporting', {}, false);

tracedSegment.setModule(tracedIndexModule);

export const SEGMENTS =
{
    BANK: bankSegment,
    AUDIT: auditSegment,
    CLASS: classSegment,
    TRACED: tracedSegment
};
