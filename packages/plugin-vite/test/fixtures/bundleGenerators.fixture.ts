
import BundleGenerator from '../../src/BundleGenerator';

const emptyGenerator = new BundleGenerator([], []);
const segmentsGenerator = new BundleGenerator(['first', 'second'], []);
const middlewareGenerator = new BundleGenerator([], ['/src/first', '/src/second']);

export const BUNDLE_GENERATORS =
{
    EMPTY: emptyGenerator,
    SEGMENTS: segmentsGenerator,
    MIDDLEWARE: middlewareGenerator
};
