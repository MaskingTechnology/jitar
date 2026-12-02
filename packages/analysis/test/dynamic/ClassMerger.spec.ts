
import { describe, expect, it } from 'vitest';

import { ESClass, ESConstructor } from '../../src/model';
import ClassMerger from '../../src/dynamic/ClassMerger';

import { CLASS_MODELS } from './fixtures';

const merger = new ClassMerger();

describe('dynamic/ClassMerger', () =>
{
    describe('.merge(model, parent)', () =>
    {
        it('should create a new class model with the identifier of the model and the parent', () =>
        {
            const merged = merger.merge(CLASS_MODELS.CHILD, CLASS_MODELS.PARENT);

            expect(merged).toBeInstanceOf(ESClass);
            expect(merged).not.toBe(CLASS_MODELS.CHILD);
            expect(merged.identifier).toBe('Child');
            expect(merged.superClass).toBe('Parent');
        });

        it('should keep the constructor of the model', () =>
        {
            const merged = merger.merge(CLASS_MODELS.CHILD, CLASS_MODELS.PARENT);

            expect(merged.construct).toBeInstanceOf(ESConstructor);
            expect(merged.construct?.parameters).toHaveLength(2);
        });

        it('should merge the fields with the model fields overriding the parent fields', () =>
        {
            const merged = merger.merge(CLASS_MODELS.CHILD, CLASS_MODELS.PARENT);
            const fields = merged.fields;

            expect(fields).toHaveLength(3);
            expect(fields[0]).toBe(CLASS_MODELS.PARENT.getMember('id'));
            expect(fields[1]).toBe(CLASS_MODELS.CHILD.getMember('name'));
            expect(fields[2]).toBe(CLASS_MODELS.CHILD.getMember('age'));
        });

        it('should merge the methods with the model methods overriding the parent methods', () =>
        {
            const merged = merger.merge(CLASS_MODELS.CHILD, CLASS_MODELS.PARENT);
            const methods = merged.methods;

            expect(methods).toHaveLength(2);
            expect(methods[0]).toBe(CLASS_MODELS.CHILD.methods[0]);
            expect(methods[0].identifier).toBe('speak');
            expect(methods[1].identifier).toBe('walk');
        });

        it('should merge the getters and setters separately', () =>
        {
            const merged = merger.merge(CLASS_MODELS.CHILD, CLASS_MODELS.PARENT);
            const getters = merged.getters;
            const setters = merged.setters;

            expect(getters).toHaveLength(1);
            expect(getters[0]).toBe(CLASS_MODELS.CHILD.getters[0]);

            expect(setters).toHaveLength(1);
            expect(setters[0]).toBe(CLASS_MODELS.PARENT.setters[0]);
        });

        it('should not change the given models', () =>
        {
            merger.merge(CLASS_MODELS.CHILD, CLASS_MODELS.PARENT);

            expect(CLASS_MODELS.CHILD.members).toHaveLength(6);
            expect(CLASS_MODELS.PARENT.members).toHaveLength(6);
        });

        it('should inherit the constructor of the parent when the model has none', () =>
        {
            const merged = merger.merge(CLASS_MODELS.INHERITING, CLASS_MODELS.PARENT);

            expect(merged.construct).toBe(CLASS_MODELS.PARENT.construct);
            expect(merged.construct?.parameters).toHaveLength(1);
        });

        it('should have no constructor when neither the model nor the parent has one', () =>
        {
            const merged = merger.merge(CLASS_MODELS.INHERITING, CLASS_MODELS.BASE);

            expect(merged.construct).toBeUndefined();
        });
    });
});
