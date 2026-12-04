
export type FieldValidation = PrimitiveValidation | GroupValidation | ListValidation | EnumValidation;

type BaseValidation =
{
    readonly required?: boolean;
};

type PrimitiveType = 'string' | 'integer' | 'real' | 'boolean' | 'url';

export type PrimitiveValidation = BaseValidation &
{
    readonly type: PrimitiveType;
};

export type ListItemValidation =
{
    readonly type: PrimitiveType;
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
