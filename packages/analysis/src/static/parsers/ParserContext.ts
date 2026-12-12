
import TokenClassifier from '../utils/TokenClassifier';

import BindingParser from './BindingParser';
import ClassParser from './ClassParser';
import CodeParser from './CodeParser';
import ExportParser from './ExportParser';
import FunctionParser from './FunctionParser';
import ImportParser from './ImportParser';
import SpecifierParser from './SpecifierParser';
import StatementParser from './StatementParser';
import VariableParser from './VariableParser';

export default class ParserContext
{
    // The grammar is recursive (e.g. a class field can be initialized with a class),
    // so the parsers can't depend on each other directly. Every parser gets this context
    // instead, and only uses it while parsing, so the creation order doesn't matter.

    readonly #classifier: TokenClassifier;

    readonly #statements: StatementParser;
    readonly #variables: VariableParser;
    readonly #bindings: BindingParser;
    readonly #functions: FunctionParser;
    readonly #classes: ClassParser;
    readonly #imports: ImportParser;
    readonly #exports: ExportParser;
    readonly #specifiers: SpecifierParser;
    readonly #code: CodeParser;

    constructor()
    {
        this.#classifier = new TokenClassifier();

        this.#statements = new StatementParser(this);
        this.#variables = new VariableParser(this);
        this.#bindings = new BindingParser(this);
        this.#functions = new FunctionParser(this);
        this.#classes = new ClassParser(this);
        this.#imports = new ImportParser(this);
        this.#exports = new ExportParser(this);
        this.#specifiers = new SpecifierParser();
        this.#code = new CodeParser(this);
    }

    get classifier() { return this.#classifier; }

    get statements() { return this.#statements; }

    get variables() { return this.#variables; }

    get bindings() { return this.#bindings; }

    get functions() { return this.#functions; }

    get classes() { return this.#classes; }

    get imports() { return this.#imports; }

    get exports() { return this.#exports; }

    get specifiers() { return this.#specifiers; }

    get code() { return this.#code; }
}
