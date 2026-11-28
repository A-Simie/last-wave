import { FOG_LINEAR, FOG_NONE } from 'playcanvas';
import type { AppBase, Color } from 'playcanvas';

type Saved = { ambient: Color; fogType: string; fogColor: Color; fogStart: number; fogEnd: number };
const registry = new WeakMap<AppBase, { saved: Saved; users: number }>();

/**
 * Interiors need their own ambient colour and no distance fog, but those are app-wide settings.
 * Scenes are built before the previous one is destroyed, so a reference count (not a per-scene snapshot)
 * decides when the outdoor values come back, which keeps hospital -> hospital reloads correct.
 */
export const applyInteriorLighting = (app: AppBase, ambient: Color) => {
    let entry = registry.get(app);
    if (!entry) {
        const { fog } = app.scene;
        entry = {
            saved: {
                ambient: app.scene.ambientLight.clone(),
                fogType: fog.type,
                fogColor: fog.color.clone(),
                fogStart: fog.start,
                fogEnd: fog.end
            },
            users: 0
        };
        registry.set(app, entry);
    }
    entry.users++;
    app.scene.ambientLight = ambient;
    app.scene.fog.type = FOG_NONE;
    let released = false;
    return () => {
        if (released) return;
        released = true;
        const current = registry.get(app);
        if (!current || --current.users > 0) return;
        registry.delete(app);
        const { saved } = current;
        app.scene.ambientLight = saved.ambient;
        app.scene.fog.type = saved.fogType === FOG_LINEAR ? FOG_LINEAR : saved.fogType;
        app.scene.fog.color = saved.fogColor;
        app.scene.fog.start = saved.fogStart;
        app.scene.fog.end = saved.fogEnd;
    };
};
