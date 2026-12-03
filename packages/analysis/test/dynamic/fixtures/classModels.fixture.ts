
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

const inheritingModel = parser.parseClass(`class Inheriting extends Parent
{
    walk() { return 'walking'; }
}`);

const baseModel = parser.parseClass(`class Base
{
    walk() { return 'walking'; }
}`);

export const CLASS_MODELS =
{
    PARENT: parentModel,
    CHILD: childModel,
    INHERITING: inheritingModel, // No constructor, extends Parent
    BASE: baseModel // No constructor, no parent
};
