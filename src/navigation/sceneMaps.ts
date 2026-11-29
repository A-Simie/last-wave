import { GROUND } from '../data/foundation';
import { BEACH_CROWD_SOLIDS } from '../episodes/episode-01/beachCrowdLayout';
import { BEACH_SOLIDS } from '../episodes/episode-01/beachLayout';
import { BEACH_ARRIVAL_GROUND, ENTRY_SOLIDS } from '../episodes/episode-01/entryLayout';
import { OPENING_SOLIDS } from '../episodes/episode-01/openingLayout';
import { STREET_BUILDING_SOLIDS } from '../episodes/episode-01/restaurantLayout';
import { STREET_EXTRA_SOLIDS } from '../episodes/episode-01/streetLayout';
import { isBeachArrivalPosition, isFoundationPosition } from '../scenes/FoundationState';

import { floorRects, MapRouter } from './navigation';
import type { MapPoint, NavigationMapDefinition } from './navigation';

const bounds = ({ position: [x, , z], size: [w, , d] }: typeof GROUND) => ({
    x: [x - w / 2, x + w / 2] as const,
    z: [z - d / 2, z + d / 2] as const
});
export const STREET_MAP: NavigationMapDefinition = {
    id: 'tideline',
    bounds: bounds(GROUND),
    walls: floorRects([...STREET_BUILDING_SOLIDS, ...OPENING_SOLIDS, ...ENTRY_SOLIDS, ...STREET_EXTRA_SOLIDS]),
    roads: [
        { x: 5, z: 13.2, width: 302, depth: 7.6 },
        { x: 5, z: 47, width: 302, depth: 7.4 }
    ],
    rooms: [
        { label: 'TIDELINE', x: 4.8, z: 0.4 },
        { label: 'SEAFRONT AVENUE', x: 40, z: 13.2 },
        { label: 'BEACH ENTRANCE', x: 83, z: -10 },
        { label: 'LEMON MARKET', x: 46, z: 0 }
    ]
};
export const BEACH_MAP: NavigationMapDefinition = {
    id: 'beach',
    bounds: bounds(BEACH_ARRIVAL_GROUND),
    walls: floorRects([...BEACH_SOLIDS, ...BEACH_CROWD_SOLIDS]),
    water: [{ x: 0, z: -33, width: 240, depth: 6 }],
    roads: [{ x: 0, z: 9, width: 235, depth: 3 }],
    rooms: [
        { label: 'SEAFRONT BEACH', x: 0, z: -15 },
        { label: 'BOARDWALK', x: 20, z: 9 },
        { label: 'ARRIVAL', x: 0, z: 3.6 }
    ]
};
export const createOutdoorRouter = (beach: boolean) =>
    new MapRouter(beach ? BEACH_MAP : STREET_MAP, beach ? 1 : 0.75, ([x, z]: MapPoint) =>
        (beach ? isBeachArrivalPosition : isFoundationPosition)([x, 1.04, z])
    );
