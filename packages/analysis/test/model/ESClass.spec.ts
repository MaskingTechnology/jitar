
import { describe, expect, it } from 'vitest';

import { ESClass, ESField, ESConstructor, ESMethod, ESGeneratorMethod, ESGetter, ESSetter } from '../../src/model';

import { CLASSES, FIELDS } from './fixtures';

const personClass = CLASSES.PERSON;
const customerClass = CLASSES.CUSTOMER;
const anonymousClass = CLASSES.ANONYMOUS;
const staticMembersClass = CLASSES.STATIC_MEMBERS;

describe('model/ESClass', () =>
{
    describe('.construct', () =>
    {
        it('should find the constructor member', () =>
        {
            const construct = personClass.construct;

            expect(construct).toBeInstanceOf(ESConstructor);
            expect(construct?.parameters).toHaveLength(1);
        });

        it('should not find a constructor in a class without one', () =>
        {
            const construct = customerClass.construct;

            expect(construct).toBeUndefined();
        });
    });

    describe('.fields', () =>
    {
        it('should filter field members', () =>
        {
            const fields = personClass.fields;

            expect(fields).toHaveLength(4);
            expect(fields[0]).toBeInstanceOf(ESField);
            expect(fields[0].identifier).toEqual('name');
            expect(fields[1]).toBeInstanceOf(ESField);
            expect(fields[1].identifier).toEqual('age');
            expect(fields[2]).toBeInstanceOf(ESField);
            expect(fields[2].identifier).toEqual('length');
            expect(fields[3]).toBeInstanceOf(ESField);
            expect(fields[3].identifier).toEqual('secret');
        });

        it('should return no fields for a class without members', () =>
        {
            const fields = anonymousClass.fields;

            expect(fields).toHaveLength(0);
        });
    });

    describe('.getters', () =>
    {
        it('should filter getter members', () =>
        {
            const getters = personClass.getters;

            expect(getters).toHaveLength(2);
            expect(getters[0]).toBeInstanceOf(ESGetter);
            expect(getters[0].identifier).toEqual('name');
            expect(getters[1]).toBeInstanceOf(ESGetter);
            expect(getters[1].identifier).toEqual('age');
        });
    });

    describe('.setters', () =>
    {
        it('should filter setter members', () =>
        {
            const setters = personClass.setters;

            expect(setters).toHaveLength(1);
            expect(setters[0]).toBeInstanceOf(ESSetter);
            expect(setters[0].identifier).toEqual('age');
        });
    });

    describe('.methods', () =>
    {
        it('should filter method members, including generator methods', () =>
        {
            const methods = personClass.methods;

            expect(methods).toHaveLength(3);
            expect(methods[0]).toBeInstanceOf(ESMethod);
            expect(methods[0].identifier).toEqual('secretStuff');
            expect(methods[1]).toBeInstanceOf(ESMethod);
            expect(methods[1].identifier).toEqual('toString');
            expect(methods[2]).toBeInstanceOf(ESGeneratorMethod);
            expect(methods[2].identifier).toEqual('createJohn');
        });
    });

    describe('.publicFields', () =>
    {
        it('should filter public field members', () =>
        {
            const fields = personClass.publicFields;

            expect(fields).toHaveLength(1);
            expect(fields[0]).toBeInstanceOf(ESField);
            expect(fields[0].identifier).toEqual('length');
        });
    });

    describe('.publicGetters', () =>
    {
        it('should filter public getter members', () =>
        {
            const getters = personClass.publicGetters;

            expect(getters).toHaveLength(2);
            expect(getters[0].identifier).toEqual('name');
            expect(getters[1].identifier).toEqual('age');
        });
    });

    describe('.publicSetters', () =>
    {
        it('should filter public setter members', () =>
        {
            const setters = personClass.publicSetters;

            expect(setters).toHaveLength(1);
            expect(setters[0].identifier).toEqual('age');
        });
    });

    describe('.publicMethods', () =>
    {
        it('should filter public method members', () =>
        {
            const methods = personClass.publicMethods;

            expect(methods).toHaveLength(2);
            expect(methods[0].identifier).toEqual('toString');
            expect(methods[1].identifier).toEqual('createJohn');
        });
    });

    describe('.readable', () =>
    {
        it('should not return static members', () =>
        {
            const readable = staticMembersClass.readable;

            expect(readable.map(member => member.identifier)).toEqual(['label', 'title']);
            readable.forEach(member => expect(member.location).toBe('instance'));
        });

        it('should return all readable members', () =>
        {
            const readable = personClass.readable;

            expect(readable).toHaveLength(3);
            expect(readable[0]).toBeInstanceOf(ESField);
            expect(readable[0].identifier).toEqual('length');
            expect(readable[1]).toBeInstanceOf(ESGetter);
            expect(readable[1].identifier).toEqual('name');
            expect(readable[2]).toBeInstanceOf(ESGetter);
            expect(readable[2].identifier).toEqual('age');
        });
    });

    describe('.writable', () =>
    {
        it('should not return static members', () =>
        {
            const writable = staticMembersClass.writable;

            expect(writable.map(member => member.identifier)).toEqual(['label', 'title']);
            writable.forEach(member => expect(member.location).toBe('instance'));
        });

        it('should return all writable members', () =>
        {
            const writable = personClass.writable;

            expect(writable).toHaveLength(2);
            expect(writable[0]).toBeInstanceOf(ESField);
            expect(writable[0].identifier).toEqual('length');
            expect(writable[1]).toBeInstanceOf(ESSetter);
            expect(writable[1].identifier).toEqual('age');
        });
    });

    describe('.getMember(identifier)', () =>
    {
        it('should get a member by its identifier', () =>
        {
            const member = personClass.getMember('toString');

            expect(member).toBeInstanceOf(ESMethod);
            expect(member?.identifier).toEqual('toString');
        });

        it('should not get a non-existing member', () =>
        {
            const member = personClass.getMember('nonExisting');

            expect(member).toBeUndefined();
        });
    });

    describe('.hasMember(identifier)', () =>
    {
        it('should have an existing member', () =>
        {
            const result = personClass.hasMember('age');

            expect(result).toBeTruthy();
        });

        it('should not have a non-existing member', () =>
        {
            const result = personClass.hasMember('nonExisting');

            expect(result).toBeFalsy();
        });
    });

    describe('.getField(identifier)', () =>
    {
        it('should get a field by its identifier', () =>
        {
            const field = personClass.getField('name');

            expect(field).toBeInstanceOf(ESField);
            expect(field?.identifier).toEqual('name');
        });

        it('should not get a member that is not a field', () =>
        {
            const field = personClass.getField('toString');

            expect(field).toBeUndefined();
        });
    });

    describe('.hasField(identifier)', () =>
    {
        it('should have an existing field', () =>
        {
            const result = personClass.hasField('name');

            expect(result).toBeTruthy();
        });

        it('should not have a non-existing field', () =>
        {
            const result = personClass.hasField('createJohn');

            expect(result).toBeFalsy();
        });
    });

    describe('.getGetter(identifier)', () =>
    {
        it('should get a getter by its identifier', () =>
        {
            const getter = personClass.getGetter('name');

            expect(getter).toBeInstanceOf(ESGetter);
            expect(getter?.identifier).toEqual('name');
        });

        it('should not get a member that is not a getter', () =>
        {
            const getter = personClass.getGetter('length');

            expect(getter).toBeUndefined();
        });
    });

    describe('.hasGetter(identifier)', () =>
    {
        it('should have an existing getter', () =>
        {
            const result = personClass.hasGetter('name');

            expect(result).toBeTruthy();
        });

        it('should not have a non-existing getter', () =>
        {
            const result = personClass.hasGetter('createJohn');

            expect(result).toBeFalsy();
        });
    });

    describe('.getSetter(identifier)', () =>
    {
        it('should get a setter by its identifier', () =>
        {
            const setter = personClass.getSetter('age');

            expect(setter).toBeInstanceOf(ESSetter);
            expect(setter?.identifier).toEqual('age');
        });

        it('should not get a member that is not a setter', () =>
        {
            const setter = personClass.getSetter('name');

            expect(setter).toBeUndefined();
        });
    });

    describe('.hasSetter(identifier)', () =>
    {
        it('should have an existing setter', () =>
        {
            const result = personClass.hasSetter('age');

            expect(result).toBeTruthy();
        });

        it('should not have a non-existing setter', () =>
        {
            const result = personClass.hasSetter('name');

            expect(result).toBeFalsy();
        });
    });

    describe('.getMethod(identifier)', () =>
    {
        it('should get a method by its identifier', () =>
        {
            const method = personClass.getMethod('secretStuff');

            expect(method).toBeInstanceOf(ESMethod);
            expect(method?.identifier).toEqual('secretStuff');
        });

        it('should not get a member that is not a method', () =>
        {
            const method = personClass.getMethod('length');

            expect(method).toBeUndefined();
        });
    });

    describe('.hasMethod(identifier)', () =>
    {
        it('should have an existing method', () =>
        {
            const result = personClass.hasMethod('secretStuff');

            expect(result).toBeTruthy();
        });

        it('should not have a non-existing method', () =>
        {
            const result = personClass.hasMethod('name');

            expect(result).toBeFalsy();
        });
    });

    describe('.canRead(identifier)', () =>
    {
        it('should not read a static field or getter', () =>
        {
            expect(staticMembersClass.canRead('count')).toBeFalsy();
            expect(staticMembersClass.canRead('total')).toBeFalsy();
        });

        it('should read a public field', () =>
        {
            const canRead = personClass.canRead('length');

            expect(canRead).toBeTruthy();
        });

        it('should read a private field with getter', () =>
        {
            const canRead = personClass.canRead('name');

            expect(canRead).toBeTruthy();
        });

        it('should not read a private field without a getter', () =>
        {
            const canRead = personClass.canRead('secret');

            expect(canRead).toBeFalsy();
        });
    });

    describe('.canWrite(identifier)', () =>
    {
        it('should not write a static field or setter', () =>
        {
            expect(staticMembersClass.canWrite('count')).toBeFalsy();
            expect(staticMembersClass.canWrite('total')).toBeFalsy();
        });

        it('should write a public field', () =>
        {
            const canWrite = personClass.canWrite('length');

            expect(canWrite).toBeTruthy();
        });

        it('should write a private field with setter', () =>
        {
            const canWrite = personClass.canWrite('age');

            expect(canWrite).toBeTruthy();
        });

        it('should not write a private field without a setter', () =>
        {
            const canWrite = personClass.canWrite('secret');

            expect(canWrite).toBeFalsy();
        });
    });

    describe('.clone()', () =>
    {
        it('should clone the class with its members', () =>
        {
            const clone = personClass.clone();

            expect(clone).toBeInstanceOf(ESClass);
            expect(clone).not.toBe(personClass);
            expect(clone).toEqual(personClass);
            expect(clone.members).not.toBe(personClass.members);
            expect(clone.members[0]).not.toBe(personClass.members[0]);
            expect(clone.members[10]).toBeInstanceOf(ESGeneratorMethod);
        });

        it('should clone the class with its parent', () =>
        {
            const clone = customerClass.clone();

            expect(clone.identifier).toEqual('Customer');
            expect(clone.parent).toEqual('Person');
        });
    });

    describe('.toString()', () =>
    {
        it('should separate a field with an initializer ending with } from the next member', () =>
        {
            const clazz = new ESClass('Name', undefined, [FIELDS.OBJECT, FIELDS.PUBLIC]);

            const result = clazz.toString();

            expect(result).toBe('class Name{options={};name;}');
        });

        it('should print a class with a parent and members', () =>
        {
            const result = customerClass.toString();

            expect(result).toBe('class Customer extends Person{length;greet(){}}');
        });

        it('should print an anonymous class without members', () =>
        {
            const result = anonymousClass.toString();

            expect(result).toBe('class {}');
        });
    });
});
