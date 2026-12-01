
export const EXECUTABLES =
{
    PRIVATE: () => { return 'private'; },
    PROTECTED: () => { return 'protected'; },
    PUBLIC: () => { return 'public'; },
    PARAMETERS: (mandatory: string, optional = 'default') => { return `${mandatory} ${optional}`; },
    REST: (...rest: unknown[]) => { return rest; },
    REST_ARRAY: ([name, ...rest]: unknown[]) => { return { name, rest }; },
    REST_OBJECT: ({ name, ...rest }: Record<string, unknown>) => { return { name, rest }; },
    BROKEN: () => { throw new Error('broken'); },
    CONTEXT: function (this: unknown) { return this; }, // Regular function, so the request can be bound as 'this'
    V0_0_0: () => { return '0.0.0'; },
    V1_0_0: () => { return '1.0.0'; },
    V1_0_5: () => { return '1.0.5'; },
    V1_1_0: () => { return '1.1.0'; },
    V2_0_0: () => { return '2.0.0'; }
};
