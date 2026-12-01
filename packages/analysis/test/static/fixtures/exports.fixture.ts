
export const EXPORTS =
{
    EXPORT: 'export { member }',
    EXPORT_AS: 'export { member as alias }',
    EXPORT_DEFAULT: 'export default name',
    EXPORT_MULTIPLE: 'export { name, member }',
    EXPORT_MULTIPLE_AS: 'export { name, member as alias }',
    EXPORT_CLASS_DECLARATION: 'export class name {}',
    EXPORT_CLASS_EXTENDS_DECLARATION: 'export class name extends Parent {}',
    EXPORT_FIELD_DECLARATION: `export const name = 'value'`,
    EXPORT_FUNCTION_DECLARATION: 'export function name() {}',
    EXPORT_ASYNC_FUNCTION_DECLARATION: 'export async function name() {}',
    EXPORT_GENERATOR_DECLARATION: 'export function* name() {}',
    EXPORT_ASYNC_GENERATOR_DECLARATION: 'export async function* name() {}',
    EXPORT_DEFAULT_VALUE: 'export default 42',
    EXPORT_DEFAULT_INSTANCE: 'export default new Date()',
    EXPORT_DEFAULT_CALL: 'export default name()',
    EXPORT_DEFAULT_FUNCTION: 'export default function() {}',
    EXPORT_DEFAULT_ASYNC_FUNCTION: 'export default async function name() {}',
    EXPORT_DEFAULT_CLASS: 'export default class {}',
    EXPORT_DEFAULT_CLASS_EXTENDS: 'export default class extends Parent {}',
    REEXPORT_ALL: `export * from 'module'`,
    REEXPORT_ALL_AS: `export * as name from 'module'`,
    REEXPORT_MEMBER: `export { member } from 'module'`,
    MISSING_FROM_ALL: `export * 'module'`,
    MISSING_FROM_ALL_AS: `export * as name 'module'`
};
