
import type { Module } from '@jitar/sourcing';

import { FILENAMES } from './filenames.fixture';
import { MIDDLEWARES } from './middlewares.fixture';

export const MODULES: Record<string, Module> =
{
    [FILENAMES.FIRST]: { default: MIDDLEWARES.FIRST },
    [FILENAMES.THIRD]: { default: MIDDLEWARES.THIRD },
    [FILENAMES.INVALID]: { default: MIDDLEWARES.INVALID },
    [FILENAMES.NO_DEFAULT]: { middleware: MIDDLEWARES.FIRST } // Named export instead of default export
};
