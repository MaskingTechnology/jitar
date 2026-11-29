
const runtimeImport = 'import {Segment,Class,Procedure,Implementation,Version,NamedParameter,ArrayParameter,ObjectParameter} from \'jitar\';';
const segmentExport = 'export {segment as default};';

// Classes are imported from the common module, implementations from the segment module.
// The unsegmented format module is not imported.
const orderSegment = [
    runtimeImport,
    'import {Receipt as $1} from \'./domain/order.js\';',
    'import {placeOrder as $2,cancelOrder as $3} from \'./domain/order.order.js\';',
    segmentExport,
    'const segment=new Segment("order")',
    '\t.addClass(new Class("domain/Receipt", $1))',
    '\t.addProcedure(new Procedure("domain/placeOrder")',
    '\t\t.addImplementation(new Implementation(new Version(1, 2, 0), "public", [new NamedParameter("customer", false), new ObjectParameter([new NamedParameter("items", false), new NamedParameter("total", false)]), new ArrayParameter([new NamedParameter("first", false), new NamedParameter("second", false)]), new NamedParameter("notes", true)], $2))',
    '\t)',
    '\t.addProcedure(new Procedure("domain/cancelOrder")',
    '\t\t.addImplementation(new Implementation(new Version(0, 0, 0), "private", [new NamedParameter("id", false)], $3))',
    '\t);'
].join('\n');

const reportingSegment = [
    runtimeImport,
    'import {getReport as $1} from \'./domain/report.reporting.js\';',
    segmentExport,
    'const segment=new Segment("reporting")',
    '\t.addProcedure(new Procedure("domain/getReport")',
    '\t\t.addImplementation(new Implementation(new Version(0, 0, 0), "protected", [new NamedParameter("id", false)], $1))',
    '\t);'
].join('\n');

const emptySegment = [
    runtimeImport,
    segmentExport,
    'const segment=new Segment("empty");'
].join('\n');

export const OUTPUTS =
{
    ORDER_SEGMENT: orderSegment,
    REPORTING_SEGMENT: reportingSegment,
    EMPTY_SEGMENT: emptySegment
};
