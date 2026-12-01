
import Coder from '../../../src/static/Coder';

import { TOKENS } from './tokens.fixture';

// Each coder gets its own copy of the tokens, because the coder mutates the given array

export const CODERS =
{
    EMPTY: new Coder(),
    DECLARATION: new Coder([...TOKENS.DECLARATION]),
    KEYWORD_BETWEEN_IDENTIFIERS: new Coder([...TOKENS.KEYWORD_BETWEEN_IDENTIFIERS]),
    KEYWORD_AFTER_KEYWORD: new Coder([...TOKENS.KEYWORD_AFTER_KEYWORD]),
    KEYWORD_BEFORE_BOOLEAN: new Coder([...TOKENS.KEYWORD_BEFORE_BOOLEAN]),
    KEYWORD_BEFORE_NOTHING: new Coder([...TOKENS.KEYWORD_BEFORE_NOTHING]),
    KEYWORD_BEFORE_LITERAL: new Coder([...TOKENS.KEYWORD_BEFORE_LITERAL]),
    KEYWORD_BEFORE_GROUP: new Coder([...TOKENS.KEYWORD_BEFORE_GROUP]),
    OPERATOR_AFTER_OPERATOR: new Coder([...TOKENS.OPERATOR_AFTER_OPERATOR]),
    APPEND_TARGET: new Coder([...TOKENS.SINGLE]),
    MERGE_TARGET: new Coder([...TOKENS.SINGLE]),
    MERGE_SOURCE: new Coder([...TOKENS.OTHER])
};
