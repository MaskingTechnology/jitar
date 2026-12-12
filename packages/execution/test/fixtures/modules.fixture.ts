
import type { Module } from '@jitar/sourcing';

import { SEGMENTS } from '../models/fixtures';

import { FILENAMES } from './filenames.fixture';

export const MODULES: Record<string, Module> =
{
    [FILENAMES.GENERAL]: { default: SEGMENTS.GENERAL },
    [FILENAMES.EMPTY]: { default: SEGMENTS.EMPTY },
    [FILENAMES.INVALID]: { default: {} } // The default export is not a segment
};
