
type Resident =
{
    readonly name: string;
    readonly address:
    {
        readonly street: string;
        readonly city?: string;
    };
};

export default Resident;
