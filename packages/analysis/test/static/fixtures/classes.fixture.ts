
export const CLASSES =
{
    DECLARATION: 'class Name {}',
    EXTENDS: 'class Name extends Parent {}',
    EXPRESSION: 'const name = class {}',
    MEMBERS: `class Name
{
    #field1 = 'value1';
    field2;

    static #field3 = "value3";
    static field4;

    constructor(field1, ...field2)
    {
        this.#field1 = field1;
        this.field2 = field2;
    }
    
    get #getter1() { return this.#field1; }

    get getter2() { return this.field2; }

    static get #getter3() { return this.#field3; }

    static get getter4() { return this.field4; }

    set #setter1(value) { this.#field1 = value; }

    set setter2(value) { this.field2 = value; }

    static set #setter3(value) { this.#field3 = value; }

    static set setter4(value) { this.field4 = value; }

    method1() { return this.#field1; }

    async method2() { return this.field2; }

    static method3() { return this.#field3; }

    static async method4() { return this.field4; }

    #method5(a, b) { return a + b; }

    *generator1() { yield 1; }

    async *generator2() { yield 1; }

    static async *generator3() { yield 1; }
}`,
    MODIFIER_NAMED_METHODS: 'class Name { get(key) { return key; } set(key, value) {} static() {} async() {} static get() {} async set() {} }',
    MODIFIER_NAMED_FIELDS: 'class Name { get = 1; set; static = 2; async }',
    STATIC_MODIFIER_NAMED_ELEMENTS: 'class Name { static static() {} static async = 1; static async async() {} static #get; }',
    OBJECT_FIELD: 'class Name { options = {}; count = 1; }',
    ARROW_FUNCTION_FIELD: 'class Name { handle = () => { return 1; }\n other() { return 2; } }',
    TERMINATED_FUNCTION_FIELDS: 'class Name { handle = () => { return 1; }; process = function() { return 2; }; other() { return 3; } }',
    STRAY_TERMINATORS: 'class Name { ; field = 1;; method() {}; }',
    GENERATOR_METHODS: 'class Name { *gen() { yield 1; } static *staticGen() { yield 2; } *#privateGen() { yield 3; } static async *#all() { yield 4; } }',
    STATIC_BLOCK: 'class Name { static count; static { Name.count = 0; } static() {} }',
    PARAMETERS: 'class Name { constructor(a) {} method(b, { c }) {} set value(d) {} }',
    MISSING_BODY: 'class Name;',
    TRUNCATED_KEYWORD: 'class',
    TRUNCATED_NAME: 'class Name',
    TRUNCATED_EXTENDS: 'class Name extends',
    UNCLOSED_BODY: 'class Name {',
    UNCLOSED_MEMBERS: 'class Name { field = 1; method() {}',
    EXTENDS_MISSING_BODY: 'class Name extends Parent;',
    CONSTRUCTOR_MISSING_BODY: 'class Name { constructor(); }',
    GETTER_WITH_PARAMETER: 'class Name { get getter(value) {} }',
    GETTER_MISSING_BODY: 'class Name { get getter(); }',
    SETTER_WITHOUT_PARAMETERS: 'class Name { set setter() {} }',
    SETTER_WITH_PARAMETERS: 'class Name { set setter(value1, value2) {} }',
    SETTER_MISSING_BODY: 'class Name { set setter(value); }',
    METHOD_MISSING_BODY: 'class Name { method(); }',
    NON_DECLARATION_KEYWORD: 'if (true) {}'
};
