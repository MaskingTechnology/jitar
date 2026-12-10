
export type FieldValidation = PrimitiveValidation | NumberValidation | GroupValidation | ListValidation | EnumValidation;

type BaseValidation =
{
    readonly required?: boolean;
};

type NumberType = 'integer' | 'real';

type PrimitiveType = 'string' | 'boolean' | 'url';

type ListItemType = PrimitiveType | NumberType;

export type PrimitiveValidation = BaseValidation &
{
    readonly type: PrimitiveType;
};

export type NumberValidation = BaseValidation &
{
    readonly type: NumberType;
    readonly minimum?: number;
    readonly maximum?: number;
};

export type ListItemValidation =
{
    readonly type: ListItemType;
};

export type GroupValidation = BaseValidation &
{
    readonly type: 'group';
    readonly fields: Record<string, FieldValidation>;
};

export type ListValidation = BaseValidation &
{
    readonly type: 'list';
    readonly items: ListItemValidation;
};

export type EnumValidation = BaseValidation &
{
    readonly type: 'enum';
    readonly options: readonly unknown[];
};

type ValidationScheme = Record<string, FieldValidation>;

export default ValidationScheme;
