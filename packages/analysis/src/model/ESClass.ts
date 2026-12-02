
import type ESClassElement from './ESClassElement';
import ESConstructor from './ESConstructor';
import ESGetter from './ESGetter';
import ESSetter from './ESSetter';
import ESMethod from './ESMethod';
import ESField from './ESField';
import ESStaticBlock from './ESStaticBlock';
import ESStatement from './ESStatement';

export type ESReadableClassElement = ESField | ESGetter;
export type ESWritableClassElement = ESField | ESSetter;

export default class ESClass extends ESStatement
{
    // Undefined for anonymous class expressions
    identifier: string | undefined;

    // The name of the extended class (class Name extends SuperClass)
    superClass: string | undefined;

    members: ESClassElement[];

    constructor(identifier: string | undefined, superClass: string | undefined, members: ESClassElement[])
    {
        super();

        this.identifier = identifier;
        this.superClass = superClass;
        this.members = members;
    }

    // The names declared by the class, the same for all declarations (see ESVariable)
    get identifiers(): string[] { return this.identifier !== undefined ? [this.identifier] : []; }

    is(identifier: string): boolean
    {
        return this.identifier === identifier;
    }

    get construct() { return this.members.find(member => member instanceof ESConstructor); }

    get fields() { return this.members.filter(member => member instanceof ESField); }

    get getters() { return this.members.filter(member => member instanceof ESGetter); }

    get setters() { return this.members.filter(member => member instanceof ESSetter); }

    get methods() { return this.members.filter(member => member instanceof ESMethod); }

    get staticBlocks() { return this.members.filter(member => member instanceof ESStaticBlock); }

    get publicFields() { return this.fields.filter(member => member.isPrivate === false); }

    get publicGetters() { return this.getters.filter(member => member.isPrivate === false); }

    get publicSetters() { return this.setters.filter(member => member.isPrivate === false); }

    get publicMethods() { return this.methods.filter(member => member.isPrivate === false); }

    // Readable and writable describe instances, static members belong to the class itself

    get readable(): ESReadableClassElement[]
    {
        return [...this.publicFields, ...this.publicGetters].filter(member => member.isStatic === false);
    }

    get writable(): ESWritableClassElement[]
    {
        return [...this.publicFields, ...this.publicSetters].filter(member => member.isStatic === false);
    }

    getMember(identifier: string): ESClassElement | undefined
    {
        return this.members.find(member => member.is(identifier));
    }

    hasMember(identifier: string): boolean
    {
        return this.members.some(member => member.is(identifier));
    }

    getField(identifier: string): ESField | undefined
    {
        return this.fields.find(member => member.is(identifier));
    }

    hasField(identifier: string): boolean
    {
        return this.fields.some(member => member.is(identifier));
    }

    getGetter(identifier: string): ESGetter | undefined
    {
        return this.getters.find(member => member.is(identifier));
    }

    hasGetter(identifier: string): boolean
    {
        return this.getters.some(member => member.is(identifier));
    }

    getSetter(identifier: string): ESSetter | undefined
    {
        return this.setters.find(member => member.is(identifier));
    }

    hasSetter(identifier: string): boolean
    {
        return this.setters.some(member => member.is(identifier));
    }

    getMethod(identifier: string): ESMethod | undefined
    {
        return this.methods.find(member => member.is(identifier));
    }

    hasMethod(identifier: string): boolean
    {
        return this.methods.some(member => member.is(identifier));
    }

    canRead(identifier: string): boolean
    {
        return this.readable.some(member => member.is(identifier));
    }

    canWrite(identifier: string): boolean
    {
        return this.writable.some(member => member.is(identifier));
    }

    clone(): ESClass
    {
        const members = this.members.map(member => member.clone());

        return new ESClass(this.identifier, this.superClass, members);
    }

    toString(): string
    {
        const identifier = this.identifier ?? '';
        const infix = this.superClass !== undefined ? ` extends ${this.superClass}` : '';
        const members = this.members.map(member => member.toString());

        return `class ${identifier}${infix}{${members.join('')}}`;
    }
}
