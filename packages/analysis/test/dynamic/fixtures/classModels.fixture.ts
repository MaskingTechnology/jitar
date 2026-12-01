
import { Parser } from '../../../src/static';

const parser = new Parser();

const parentModel = parser.parseClass(`class Parent
{
    id = 1;
    name;

    constructor(id) { this.id = id; }

    speak() { return 'parent'; }

    get label() { return 'parent'; }

    set label(value) { this.name = value; }
}`);

const childModel = parser.parseClass(`class Child extends Parent
{
    name = 'child';
    age;

    constructor(id, age) { super(id); this.age = age; }

    speak() { return 'child'; }

    walk() { return 'walking'; }

    get label() { return 'child'; }
}`);

export const CLASS_MODELS =
{
    PARENT: parentModel,
    CHILD: childModel
};
