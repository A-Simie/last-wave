import {
    ADDRESS_REPEAT,
    Asset,
    AssetListLoader,
    FILTER_LINEAR,
    FILTER_LINEAR_MIPMAP_LINEAR,
    Texture
} from 'playcanvas';
import type { AppBase, ContainerResource } from 'playcanvas';

import { HOSPITAL_MODELS, HOSPITAL_SURFACES } from '../data/hospitalModels';
import type { HospitalModelId, HospitalSurfaceId } from '../data/hospitalModels';

/** Map names written by scripts/prepare-hospital-assets.mjs. */
export type SurfaceMap = 'diff' | 'nor_gl' | 'rough';
export type HospitalTextures = Record<HospitalSurfaceId, Partial<Record<SurfaceMap, Texture>>>;

export type HospitalAssets = {
    models: Record<HospitalModelId, ContainerResource>;
    textures: HospitalTextures;
    destroy: () => void;
};

const base = () => `${import.meta.env.BASE_URL}assets/hospital`;

const loadTexture = async (app: AppBase, surface: HospitalSurfaceId, map: SurfaceMap): Promise<Texture> => {
    const url = `${base()}/textures/${surface}_${map}.jpg`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Unable to load ${url} (${response.status}).`);
    const objectUrl = URL.createObjectURL(await response.blob());
    const image = new Image();
    try {
        image.src = objectUrl;
        await image.decode();
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
    const texture = new Texture(app.graphicsDevice, {
        name: `hospital-${surface}-${map}`,
        width: image.naturalWidth,
        height: image.naturalHeight,
        srgb: map === 'diff',
        mipmaps: true,
        minFilter: FILTER_LINEAR_MIPMAP_LINEAR,
        magFilter: FILTER_LINEAR,
        addressU: ADDRESS_REPEAT,
        addressV: ADDRESS_REPEAT,
        anisotropy: 4
    });
    texture.setSource(image);
    return texture;
};

/** Loads the Episode 2 South Ward props and PBR surfaces on demand, so Episode 1 stays lightweight. */
export const loadHospitalAssets = async (app: AppBase): Promise<HospitalAssets> => {
    const modelEntries = Object.entries(HOSPITAL_MODELS).map(([id, { file }]) => {
        const asset = new Asset(`hospital-${id}`, 'container', { url: `${base()}/models/${file}` });
        return [id as HospitalModelId, asset] as const;
    });
    const releaseModels = () => {
        for (const [, asset] of modelEntries) {
            app.assets.remove(asset);
            asset.unload();
        }
    };
    const loader = new AssetListLoader(
        modelEntries.map(([, asset]) => asset),
        app.assets
    );
    const textures = {} as HospitalTextures;
    const created: Texture[] = [];
    try {
        const modelsLoaded = new Promise<void>((resolve, reject) =>
            loader.load((error?: string, failed: Asset[] = []) =>
                error
                    ? reject(
                          new Error(`Unable to load hospital models: ${failed.map((asset) => asset.name).join(', ')}`)
                      )
                    : resolve()
            )
        );
        const surfaces = Object.entries(HOSPITAL_SURFACES) as [HospitalSurfaceId, { maps: readonly SurfaceMap[] }][];
        const textureLoads = surfaces.flatMap(([surface, { maps }]) => {
            textures[surface] = {};
            return maps.map(async (map) => {
                const texture = await loadTexture(app, surface, map);
                created.push(texture);
                textures[surface][map] = texture;
            });
        });
        // AssetListLoader calls back only after its internal loading set is empty: every model has emitted
        // either load (with resource assigned) or error. allSettled then holds model cleanup until every texture
        // request is terminal too, so releaseModels cannot race a successful sibling still loading.
        const results = await Promise.allSettled([modelsLoaded, ...textureLoads]);
        for (const result of results) if (result.status === 'rejected') throw result.reason;
    } catch (error) {
        releaseModels();
        created.forEach((texture) => texture.destroy());
        throw error;
    } finally {
        loader.destroy();
    }
    let destroyed = false;
    return {
        models: Object.fromEntries(modelEntries.map(([id, asset]) => [id, asset.resource])) as HospitalAssets['models'],
        textures,
        destroy: () => {
            if (destroyed) return;
            destroyed = true;
            releaseModels();
            created.forEach((texture) => texture.destroy());
        }
    };
};
