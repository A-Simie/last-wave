import type { WardRole } from './pairLayout.ts';

export const HOSPITAL_FLOORS = [
    {
        title: 'Patient Unknown',
        department: 'ADMISSIONS',
        record: 'Two survivors were admitted before the wave. Names erased. The paired observation protocol was already active.',
        warning: 'Do not confuse a shared number with a shared past.',
        tint: [0.39, 0.43, 0.34]
    },
    {
        title: 'The Quarantine Register',
        department: 'QUARANTINE',
        record: 'Every quarantine chart lists two voices, but only one signature. Both patients were kept apart while their memories were compared.',
        warning: 'Isolation is part of the experiment. A voice can cross where a patient cannot.',
        tint: [0.32, 0.42, 0.4]
    },
    {
        title: 'The Missing Pulse',
        department: 'CARDIOLOGY',
        record: 'The monitors recorded matching pulse changes in separate rooms. A technician wrote: they respond to the same signal, not the same memories.',
        warning: 'The heartbeat on the monitor is not proof of identity.',
        tint: [0.42, 0.35, 0.32]
    },
    {
        title: 'The Night Archive',
        department: 'OBSERVATION',
        record: 'A final transfer order moved both subjects upstairs. The evacuation plan was replaced with a two-person release procedure.',
        warning: 'Do not restore the ward lamps. Keep the private receiver alive.',
        tint: [0.34, 0.35, 0.43]
    },
    {
        title: 'Two Living Operators',
        department: 'FINAL ISOLATION',
        record: 'The exit circuit cannot be held by one operator. Observation ends only when both subjects choose to leave together.',
        warning: 'The voice will be familiar. The face may not be.',
        tint: [0.4, 0.4, 0.3]
    }
] as const;
export const FLOOR_COUNT = HOSPITAL_FLOORS.length;
export const hospitalFloorNumber = (progressIndex: number, floorCount: number = FLOOR_COUNT) =>
    floorCount - progressIndex;
export const floorCodes = (role: WardRole, floor: number) => {
    const offset = role === '017' ? 0 : 1;
    const files = ['314', '241', '423', '132', '342', '214'];
    const fuses = ['231', '312', '123', '321', '213', '132'];
    const gates = ['432', '124', '243', '321', '134', '412'];
    const index = floor + offset;
    return { file: files[index], fuses: fuses[index], gate: gates[index] };
};
export const floorTagLines = (role: WardRole, floor: number, floorCount: number = FLOOR_COUNT) => {
    const code = floorCodes(role, floor).file;
    return [
        `FLOOR ${hospitalFloorNumber(floor, floorCount)}: ORDER BY TRIANGLE COUNT`,
        `1 triangle: ${code[0]} / 2 triangles: ${code[1]} / 3 triangles: ${code[2]}`
    ];
};
export const floorPhoneClue = (
    role: WardRole,
    floor: number,
    kind: 'load-chart' | 'transfer-strip',
    floorCount: number = FLOOR_COUNT
) => {
    const other = role === '017' ? '018' : '017';
    const codes = floorCodes(other, floor);
    const number = hospitalFloorNumber(floor, floorCount);
    if (kind === 'transfer-strip')
        return `FLOOR ${number} / PATIENT ${other}: RELEASE AUTHORIZATION\nSequence: ${codes.gate.split('').join(' - ')}. This releases the other ward only. Pass it over the phone.`;
    const ratings = [1, 2, 3]
        .map((fuse) => `Fuse ${fuse}: ${(codes.fuses.indexOf(String(fuse)) + 1) * 10}A`)
        .join(' / ');
    return `FLOOR ${number} / PATIENT ${other}: REMOTE LOAD REGISTER\n${ratings}. Enter fuse numbers from low to high amperage. Keep WARD LIGHTS isolated.`;
};
