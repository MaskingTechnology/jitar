
import { isCollectionOpen } from '../definitions/Collections';
import Dividers from '../definitions/Dividers';
import Groups from '../definitions/Groups';
import Keywords, { isContextualKeyword, isRootKeyword } from '../definitions/Keywords';
import Lists from '../definitions/Lists';
import Operators from '../definitions/Operators';
import Scopes from '../definitions/Scopes';
import TokenTypes from '../definitions/TokenTypes';

import type Token from '../models/Token';

const END_OF_EXPRESSION: string[] =
[
    Dividers.TERMINATOR, Dividers.SEPARATOR,
    Lists.CLOSE, Groups.CLOSE, Scopes.CLOSE
];

export default class TokenClassifier
{
    isIdentifier(token: Token): boolean
    {
        // Contextual keywords are also valid identifiers (e.g. async, get, set)

        return token.isType(TokenTypes.IDENTIFIER)
            || (token.isType(TokenTypes.KEYWORD) && isContextualKeyword(token.value));
    }

    isValue(token: Token): boolean
    {
        return token.isType(TokenTypes.LITERAL)
            || token.isType(TokenTypes.NUMBER)
            || token.isType(TokenTypes.BOOLEAN)
            || token.isType(TokenTypes.NOTHING)
            || token.hasValue(Keywords.NEW);
    }

    startsExpression(token: Token): boolean
    {
        // Root keywords start declarations and are dispatched before this check

        return this.isValue(token)
            || token.isType(TokenTypes.IDENTIFIER)
            || token.isType(TokenTypes.KEYWORD)
            || token.isType(TokenTypes.REGEX)
            || isCollectionOpen(token.value) // grouped expression, object or array
            || token.hasValue(Operators.NOT) // logical not
            || token.hasValue(Operators.SUBTRACT); // negative number
    }

    isEndOfExpression(token: Token): boolean
    {
        return END_OF_EXPRESSION.includes(token.value)
            || isRootKeyword(token.value);
    }
}
