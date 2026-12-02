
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

    elements: ESClassElement[];

    constructor(identifier: string | undefined, superClass: string | undefined, elements: ESClassElement[])
    {
        super();

        this.identifier = identifier;
        this.superClass = superClass;
        this.elements = elements;
    }

    // The names declared by the class, the same for all declarations (see ESVariable)
    get identifiers(): string[] { return this.identifier !== undefined ? [this.identifier] : []; }

    is(identifier: string): boolean
    {
        return this.identifier === identifier;
    }

    get construct() { return this.elements.find(element => element instanceof ESConstructor); }

    get fields() { return this.elements.filter(element => element instanceof ESField); }

    get getters() { return this.elements.filter(element => element instanceof ESGetter); }

    get setters() { return this.elements.filter(element => element instanceof ESSetter); }

    get methods() { return this.elements.filter(element => element instanceof ESMethod); }

    get staticBlocks() { return this.elements.filter(element => element instanceof ESStaticBlock); }

    get publicFields() { return this.fields.filter(element => element.isPrivate === false); }

    get publicGetters() { return this.getters.filter(element => element.isPrivate === false); }

    get publicSetters() { return this.setters.filter(element => element.isPrivate === false); }

    get publicMethods() { return this.methods.filter(element => element.isPrivate === false); }

    // Readable and writable describe instances, static elements belong to the class itself

    get readable(): ESReadableClassElement[]
    {
        return [...this.publicFields, ...this.publicGetters].filter(element => element.isStatic === false);
    }

    get writable(): ESWritableClassElement[]
    {
        return [...this.publicFields, ...this.publicSetters].filter(element => element.isStatic === false);
    }

    getElement(key: string): ESClassElement | undefined
    {
        return this.elements.find(element => element.is(key));
    }

    hasElement(key: string): boolean
    {
        return this.elements.some(element => element.is(key));
    }

    getField(key: string): ESField | undefined
    {
        return this.fields.find(element => element.is(key));
    }

    hasField(key: string): boolean
    {
        return this.fields.some(element => element.is(key));
    }

    getGetter(key: string): ESGetter | undefined
    {
        return this.getters.find(element => element.is(key));
    }

    hasGetter(key: string): boolean
    {
        return this.getters.some(element => element.is(key));
    }

    getSetter(key: string): ESSetter | undefined
    {
        return this.setters.find(element => element.is(key));
    }

    hasSetter(key: string): boolean
    {
        return this.setters.some(element => element.is(key));
    }

    getMethod(key: string): ESMethod | undefined
    {
        return this.methods.find(element => element.is(key));
    }

    hasMethod(key: string): boolean
    {
        return this.methods.some(element => element.is(key));
    }

    canRead(key: string): boolean
    {
        return this.readable.some(element => element.is(key));
    }

    canWrite(key: string): boolean
    {
        return this.writable.some(element => element.is(key));
    }

    clone(): ESClass
    {
        const elements = this.elements.map(element => element.clone());

        return new ESClass(this.identifier, this.superClass, elements);
    }

    toString(): string
    {
        const identifier = this.identifier ?? '';
        const infix = this.superClass !== undefined ? ` extends ${this.superClass}` : '';
        const elements = this.elements.map(element => element.toString());

        return `class ${identifier}${infix}{${elements.join('')}}`;
    }
}
