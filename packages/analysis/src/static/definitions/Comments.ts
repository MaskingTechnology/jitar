
const Comments =
{
    SINGLE: '//',
    MULTI_START: '/*',
    MULTI_END: '*/'
} as const;

type Comment = typeof Comments[keyof typeof Comments];

const COMMENT_VALUES: string[] = Object.values(Comments);

function isComment(value: string): boolean
{
    return COMMENT_VALUES.includes(value);
}

export default Comments;
export type { Comment };
export { isComment };
