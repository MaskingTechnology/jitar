
import type { ESClass, ESFunction } from '@jitar/analysis';

import { Segment, SegmentClass, SegmentImplementation, SegmentModule } from '../../../../src/source';
import { SegmentProcedure } from '../../../../src/source/segment';

import { FILENAMES } from './filenames.fixture';
import { MODULES } from './modules.fixture';

const getBalanceModel = MODULES.ACCOUNT.model.getFunction('getBalance') as ESFunction;
const depositModel = MODULES.ACCOUNT.model.getFunction('deposit') as ESFunction;
const statementModel = MODULES.ACCOUNT.model.getClass('Statement') as ESClass;
const transferModel = MODULES.TRANSFER.model.getFunction('transfer') as ESFunction;
const createReportModel = MODULES.REPORT.model.getFunction('createReport') as ESFunction;
const summarizeModel = MODULES.REPORT.model.getFunction('summarize') as ESFunction;
const filterModel = MODULES.REPORT.model.getFunction('filter') as ESFunction;
const archiveModel = MODULES.REPORT.model.getFunction('archive') as ESFunction;
const renameModel = MODULES.REPORT.model.getFunction('rename') as ESFunction;

function createImplementation(segment: Segment, module: SegmentModule, implementation: SegmentImplementation): void
{
    module.addMember(implementation);

    segment.setProcedure(new SegmentProcedure(implementation.fqn, [implementation]));
}

// Contains the account module with a public and a private implementation,
// and the transfer module that imports one of the account implementations
const bankSegment = new Segment('bank');
const bankAccountModule = new SegmentModule(FILENAMES.ACCOUNT, 'domain', { getBalance: { access: 'public' }, deposit: {} }, true);
const bankTransferModule = new SegmentModule(FILENAMES.TRANSFER, 'domain', { transfer: { access: 'public' } }, true);

createImplementation(bankSegment, bankAccountModule, new SegmentImplementation('$1', 'getBalance', 'domain/getBalance', 'public', '0.0.0', getBalanceModel));
createImplementation(bankSegment, bankAccountModule, new SegmentImplementation('$2', 'deposit', 'domain/deposit', 'private', '0.0.0', depositModel));
createImplementation(bankSegment, bankTransferModule, new SegmentImplementation('$3', 'transfer', 'domain/transfer', 'public', '0.0.0', transferModel));

bankSegment.setModule(bankAccountModule);
bankSegment.setModule(bankTransferModule);

// Contains the account module with a public implementation that is also part of the bank segment
const auditSegment = new Segment('audit');
const auditAccountModule = new SegmentModule(FILENAMES.ACCOUNT, 'domain', { getBalance: { access: 'public' } }, true);

createImplementation(auditSegment, auditAccountModule, new SegmentImplementation('$1', 'getBalance', 'domain/getBalance', 'public', '0.0.0', getBalanceModel));

auditSegment.setModule(auditAccountModule);

// Contains the account module with a class only, so it has no implementations
const reportingSegment = new Segment('reporting');
const reportingAccountModule = new SegmentModule(FILENAMES.ACCOUNT, 'domain', { Statement: {} }, true);
const statementClass = new SegmentClass('$1', 'Statement', 'domain/Statement', statementModel);

reportingAccountModule.addMember(statementClass);
reportingSegment.setClass(statementClass);
reportingSegment.setModule(reportingAccountModule);

// Contains the report module with a default exported implementation
const reportDefaultSegment = new Segment('reportDefault');
const reportDefaultModule = new SegmentModule(FILENAMES.REPORT, 'domain', { default: { access: 'public' } }, true);

createImplementation(reportDefaultSegment, reportDefaultModule, new SegmentImplementation('$1', 'default', 'domain/createReport', 'public', '0.0.0', createReportModel));

reportDefaultSegment.setModule(reportDefaultModule);

// Contains the report module with an implementation that has destructured and default value parameters
const reportDestructuredSegment = new Segment('reportDestructured');
const reportDestructuredModule = new SegmentModule(FILENAMES.REPORT, 'domain', { summarize: { access: 'public' } }, true);

createImplementation(reportDestructuredSegment, reportDestructuredModule, new SegmentImplementation('$1', 'summarize', 'domain/summarize', 'public', '0.0.0', summarizeModel));

reportDestructuredSegment.setModule(reportDestructuredModule);

// Contains the report module with an implementation that has a rest parameter
const reportRestSegment = new Segment('reportRest');
const reportRestModule = new SegmentModule(FILENAMES.REPORT, 'domain', { filter: { access: 'public' } }, true);

createImplementation(reportRestSegment, reportRestModule, new SegmentImplementation('$1', 'filter', 'domain/filter', 'public', '0.0.0', filterModel));

reportRestSegment.setModule(reportRestModule);

// Contains the report module with an implementation that has renamed and nested destructured properties
const reportPropertiesSegment = new Segment('reportProperties');
const reportPropertiesModule = new SegmentModule(FILENAMES.REPORT, 'domain', { rename: { access: 'public' } }, true);

createImplementation(reportPropertiesSegment, reportPropertiesModule, new SegmentImplementation('$1', 'rename', 'domain/rename', 'public', '0.0.0', renameModel));

reportPropertiesSegment.setModule(reportPropertiesModule);

// Contains the report module with an implementation that is exported under an alias
const reportAliasSegment = new Segment('reportAlias');
const reportAliasModule = new SegmentModule(FILENAMES.REPORT, 'domain', { store: { access: 'public' } }, true);

createImplementation(reportAliasSegment, reportAliasModule, new SegmentImplementation('$1', 'store', 'domain/archive', 'public', '0.0.0', archiveModel));

reportAliasSegment.setModule(reportAliasModule);

export const SEGMENTS =
{
    BANK: bankSegment,
    AUDIT: auditSegment,
    REPORTING: reportingSegment,
    REPORT_DEFAULT: reportDefaultSegment,
    REPORT_DESTRUCTURED: reportDestructuredSegment,
    REPORT_REST: reportRestSegment,
    REPORT_PROPERTIES: reportPropertiesSegment,
    REPORT_ALIAS: reportAliasSegment
};
