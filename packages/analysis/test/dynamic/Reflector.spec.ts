
import { describe, expect, it } from 'vitest';

import { ESArrowFunction, ESClass, ESConstructor, ESFunction, ESGeneratorFunction, ESModule, ESVariable } from '../../src/model';
import { Reflector } from '../../src/dynamic';

import { CLASSES, FUNCTIONS, OBJECTS, MODULES, VALUES } from './fixtures';

const reflector = new Reflector();

describe('dynamic/Reflector', () =>
{
    describe('.fromModule(module, inherit)', () =>
    {
        it('should get all elements from a module', () =>
        {
            const module = reflector.fromModule(MODULES.MIXED, false);
            const variables = module.variables;
            const functions = module.functions;
            const classes = module.classes;

            expect(module).toBeInstanceOf(ESModule);
            expect(module.statements).toHaveLength(3);

            expect(variables).toHaveLength(1);
            expect(variables[0]).toBeInstanceOf(ESVariable);
            expect(variables[0].identifiers).toEqual(['johnDoe']);
            expect(variables[0].kind).toBe('var');

            expect(functions).toHaveLength(1);
            expect(functions[0].identifier).toBe('requiredFunction');

            // Classes are named after their export key, not their own name (Child)
            expect(classes).toHaveLength(1);
            expect(classes[0].identifier).toBe('Person');
        });

        it('should reflect null and undefined elements as variables', () =>
        {
            const module = reflector.fromModule(MODULES.SPECIAL);

            expect(module.getVariable('nothing')?.initializer?.toString(false)).toBe('null');
            expect(module.getVariable('missing')?.initializer?.toString(false)).toBe('undefined');
        });

        it('should reflect async and generator functions as functions', () =>
        {
            const module = reflector.fromModule(MODULES.SPECIAL);

            expect(module.getFunction('load')).toBeInstanceOf(ESFunction);
            expect(module.getFunction('load')?.isAsync).toBeTruthy();

            expect(module.getFunction('numbers')).toBeInstanceOf(ESGeneratorFunction);
        });

        it('should reflect arrow functions as variables', () =>
        {
            const module = reflector.fromModule(MODULES.SPECIAL);

            expect(module.getVariable('sum')).toBeInstanceOf(ESVariable);
        });

        it('should name elements after their export key', () =>
        {
            const module = reflector.fromModule(MODULES.SPECIAL);

            expect(module.getFunction('load')?.identifier).toBe('load'); // Own name: asyncFunction
            expect(module.getFunction('numbers')?.identifier).toBe('numbers'); // Own name: generatorFunction
            expect(module.getClass('Base')?.identifier).toBe('Base'); // Own name: Parent
        });

        it('should get the inherited class elements when inherit is enabled', () =>
        {
            const module = reflector.fromModule(MODULES.MIXED, true);
            const classes = module.classes;

            expect(classes).toHaveLength(1);
            expect(classes[0].superClass).toBe('Parent');
            expect(classes[0].elements).toHaveLength(11);
        });

        it('should get an empty module from an empty object', () =>
        {
            const module = reflector.fromModule(MODULES.EMPTY);

            expect(module).toBeInstanceOf(ESModule);
            expect(module.statements).toHaveLength(0);
        });
    });

    describe('.fromClass(clazz, inherit)', () =>
    {
        it('should get class reflection model without parent elements from a class', () =>
        {
            const model = reflector.fromClass(CLASSES.CHILD, false);
            const fields = model.fields;
            const getters = model.getters;
            const setters = model.setters;
            const methods = model.methods;

            expect(model).toBeInstanceOf(ESClass);
            expect(model.identifier).toBe('Child');
            expect(model.superClass).toBe('Parent');
            expect(model.elements).toHaveLength(9);

            expect(model.construct).toBeInstanceOf(ESConstructor);
            expect(model.construct?.parameters).toHaveLength(4);

            expect(fields).toHaveLength(4);
            expect(fields[0].key).toBe('firstName');
            expect(fields[1].key).toBe('lastName');
            expect(fields[2].key).toBe('age');
            expect(fields[3].key).toBe('state');

            expect(getters).toHaveLength(2);
            expect(getters[0].key).toBe('fullName');
            expect(getters[1].key).toBe('age');

            expect(setters).toHaveLength(1);
            expect(setters[0].key).toBe('state');

            expect(methods).toHaveLength(1);
            expect(methods[0].key).toBe('toString');
        });

        it('should get class reflection model with parent elements from a class', () =>
        {
            const model = reflector.fromClass(CLASSES.CHILD, true);
            const fields = model.fields;
            const getters = model.getters;
            const setters = model.setters;
            const methods = model.methods;

            expect(model).toBeInstanceOf(ESClass);
            expect(model.identifier).toBe('Child');
            expect(model.superClass).toBe('Parent');
            expect(model.elements).toHaveLength(11);

            expect(model.construct).toBeInstanceOf(ESConstructor);
            expect(model.construct?.parameters).toHaveLength(4);

            expect(fields).toHaveLength(5);
            expect(fields[0].key).toBe('id');
            expect(fields[1].key).toBe('firstName');
            expect(fields[2].key).toBe('lastName');
            expect(fields[3].key).toBe('age');
            expect(fields[4].key).toBe('state');

            expect(getters).toHaveLength(2);
            expect(getters[0].key).toBe('fullName');
            expect(getters[1].key).toBe('age');

            expect(setters).toHaveLength(1);
            expect(setters[0].key).toBe('state');

            expect(methods).toHaveLength(2);
            expect(methods[0].key).toBe('speak');
            expect(methods[1].key).toBe('toString');
        });

        it('should get class reflection model from a class without parent', () =>
        {
            const model = reflector.fromClass(CLASSES.PARENT, true);

            expect(model.identifier).toBe('Parent');
            expect(model.superClass).toBeUndefined();
            expect(model.elements).toHaveLength(3);
        });

        it('should get class reflection model from a function based class', () =>
        {
            const model = reflector.fromClass(Error, true);
            const fields = model.fields;
            const methods = model.methods;

            expect(model.identifier).toBe('Error');
            expect(model.elements).toHaveLength(3);
            expect(model.construct).toBeInstanceOf(ESConstructor);

            expect(fields).toHaveLength(1);
            expect(fields[0].key).toBe('stack');

            expect(methods).toHaveLength(1);
            expect(methods[0].key).toBe('toString');
        });

        it('should get class reflection model from a class with function based parent class', () =>
        {
            const model = reflector.fromClass(CLASSES.CUSTOM_ERROR, true);
            const fields = model.fields;
            const getters = model.getters;
            const methods = model.methods;

            expect(model.identifier).toBe('CustomError');
            expect(model.superClass).toBe('Error');
            expect(model.elements).toHaveLength(5);

            expect(model.construct).toBeInstanceOf(ESConstructor);
            expect(model.construct?.parameters).toHaveLength(2);

            expect(fields).toHaveLength(2);
            expect(fields[0].key).toBe('stack');
            expect(fields[1].key).toBe('additional');

            expect(getters).toHaveLength(1);
            expect(getters[0].key).toBe('additional');

            expect(methods).toHaveLength(1);
            expect(methods[0].key).toBe('toString');
        });

        it('should get the constructor, accessors and methods of a function based class', () =>
        {
            const model = reflector.fromClass(CLASSES.LEGACY, false);

            expect(model.identifier).toBe('Legacy');

            expect(model.construct).toBeInstanceOf(ESConstructor);
            expect(model.construct?.parameters).toHaveLength(1);
            expect(model.construct?.parameters[0].toString()).toBe('name');

            expect(model.fields.map(field => field.key)).toEqual(['name']);
            expect(model.getters.map(getter => getter.key)).toEqual(['upper', 'lower']);
            expect(model.setters.map(setter => setter.key)).toEqual(['upper']);
            expect(model.setters[0].parameter.toString()).toBe('value');

            expect(model.methods.map(method => method.key)).toEqual(['greet', 'load']);
            expect(model.methods[0].isAsync).toBeFalsy();
            expect(model.methods[1].isAsync).toBeTruthy();
        });

        it('should construct a function based class and throw its constructor error', () =>
        {
            // Reflection executes the constructor without arguments (see SEC-01)
            const reflect = () => reflector.fromClass(CLASSES.GUARDED, false);

            expect(reflect).toThrow('An id is required');
        });

        it('should inherit the parent constructor for a class without constructor', () =>
        {
            const model = reflector.fromClass(CLASSES.INHERITING, true);

            expect(model.construct).toBeInstanceOf(ESConstructor);
            expect(model.construct?.parameters).toHaveLength(1);
            expect(model.construct?.parameters[0].toString()).toBe('id');
        });

        it('should inherit the constructor over multiple levels', () =>
        {
            const model = reflector.fromClass(CLASSES.INHERITING_DEEP, true);

            expect(model.construct).toBeInstanceOf(ESConstructor);
            expect(model.construct?.parameters).toHaveLength(1);
            expect(model.construct?.parameters[0].toString()).toBe('id');
        });

        it('should not inherit the parent constructor when inherit is disabled', () =>
        {
            const model = reflector.fromClass(CLASSES.INHERITING, false);

            expect(model.construct).toBeUndefined();
        });
    });

    describe('.fromObject(object, inherit)', () =>
    {
        it('should get class reflection model without parent elements from an object', () =>
        {
            const model = reflector.fromObject(OBJECTS.CLASS, false);

            expect(model).toBeInstanceOf(ESClass);
            expect(model.identifier).toBe('Child');
            expect(model.elements).toHaveLength(9);
        });

        it('should get class reflection model with parent elements from an object by default', () =>
        {
            const model = reflector.fromObject(OBJECTS.CLASS);

            expect(model.identifier).toBe('Child');
            expect(model.elements).toHaveLength(11);
        });

        it('should get class reflection model from a function based class object', () =>
        {
            const model = reflector.fromObject(OBJECTS.ERROR, true);

            expect(model.identifier).toBe('Error');
            expect(model.elements).toHaveLength(3);
        });

        it('should get class reflection model from a class object with function based parent class', () =>
        {
            const model = reflector.fromObject(OBJECTS.CUSTOM_ERROR, true);

            expect(model.identifier).toBe('CustomError');
            expect(model.elements).toHaveLength(5);
        });
    });

    describe('.fromFunction(funktion)', () =>
    {
        it('should get function reflection model', () =>
        {
            const model = reflector.fromFunction(FUNCTIONS.OPTIONAL_ARGS);
            const parameters = model.parameters;

            expect(model).toBeInstanceOf(ESFunction);
            expect(model.identifier).toBe('optionalFunction');
            expect(model.isAsync).toBe(false);
            expect(model.body.toString()).toBe('{\n\treturn a + b + c;\n}');

            expect(parameters).toHaveLength(3);

            expect(parameters[0].binding.toString()).toBe('a');
            expect(parameters[0].initializer).toBeUndefined();

            expect(parameters[1].binding.toString()).toBe('b');
            expect(parameters[1].initializer?.toString(false)).toBe('new Child(1, "Jane", "Doe", 42)');

            expect(parameters[2].binding.toString()).toBe('c');
            expect(parameters[2].initializer?.toString(false)).toBe('0');
        });

        it('should get async function reflection model', () =>
        {
            const model = reflector.fromFunction(FUNCTIONS.ASYNC);

            expect(model).toBeInstanceOf(ESFunction);
            expect(model.identifier).toBe('asyncFunction');
            expect(model.isAsync).toBe(true);
            expect(model.parameters).toHaveLength(1);
        });

        it('should get arrow function reflection model', () =>
        {
            const model = reflector.fromFunction(FUNCTIONS.ARROW);

            expect(model).toBeInstanceOf(ESArrowFunction);
            expect(model.identifier).toBeUndefined();
            expect(model.isAsync).toBe(false);
            expect(model.parameters.map(parameter => parameter.toString())).toEqual(['a', 'b']);
        });

        it('should get single parameter arrow function reflection model', () =>
        {
            const model = reflector.fromFunction(FUNCTIONS.ARROW_SINGLE_PARAMETER);

            expect(model).toBeInstanceOf(ESArrowFunction);
            expect(model.parameters.map(parameter => parameter.toString())).toEqual(['a']);
        });

        it('should get async arrow function reflection model', () =>
        {
            const model = reflector.fromFunction(FUNCTIONS.ARROW_ASYNC);

            expect(model).toBeInstanceOf(ESArrowFunction);
            expect(model.isAsync).toBe(true);
            expect(model.parameters).toHaveLength(1);
        });
    });

    describe('.createInstance(clazz, args)', () =>
    {
        it('should create an instance of a class with arguments', () =>
        {
            const instance = reflector.createInstance(CLASSES.CHILD, VALUES.CHILD_ARGUMENTS);

            expect(instance).toBeInstanceOf(CLASSES.CHILD);
            expect(instance).toHaveProperty('id', 1);
            expect(instance.toString()).toBe(VALUES.CHILD_DESCRIPTION);
        });

        it('should create an instance of a class without arguments', () =>
        {
            const instance = reflector.createInstance(CLASSES.EMPTY);

            expect(instance).toBeInstanceOf(CLASSES.EMPTY);
            expect(instance).toHaveProperty('value', 'empty');
        });
    });

    describe('.getClass(object)', () =>
    {
        it('should get the class of an object', () =>
        {
            const clazz = reflector.getClass(OBJECTS.CLASS);

            expect(clazz).toBe(CLASSES.CHILD);
        });

        it('should get the object class of a plain object', () =>
        {
            const clazz = reflector.getClass(OBJECTS.PLAIN);

            expect(clazz).toBe(Object);
        });
    });

    describe('.getParentClass(clazz)', () =>
    {
        it('should get the parent of a class', () =>
        {
            const parent = reflector.getParentClass(CLASSES.CHILD);

            expect(parent).toBe(CLASSES.PARENT);
        });

        it('should get an unnamed parent for a class without parent', () =>
        {
            const parent = reflector.getParentClass(CLASSES.PARENT);

            expect(parent).toBe(Function.prototype);
            expect(parent?.name).toBe('');
        });

        it('should get no parent for a function without prototype chain', () =>
        {
            const parent = reflector.getParentClass(CLASSES.ORPHAN);

            expect(parent).toBeUndefined();
        });
    });

    describe('.isClassObject(object)', () =>
    {
        it('should detect a class object', () =>
        {
            const isClassObject = reflector.isClassObject(OBJECTS.CLASS);

            expect(isClassObject).toBeTruthy();
        });

        it('should not detect a plain or function based object as class object', () =>
        {
            const isPlainClassObject = reflector.isClassObject(OBJECTS.PLAIN);
            const isErrorClassObject = reflector.isClassObject(OBJECTS.ERROR);

            expect(isPlainClassObject).toBeFalsy();
            expect(isErrorClassObject).toBeFalsy();
        });
    });

    describe('.isFunctionObject(object)', () =>
    {
        it('should detect a function based object', () =>
        {
            const isFunctionObject = reflector.isFunctionObject(OBJECTS.ERROR);

            expect(isFunctionObject).toBeTruthy();
        });

        it('should not detect a class object as function based object', () =>
        {
            const isFunctionObject = reflector.isFunctionObject(OBJECTS.CLASS);

            expect(isFunctionObject).toBeFalsy();
        });
    });

    describe('.isClass(clazz)', () =>
    {
        it('should detect a class', () =>
        {
            const isClass = reflector.isClass(CLASSES.CHILD);

            expect(isClass).toBeTruthy();
        });

        it('should not detect functions as class', () =>
        {
            const isFunctionClass = reflector.isClass(FUNCTIONS.REQUIRED_ARGS);
            const isErrorClass = reflector.isClass(Error);

            expect(isFunctionClass).toBeFalsy();
            expect(isErrorClass).toBeFalsy();
        });
    });

    describe('.isFunction(clazz)', () =>
    {
        it('should detect regular and async functions', () =>
        {
            const isRegularFunction = reflector.isFunction(FUNCTIONS.REQUIRED_ARGS);
            const isAsyncFunction = reflector.isFunction(FUNCTIONS.ASYNC);
            const isErrorFunction = reflector.isFunction(Error);

            expect(isRegularFunction).toBeTruthy();
            expect(isAsyncFunction).toBeTruthy();
            expect(isErrorFunction).toBeTruthy();
        });

        it('should not detect classes and arrow functions as function', () =>
        {
            const isClassFunction = reflector.isFunction(CLASSES.CHILD);
            const isArrowFunction = reflector.isFunction(FUNCTIONS.ARROW);

            expect(isClassFunction).toBeFalsy();
            expect(isArrowFunction).toBeFalsy();
        });
    });
});
