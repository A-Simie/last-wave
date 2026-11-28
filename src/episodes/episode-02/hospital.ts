import type { InventoryItemDefinition } from '../../systems/InventorySystem.ts';
import type { QuestDefinition } from '../../systems/QuestSystem.ts';

/**
 * Episode 2 - South Ward story data. Pure data with no engine imports so tests can load it directly.
 * Wording follows docs/EPISODE_02_STORY_DRAFT.md (Act One, "Patient Unknown"). Hospital records are
 * unreliable evidence: every clue separates what was observed from what stays uncertain.
 */
export type ClueDefinition = {
    readonly id: string;
    /** Position in the ten-clue casebook (this slice contains clues 1-3). */
    readonly number: number;
    readonly title: string;
    /** Where it was found, shown in the journal and discovery view. */
    readonly found: string;
    /** Short on-screen description from the story draft. */
    readonly summary: string;
    /** Verbatim readable text (document lines, transcript). */
    readonly body: readonly string[];
    readonly observed: string;
    readonly uncertain: string;
    readonly nextStep: string;
    /** Suggested, optional reaction line. */
    readonly reaction: string;
};

export const CLUE_TOTAL = 10;

export const WRISTBAND: ClueDefinition = {
    id: 'hospital-wristband',
    number: 1,
    title: 'Numbered wristband',
    found: 'Your hospital bed, South Ward',
    summary:
        'A hospital wristband identifying you as Patient 017. Your name is missing. Someone has marked a pairing status as active, but the band gives no explanation.',
    body: ['KIROWEEN MEDICAL RESEARCH DIVISION', 'PATIENT 017', 'NAME: ______________', 'PAIR STATUS: ACTIVE'],
    observed: 'Someone assigned you a number and a pairing notation.',
    uncertain: 'Whether the number is truthful, and what the pairing means.',
    nextStep: 'The same emblem is printed above the ward office door.',
    reaction: 'A number. They gave me a number.'
};

export const PATIENT_FILE: ClueDefinition = {
    id: 'hospital-patient-file',
    number: 2,
    title: 'Restricted patient file',
    found: 'Ward office desk, South Ward',
    summary:
        'A restricted file claiming that Patient 017 underwent a memory-related procedure. It links your record to Subject 018 and forbids contact. Pages are missing, and the document’s claims remain unverified.',
    body: [
        'KIROWEEN MEDICAL RESEARCH DIVISION',
        'PATIENT 017 — RECOVERED',
        'NAME — REDACTED',
        'PROCEDURE — NEURAL MEMORY SUPPRESSION',
        'PAIRING STATUS — ACTIVE',
        'SECONDARY SUBJECT — 018',
        'DO NOT PERMIT CONTACT BETWEEN SUBJECTS 017 AND 018',
        '— handwritten: “Regained consciousness earlier than expected.” Several pages removed.'
    ],
    observed: 'A document links your record to a Subject 018 and orders that you never meet.',
    uncertain: 'A claim in a file is not a diagnosis. Who 018 is, and who wrote this, is unknown.',
    nextStep: 'A handwritten reference sends staff to the security desk for a transfer record.',
    reaction: 'Subject 018? …Who is that?'
};

export const TRANSFER_RECORDING: ClueDefinition = {
    id: 'hospital-transfer-recording',
    number: 3,
    title: 'Earlier transfer recording',
    found: 'Security station, South Ward',
    summary:
        'Security footage labels two transferred patients as 017 and 018. The displayed date is earlier than your remembered beach evacuation. The clock, labels, recording or memory may be unreliable.',
    body: [
        'CAMERA 04 — CORRIDOR B',
        'TRANSFER 017 / 018',
        'Two occupied beds pass beneath the ceiling camera. Faces are obscured.',
        'The timestamp is earlier than the beach incident you remember.'
    ],
    observed: 'Two patients were moved under the labels 017 and 018, on a date before the wave.',
    uncertain: 'Either the clock, the footage or your memory is wrong. The figure from the blackout is not shown.',
    nextStep: 'A damaged recorder and a service keycard were stored with the security equipment.',
    reaction: 'That can’t be right. We were at the beach…'
};

export const HOSPITAL_CLUES: readonly ClueDefinition[] = [WRISTBAND, PATIENT_FILE, TRANSFER_RECORDING];

export const clueDescription = (clue: ClueDefinition): string =>
    [
        `CLUE ${String(clue.number).padStart(2, '0')} OF ${CLUE_TOTAL}`,
        clue.summary,
        clue.body.join('\n'),
        `Observed: ${clue.observed}`,
        `Uncertain: ${clue.uncertain}`,
        `Next step: ${clue.nextStep}`
    ].join('\n\n');

const clueItem = (clue: ClueDefinition): InventoryItemDefinition => ({
    id: clue.id,
    title: clue.title,
    source: clue.found,
    kind: 'clue',
    description: clueDescription(clue)
});

export const MAINTENANCE_NOTE: InventoryItemDefinition = {
    id: 'hospital-maintenance-note',
    title: 'Maintenance note',
    source: 'Corridor notice board, South Ward',
    kind: 'quest',
    description:
        'Posted by facilities: “Mains failed after the storm. Breaker panel is in the maintenance room. Restore SECURITY, then SERVICE DOOR. Do NOT restore WARD LIGHTS: the circuit trips under load.”'
};

export const SERVICE_KEYCARD: InventoryItemDefinition = {
    id: 'hospital-service-keycard',
    title: 'Service keycard',
    source: 'Security station, South Ward',
    kind: 'quest',
    description: 'A green keycard stamped “SERVICE EXIT — SOUTH WARD”. It should open the corridor’s east door.'
};

export const AUDIO_RECORDER: InventoryItemDefinition = {
    id: 'hospital-audio-recorder',
    title: 'Damaged audio recorder',
    source: 'Security station, South Ward',
    kind: 'quest',
    description:
        'A small recorder holding a damaged copy of the transfer audio. It cannot be played here. Someone may be able to repair it.'
};

export const HOSPITAL_ITEMS: readonly InventoryItemDefinition[] = [
    ...HOSPITAL_CLUES.map(clueItem),
    MAINTENANCE_NOTE,
    SERVICE_KEYCARD,
    AUDIO_RECORDER
];

/** Interaction ids shared by the scene, quest and tests. */
export const HOSPITAL_TARGETS = {
    bed: 'hospital-bed',
    file: 'ward-file',
    board: 'maintenance-board',
    breakerSecurity: 'breaker-security',
    breakerDoor: 'breaker-door',
    breakerLights: 'breaker-lights',
    monitor: 'security-monitor',
    exit: 'service-exit',
    powerRestored: 'power-restored'
} as const;

export const HOSPITAL_QUEST: QuestDefinition = {
    id: 'e2-patient-unknown',
    title: 'Patient Unknown',
    order: 'any',
    objectives: [
        {
            id: 'wristband',
            text: 'Find out where you are: check your wristband.',
            event: { type: 'interaction', targetId: HOSPITAL_TARGETS.bed }
        },
        {
            id: 'file',
            text: 'Find the ward office and read the patient file.',
            event: { type: 'interaction', targetId: HOSPITAL_TARGETS.file }
        },
        {
            id: 'power',
            text: 'Restore power to security and the service door at the breaker panel.',
            event: { type: 'interaction', targetId: HOSPITAL_TARGETS.powerRestored }
        },
        {
            id: 'recording',
            text: 'Review the transfer recording at the security station.',
            event: { type: 'interaction', targetId: HOSPITAL_TARGETS.monitor }
        },
        {
            id: 'exit',
            text: 'Leave through the service exit.',
            event: { type: 'interaction', targetId: HOSPITAL_TARGETS.exit }
        }
    ],
    completionMessage: 'The service exit is open. Daylight waits beyond it.'
};

export const INTERCOM_LINES = [
    'Patient status… unknown. Observation protocol… resumed.',
    'Please remain in your bed. Please remain in your bed.'
] as const;

export const EPISODE_TWO_EYEBROW = 'Episode 02 · South Ward';
