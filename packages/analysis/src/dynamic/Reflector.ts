
import { ESBindingIdentifier, ESClass, type ESClassElement, ESConstructor, ESExpression, ESField, type ESFunction, ESGetter, ESMethod, ESModule, ESSetter, ESVariable, VariableKinds } from '../model';
import { Parser } from '../static';

import ClassMerger from './ClassMerger';

const REFLECTED_MEMBER_NAME = 'member';

export default class Reflector
{
    readonly #parser = new Parser();
    readonly #merger = new ClassMerger();

    fromModule(module: object, inherit = false): ESModule
    {
        const entries = Object.entries(module);
        const members = [];

        // Members are named after their export key, because that's how the module exposes them.

        for (const [key, member] of entries)
        {
            if (member instanceof Function && this.isClass(member))
            {
                const model = this.fromClass(member, inherit);
                model.identifier = key;

                members.push(model);
            }
            else if (member instanceof Function && this.isFunction(member))
            {
                const model = this.fromFunction(member);
                model.identifier = key;

                members.push(model);
            }
            else if (member === null || member === undefined || typeof member.toString === 'function')
            {
                // Values, arrow functions and objects are reflected as variables with their code as value

                const binding = new ESBindingIdentifier(key);
                const expression = new ESExpression(String(member));

                members.push(new ESVariable(VariableKinds.VAR, binding, expression));
            }
        }

        return new ESModule(members);
    }

    fromClass(clazz: Function, inherit = false): ESClass
    {
        const model = this.isClass(clazz)
            ? this.#reflectClassStatic(clazz)
            : this.#reflectClassDynamic(clazz);

        if (inherit === false)
        {
            return model;
        }

        const parentClazz = this.getParentClass(clazz);

        if (parentClazz === undefined || parentClazz.name === '')
        {
            return model;
        }

        const parentModel = this.fromClass(parentClazz, true);

        return this.#merger.merge(model, parentModel);
    }

    fromObject(object: object, inherit = true): ESClass
    {
        const clazz = this.getClass(object);

        return this.fromClass(clazz, inherit);
    }

    fromFunction(funktion: Function): ESFunction
    {
        const code = funktion.toString();

        return this.#parser.parseFunction(code);
    }

    createInstance(clazz: Function, args: unknown[] = []): object
    {
        return Reflect.construct(clazz, args);
    }

    getClass(object: object): Function
    {
        return object.constructor;
    }

    getParentClass(clazz: Function): Function | undefined
    {
        // A class without parent has the unnamed Function.prototype as parent.
        // Other prototypes (e.g. null after Object.setPrototypeOf) are not a class.

        const parent = Reflect.getPrototypeOf(clazz);

        return typeof parent === 'function' ? parent : undefined;
    }

    isClassObject(object: object): boolean
    {
        return this.isClass(object.constructor);
    }

    isFunctionObject(object: object): boolean
    {
        return this.isFunction(object.constructor);
    }

    isClass(clazz: Function): boolean
    {
        return clazz.toString().startsWith('class');
    }

    isFunction(clazz: Function): boolean
    {
        return clazz.toString().startsWith('function')
            || clazz.toString().startsWith('async function');
    }

    #reflectClassStatic(clazz: Function): ESClass
    {
        const code = clazz.toString();

        return this.#parser.parseClass(code);
    }

    #reflectClassDynamic(clazz: Function): ESClass
    {
        // The fields of a function based class only exist on its instances, so reflection constructs one
        // without arguments. This executes the constructor: it can have side effects and throws whatever
        // the constructor throws. Callers must only reflect classes they trust.

        const instance = this.createInstance(clazz);
        const elements = this.#getClassElements(clazz, instance);

        return new ESClass(clazz.name, undefined, elements);
    }

    #getClassElements(clazz: Function, instance: object): ESClassElement[]
    {
        const fields = this.#getClassFields(instance);
        const methods = this.#getClassMethods(clazz);

        return [...fields, ...methods];
    }

    #getClassFields(instance: object): ESField[]
    {
        const fieldNames = Object.getOwnPropertyNames(instance);

        const models = [];

        for (const fieldName of fieldNames)
        {
            const content = Reflect.get(instance, fieldName);
            const initializer = content !== undefined ? new ESExpression(String(content)) : undefined;
            const model = new ESField(fieldName, false, false, initializer);

            models.push(model);
        }

        return models;
    }

    #getClassMethods(clazz: Function): (ESConstructor | ESGetter | ESSetter | ESMethod )[]
    {
        const descriptions = Object.getOwnPropertyDescriptors(clazz.prototype);

        const models = [];

        for (const [name, description] of Object.entries(descriptions))
        {
            if (name === 'constructor')
            {
                // The constructor of a function based class is the class function itself
                const model = this.#reflectMember(clazz);

                models.push(new ESConstructor(model.parameters, model.body));

                continue;
            }

            if (description.get !== undefined)
            {
                const model = this.#reflectMember(description.get);

                models.push(new ESGetter(name, false, false, model.body));
            }

            if (description.set !== undefined)
            {
                const model = this.#reflectMember(description.set);

                models.push(new ESSetter(name, false, false, model.parameters[0], model.body));
            }

            if (description.value instanceof Function)
            {
                const model = this.#reflectMember(description.value);

                models.push(new ESMethod(name, false, false, model.parameters, model.body, model.isAsync));
            }
        }

        return models;
    }

    #reflectMember(member: Function): ESFunction
    {
        // Member functions can have different shapes, depending on how they are defined.
        // For example: 'function () {}', 'function Name() {}', 'get name() {}', 'async name() {}'.
        // They are normalized to a function declaration with a neutral name before parsing,
        // because member names can be keywords (e.g. constructor). The caller provides the real name.

        const code = member.toString();
        const prefix = code.startsWith('async') ? 'async function' : 'function';
        const signature = code.slice(code.indexOf('('));

        return this.#parser.parseFunction(`${prefix} ${REFLECTED_MEMBER_NAME}${signature}`);
    }
}
