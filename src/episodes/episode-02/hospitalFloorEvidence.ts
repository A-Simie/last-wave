import { HOSPITAL_CLUES } from './hospital.ts';
import type { ClueDefinition } from './hospital.ts';
import { HOSPITAL_FLOORS, floorPhoneClue } from './hospitalFloors.ts';
import { PAIR_EXPLORATION } from './pairLayout.ts';
import type { WardRole } from './pairLayout.ts';

export const floorRecordId = (floor: number, id: string) => (floor === 0 ? id : `floor-${floor + 1}-${id}`);
export const createFloorEvidence = (role: WardRole, floor: number): ClueDefinition[] => {
    const spec = HOSPITAL_FLOORS[floor];
    const personalize = (text: string) =>
        role === '017'
            ? text
            : text.replaceAll('017', '__SELF__').replaceAll('018', '017').replaceAll('__SELF__', '018');
    const clues: ClueDefinition[] = HOSPITAL_CLUES.map((clue, index) => ({
        ...clue,
        id: floorRecordId(floor, clue.id),
        number: floor === 0 ? clue.number : 0,
        evidence: index === 0 ? 'wristband' : index === 1 ? 'file' : 'recording',
        title:
            floor === 0
                ? clue.title
                : `Floor ${floor + 1}: ${index === 0 ? 'Observation bracelet' : index === 1 ? spec.title : 'Transfer authorization'}`,
        found: `Floor ${floor + 1}, ${role === '017' ? 'left' : 'right'} wing / ${spec.department}`,
        body: [
            ...clue.body.map(personalize),
            `FLOOR ${floor + 1}: ${spec.department}`,
            spec.record,
            ...(index === 1
                ? [floorPhoneClue(role, floor, 'load-chart')]
                : index === 2
                  ? [floorPhoneClue(role, floor, 'transfer-strip')]
                  : [])
        ],
        summary: floor === 0 ? personalize(clue.summary) : spec.record,
        observed: personalize(clue.observed),
        uncertain: spec.warning,
        nextStep:
            index === 1
                ? 'The enclosed register belongs to the opposite ward. Exchange both load charts at this floor?s phones.'
                : index === 2
                  ? 'Exchange both transfer strips at the phones, then authorize your stairwell or the final isolation gate.'
                  : 'Find the procedure tags and restricted file on this floor.'
    }));
    return [
        ...clues,
        ...PAIR_EXPLORATION.map((room) => ({
            id: floorRecordId(floor, `hospital-exploration-${room.id}`),
            number: 0,
            evidence: 'file' as const,
            title: `${spec.department}: ${room.label}`,
            found: `Floor ${floor + 1}, ${role === '017' ? 'left' : 'right'} wing`,
            summary: room.text,
            body: [room.text, spec.record, spec.warning],
            observed: room.text,
            uncertain: 'These records may be deliberately misleading.',
            nextStep: 'Search this floor, then exchange evidence over the phone.',
            reaction: 'Someone expected us to be here.'
        }))
    ];
};
