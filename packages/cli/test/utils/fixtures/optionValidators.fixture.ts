
import ArgumentProcessor from '../../../src/ArgumentProcessor';
import OptionValidator from '../../../src/utils/OptionValidator';

import DummyCommand from '../../commands/fixtures/DummyCommand';

export const optionValidator = new OptionValidator();

export const VALIDATED_COMMANDS =
{
    OPTIONS: new DummyCommand('options', 'Command with options.',
    [
        { key: '--required', required: true, description: 'Required option' },
        { key: '--optional', required: false, description: 'Optional option' }
    ]),
    // Like the help command: a required positional declaration, which is not an option
    POSITIONAL: new DummyCommand('positional', 'Command with a positional argument.',
    [
        { key: '[name]', required: true, description: 'Positional argument' }
    ])
};

export const VALIDATED_ARGUMENTS =
{
    VALID: new ArgumentProcessor(['node', 'script', 'options', '--required=value', '--optional', 'value']),
    REQUIRED_ONLY: new ArgumentProcessor(['node', 'script', 'options', '--required', 'value']),
    UNKNOWN_OPTION: new ArgumentProcessor(['node', 'script', 'options', '--required=value', '--unknown=value']),
    MISSING_REQUIRED: new ArgumentProcessor(['node', 'script', 'options', '--optional=value']),
    MISSING_VALUE: new ArgumentProcessor(['node', 'script', 'options', '--required=value', '--optional']),
    MISSING_REQUIRED_VALUE: new ArgumentProcessor(['node', 'script', 'options', '--required', '--optional=value']),
    PLAIN: new ArgumentProcessor(['node', 'script', 'positional', 'other'])
};
