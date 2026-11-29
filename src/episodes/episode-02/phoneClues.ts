import { floorPhoneClue } from './hospitalFloors.ts';
import type { WardRole } from './pairLayout.ts';

export type PhoneEvidenceKind = 'load-chart' | 'transfer-strip';
export const PHONE_CLUES: Record<WardRole, Record<PhoneEvidenceKind, string>> = {
    '017': {
        'load-chart': floorPhoneClue('017', 0, 'load-chart'),
        'transfer-strip': floorPhoneClue('017', 0, 'transfer-strip')
    },
    '018': {
        'load-chart': floorPhoneClue('018', 0, 'load-chart'),
        'transfer-strip': floorPhoneClue('018', 0, 'transfer-strip')
    }
};
