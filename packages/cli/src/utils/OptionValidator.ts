
import type ArgumentProcessor from '../ArgumentProcessor';
import type Command from '../interfaces/Command';

import MissingArgument from '../errors/MissingArgument';
import MissingOptionValue from '../errors/MissingOptionValue';
import UnknownOption from '../errors/UnknownOption';

export default class OptionValidator
{
    validate(command: Command, args: ArgumentProcessor): void
    {
        const declaredKeys = new Set(command.options.map(option => option.key));

        for (const key of args.getOptionKeys())
        {
            if (declaredKeys.has(key) === false)
            {
                throw new UnknownOption(command.name, key);
            }

            if (args.getOptionalArgument(key) === undefined)
            {
                throw new MissingOptionValue(key);
            }
        }

        for (const option of command.options)
        {
            if (option.required && args.isOptionKey(option.key) && args.containsKey(option.key) === false)
            {
                throw new MissingArgument(option.key);
            }
        }
    }
}
