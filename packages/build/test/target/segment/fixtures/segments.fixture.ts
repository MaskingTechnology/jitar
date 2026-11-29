
import type { ESClass, ESFunction } from '@jitar/analysis';

import { Segment, SegmentClass, SegmentImplementation, SegmentModule } from '../../../../src/source';
import { SegmentProcedure } from '../../../../src/source/segment';

import { FILENAMES } from './filenames.fixture';
import { MODULES } from './modules.fixture';

const placeOrderModel = MODULES.ORDER.model.getFunction('placeOrder') as ESFunction;
const cancelOrderModel = MODULES.ORDER.model.getFunction('cancelOrder') as ESFunction;
const receiptModel = MODULES.ORDER.model.getClass('Receipt') as ESClass;
const getReportModel = MODULES.REPORT.model.getFunction('getReport') as ESFunction;

function addImplementation(segment: Segment, module: SegmentModule, implementation: SegmentImplementation): void
{
    module.addMember(implementation);

    segment.setProcedure(new SegmentProcedure(implementation.fqn, [implementation]));
}

function addClass(segment: Segment, module: SegmentModule, clazz: SegmentClass): void
{
    module.addMember(clazz);

    segment.setClass(clazz);
}

// Contains a segmented module with a class and two implementations,
// and an unsegmented module that must not be imported
const orderSegment = new Segment('order');
const orderOrderModule = new SegmentModule(FILENAMES.ORDER_MODULE, 'domain', { placeOrder: { access: 'public', version: '1.2.0' }, cancelOrder: {}, Receipt: {} }, true);
const orderFormatModule = new SegmentModule(FILENAMES.FORMAT_MODULE, 'shared', {}, false);

addClass(orderSegment, orderOrderModule, new SegmentClass('$1', 'Receipt', 'domain/Receipt', receiptModel));
addImplementation(orderSegment, orderOrderModule, new SegmentImplementation('$2', 'placeOrder', 'domain/placeOrder', 'public', '1.2.0', placeOrderModel));
addImplementation(orderSegment, orderOrderModule, new SegmentImplementation('$3', 'cancelOrder', 'domain/cancelOrder', 'private', '0.0.0', cancelOrderModel));

orderSegment.setModule(orderOrderModule);
orderSegment.setModule(orderFormatModule);

// Contains a single segmented module with a single implementation
const reportingSegment = new Segment('reporting');
const reportingReportModule = new SegmentModule(FILENAMES.REPORT_MODULE, 'domain', { getReport: { access: 'protected' } }, true);

addImplementation(reportingSegment, reportingReportModule, new SegmentImplementation('$1', 'getReport', 'domain/getReport', 'protected', '0.0.0', getReportModel));

reportingSegment.setModule(reportingReportModule);

// Contains no modules at all
const emptySegment = new Segment('empty');

// Its name makes the segment file escape the target location
const outsideSegment = new Segment('../outside');

// Contains an implementation with a version that can't be parsed
const invalidVersionSegment = new Segment('invalid');
const invalidReportModule = new SegmentModule(FILENAMES.REPORT_MODULE, 'domain', { getReport: { version: '1.2.3.4' } }, true);

addImplementation(invalidVersionSegment, invalidReportModule, new SegmentImplementation('$1', 'getReport', 'domain/getReport', 'private', '1.2.3.4', getReportModel));

invalidVersionSegment.setModule(invalidReportModule);

export const SEGMENTS =
{
    ORDER: orderSegment,
    REPORTING: reportingSegment,
    EMPTY: emptySegment,
    OUTSIDE: outsideSegment,
    INVALID_VERSION: invalidVersionSegment
};
