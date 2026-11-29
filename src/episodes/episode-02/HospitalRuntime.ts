import type { HospitalPhone } from '../../networking/HospitalPhone';

import type { ClueViewer } from './ClueViewer';
import type { ClueDefinition } from './hospital';
import type { HospitalAudio } from './HospitalAudio';
import type { HospitalPower } from './hospitalPower';
import type { HospitalSnapshot } from './HospitalState';


export type HospitalRuntime = {
    readonly online?: boolean;
    getClue?: (id: string) => ClueDefinition | undefined;
    audio?: HospitalAudio;
    phone?: HospitalPhone;
    power: HospitalPower;
    viewer: ClueViewer;
    /** True once the service exit has been used. */
    readonly complete: boolean;
    /** Checkpoint for the Episode 2 slot (the Episode 1 slot is never touched). */
    getSnapshot: () => HospitalSnapshot;
};
