
import ClassResolver from '../../../src/interfaces/ClassResolver';

import { CLASSES } from './classes.fixture';
import { ERRORS } from './errors.fixture';

const classes = new Map<string, Function>([
    ['MessageError', ERRORS.MessageError],
    ['DefaultMessageError', ERRORS.DefaultMessageError],
    ['CodeError', ERRORS.CodeError],
    ['Data', CLASSES.Data],
    ['Constructed', CLASSES.Constructed],
    ['Nested', CLASSES.Nested],
    ['PrivateFieldClass', CLASSES.PrivateFieldClass],
    ['Rest', CLASSES.Rest],
    ['Destructured', CLASSES.Destructured],
    ['Event', CLASSES.GlobalNamed],
    ['Reflected', CLASSES.Reflected],
    // Resolves to a value that isn't a class
    ['NotAFunction', 42 as unknown as Function]
]);

class MockClassResolver implements ClassResolver
{
    resolveKey(clazz: Function): string | undefined
    {
        for (const [key, value] of classes)
        {
            if (value === clazz)
            {
                return key;
            }
        }

        return undefined;
    }

    resolveClass(key: string): Function | undefined
    {
        return classes.get(key);
    }
}

export const classResolver = new MockClassResolver();
