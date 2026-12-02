
import { Divider } from '../definitions/Divider';
import { Group } from '../definitions/Group';
import { Keyword, isContextualKeyword, isRootKeyword } from '../definitions/Keyword';
import { List } from '../definitions/List';
import { Scope } from '../definitions/Scope';
import { TokenType } from '../definitions/TokenType';

import type Token from '../models/Token';

const END_OF_EXPRESSION =
[
    Divider.TERMINATOR, Divider.SEPARATOR,
    List.CLOSE, Group.CLOSE, Scope.CLOSE
];

export default class TokenClassifier
{
    isIdentifier(token: Token): boolean
    {
        // Contextual keywords are also valid identifiers (e.g. async, get, set)

        return token.isType(TokenType.IDENTIFIER)
            || (token.isType(TokenType.KEYWORD) && isContextualKeyword(token.value));
    }

    isValue(token: Token): boolean
    {
        return token.isType(TokenType.LITERAL)
            || token.isType(TokenType.NUMBER)
            || token.isType(TokenType.BOOLEAN)
            || token.isType(TokenType.NOTHING)
            || token.hasValue(Keyword.NEW);
    }

    isEndOfExpression(token: Token): boolean
    {
        return END_OF_EXPRESSION.includes(token.value)
            || isRootKeyword(token.value);
    }
}
