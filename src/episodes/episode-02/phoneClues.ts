import type { WardRole } from './pairLayout.ts';

export type PhoneEvidenceKind = 'load-chart' | 'transfer-strip';
export const PHONE_CLUES: Record<WardRole, Record<PhoneEvidenceKind, string>> = {
    '017': {
        'load-chart':
            'EAST WARD / 018 · REMOTE LOAD REGISTER\nFuse 1: 20A · Fuse 2: 30A · Fuse 3: 10A. Isolate WARD LIGHTS. The other patient must enter fuse numbers from low to high amperage.',
        'transfer-strip':
            'EAST ISOLATION / 018 · CAMERA 04 AUTHORIZATION\nRelease sequence: 1 – 2 – 4. This strip belongs to the other ward. Pass it over the phone; it cannot release your own gate.'
    },
    '018': {
        'load-chart':
            'WEST WARD / 017 · REMOTE LOAD REGISTER\nFuse 1: 30A · Fuse 2: 10A · Fuse 3: 20A. Isolate WARD LIGHTS. The other patient must enter fuse numbers from low to high amperage.',
        'transfer-strip':
            'WEST ISOLATION / 017 · CAMERA 04 AUTHORIZATION\nRelease sequence: 4 – 3 – 2. This strip belongs to the other ward. Pass it over the phone; it cannot release your own gate.'
    }
};
