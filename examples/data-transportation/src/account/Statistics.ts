
type Statistics =
{
    readonly created: Date;
    readonly countries: Set<string>;
    readonly accountsPerCountry: Map<string, number>;
};

export default Statistics;
