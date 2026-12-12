
import ItemList from '../../../../src/static/models/ItemList';

// Every list is used by a single test, because stepping through a list changes its position

export const ITEMS =
{
    INSERT_SOURCE: ['a', 'b', 'c']
};

export const ITEM_LISTS =
{
    EMPTY: new ItemList<string>([]),
    START: new ItemList(['a', 'b', 'c']),
    STEP: new ItemList(['a', 'b', 'c']),
    STEP_AMOUNT: new ItemList(['a', 'b', 'c']),
    STEP_BACK: new ItemList(['a', 'b', 'c']),
    STEP_BACK_AMOUNT: new ItemList(['a', 'b', 'c']),
    END: new ItemList(['a', 'b', 'c']),
    ITEMS: new ItemList(['a', 'b', 'c']),
    INSERT: new ItemList(['a', 'b', 'c']),
    INSERT_SOURCE: new ItemList(ITEMS.INSERT_SOURCE),
    PEEK: new ItemList(['a', 'b', 'c']),
    PEEK_FAILURE: new ItemList(['a', 'b', 'c']),
    PEEK_INSERT: new ItemList(['a', 'b', 'c'])
};
