
import type { ESClass, ESFunction } from '@jitar/analysis';

import { Segment, SegmentClass, SegmentImplementation, SegmentModule } from '../../../../src/source';
import { SegmentProcedure } from '../../../../src/source/segment';

import { FILENAMES } from './filenames.fixture';
import { MODULES } from './modules.fixture';

const placeOrderModel = MODULES.ORDER.model.getFunction('placeOrder') as ESFunction;
const cancelOrderModel = MODULES.ORDER.model.getFunction('cancelOrder') as ESFunction;
const receiptModel = MODULES.ORDER.model.getClass('Receipt') as ESClass;
const getReportModel = MODULES.REPORT.model.getFunction('getReport') as ESFunction;
const getReportV2Model = MODULES.REPORT_V2.model.getFunction('getReport') as ESFunction;
const searchModel = MODULES.SEARCH.model.getFunction('search') as ESFunction;
const renameModel = MODULES.RENAME.model.getFunction('rename') as ESFunction;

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

// Contains a segmented module with an implementation and an unsegmented module that must not be imported
const unsegmentedModuleSegment = new Segment('unsegmented');
const unsegmentedReportModule = new SegmentModule(FILENAMES.REPORT_MODULE, 'domain', { getReport: { access: 'protected' } }, true);
const unsegmentedFormatModule = new SegmentModule(FILENAMES.FORMAT_MODULE, 'shared', {}, false);

addImplementation(unsegmentedModuleSegment, unsegmentedReportModule, new SegmentImplementation('$1', 'getReport', 'domain/getReport', 'protected', '0.0.0', getReportModel));

unsegmentedModuleSegment.setModule(unsegmentedReportModule);
unsegmentedModuleSegment.setModule(unsegmentedFormatModule);

// Contains a segmented module with a class only
const classOnlySegment = new Segment('classOnly');
const classOnlyOrderModule = new SegmentModule(FILENAMES.ORDER_MODULE, 'domain', { Receipt: {} }, true);

addClass(classOnlySegment, classOnlyOrderModule, new SegmentClass('$1', 'Receipt', 'domain/Receipt', receiptModel));

classOnlySegment.setModule(classOnlyOrderModule);

// Contains a segmented module without classes and implementations
const noMembersSegment = new Segment('noMembers');
const noMembersReportModule = new SegmentModule(FILENAMES.REPORT_MODULE, 'domain', {}, true);

noMembersSegment.setModule(noMembersReportModule);

// Contains a procedure with two implementations from different modules
const versionedSegment = new Segment('versioned');
const versionedReportModule = new SegmentModule(FILENAMES.REPORT_MODULE, 'domain', { getReport: { access: 'public', version: '1.0.0' } }, true);
const versionedReportV2Module = new SegmentModule(FILENAMES.REPORT_V2_MODULE, 'domain', { getReport: { access: 'protected', version: '2.1.3' } }, true);
const getReportV1Implementation = new SegmentImplementation('$1', 'getReport', 'domain/getReport', 'public', '1.0.0', getReportModel);
const getReportV2Implementation = new SegmentImplementation('$2', 'getReport', 'domain/getReport', 'protected', '2.1.3', getReportV2Model);

versionedReportModule.addMember(getReportV1Implementation);
versionedReportV2Module.addMember(getReportV2Implementation);

versionedSegment.setProcedure(new SegmentProcedure('domain/getReport', [getReportV1Implementation, getReportV2Implementation]));
versionedSegment.setModule(versionedReportModule);
versionedSegment.setModule(versionedReportV2Module);

// Contains an implementation with nested destructured, optional destructured and rest parameters
const parametersSegment = new Segment('parameters');
const parametersSearchModule = new SegmentModule(FILENAMES.SEARCH_MODULE, 'domain', { search: { access: 'public' } }, true);

addImplementation(parametersSegment, parametersSearchModule, new SegmentImplementation('$1', 'search', 'domain/search', 'public', '0.0.0', searchModel));

parametersSegment.setModule(parametersSearchModule);

// Contains an implementation with renamed and nested destructured properties
const propertiesSegment = new Segment('properties');
const propertiesRenameModule = new SegmentModule(FILENAMES.RENAME_MODULE, 'domain', { rename: { access: 'public' } }, true);

addImplementation(propertiesSegment, propertiesRenameModule, new SegmentImplementation('$1', 'rename', 'domain/rename', 'public', '0.0.0', renameModel));

propertiesSegment.setModule(propertiesRenameModule);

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
    UNSEGMENTED_MODULE: unsegmentedModuleSegment,
    CLASS_ONLY: classOnlySegment,
    NO_MEMBERS: noMembersSegment,
    VERSIONED: versionedSegment,
    PARAMETERS: parametersSegment,
    PROPERTIES: propertiesSegment,
    EMPTY: emptySegment,
    OUTSIDE: outsideSegment,
    INVALID_VERSION: invalidVersionSegment
};
