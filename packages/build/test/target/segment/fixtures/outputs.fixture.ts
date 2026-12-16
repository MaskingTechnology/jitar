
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

const unscopedSegment = orderSegment.replace('order.order.js', 'order.js');

// The unsegmented format module is not imported
const unsegmentedModuleSegment = [
    runtimeImport,
    'import {getReport as $1} from \'./domain/report.unsegmented.js\';',
    segmentExport,
    'const segment=new Segment("unsegmented")',
    '\t.addProcedure(new Procedure("domain/getReport")',
    '\t\t.addImplementation(new Implementation(new Version(0, 0, 0), "protected", [new NamedParameter("id", false)], $1))',
    '\t);'
].join('\n');

// Without implementations, the segment module is not imported
const classOnlySegment = [
    runtimeImport,
    'import {Receipt as $1} from \'./domain/order.js\';',
    segmentExport,
    'const segment=new Segment("classOnly")',
    '\t.addClass(new Class("domain/Receipt", $1));'
].join('\n');

// The segmented module is still imported for its side effects
const noMembersSegment = [
    runtimeImport,
    'import \'./domain/report.noMembers.js\';',
    segmentExport,
    'const segment=new Segment("noMembers");'
].join('\n');

const versionedSegment = [
    runtimeImport,
    'import {getReport as $1} from \'./domain/report.versioned.js\';',
    'import {getReport as $2} from \'./domain/reportV2.versioned.js\';',
    segmentExport,
    'const segment=new Segment("versioned")',
    '\t.addProcedure(new Procedure("domain/getReport")',
    '\t\t.addImplementation(new Implementation(new Version(1, 0, 0), "public", [new NamedParameter("id", false)], $1))',
    '\t\t.addImplementation(new Implementation(new Version(2, 1, 3), "protected", [new NamedParameter("id", false), new NamedParameter("format", false)], $2))',
    '\t);'
].join('\n');

const parametersSegment = [
    runtimeImport,
    'import {search as $1} from \'./domain/search.parameters.js\';',
    segmentExport,
    'const segment=new Segment("parameters")',
    '\t.addProcedure(new Procedure("domain/search")',
    '\t\t.addImplementation(new Implementation(new Version(0, 0, 0), "public", [new ObjectParameter([new NamedParameter("limit", true)]), new ArrayParameter([new ArrayParameter([new NamedParameter("x", false), new NamedParameter("y", false)])]), new NamedParameter("...options", false)], $1))',
    '\t);'
].join('\n');

// Properties are identified by their key, nested destructured properties are named after their key
const propertiesSegment = [
    runtimeImport,
    'import {rename as $1} from \'./domain/rename.properties.js\';',
    segmentExport,
    'const segment=new Segment("properties")',
    '\t.addProcedure(new Procedure("domain/rename")',
    '\t\t.addImplementation(new Implementation(new Version(0, 0, 0), "public", [new ObjectParameter([new NamedParameter("name", false), new ObjectParameter([new NamedParameter("city", false)], "address", false), new ArrayParameter([new NamedParameter("first", false)], "tags", true)])], $1))',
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
    UNSCOPED_SEGMENT: unscopedSegment,
    UNSEGMENTED_MODULE_SEGMENT: unsegmentedModuleSegment,
    CLASS_ONLY_SEGMENT: classOnlySegment,
    NO_MEMBERS_SEGMENT: noMembersSegment,
    VERSIONED_SEGMENT: versionedSegment,
    PARAMETERS_SEGMENT: parametersSegment,
    PROPERTIES_SEGMENT: propertiesSegment,
    EMPTY_SEGMENT: emptySegment
};
