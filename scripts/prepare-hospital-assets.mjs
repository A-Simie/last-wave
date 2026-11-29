// Prepares the Episode 2 South Ward runtime assets (props + PBR surfaces) from free, licensed sources.
//
// Usage: node scripts/prepare-hospital-assets.mjs <offline-tools-dir>
//   <offline-tools-dir> holds @gltf-transform/core and sharp (same convention as the other prepare scripts).
//
// Inputs
//   - Kenney Furniture Kit 2.0 (CC0)        asset-library/source-packs/kenney_furniture-kit (restore separately)
//   - Quaternius First Aid Kit (CC0)         asset-library/medical/first-aid-kit.glb
//   - Poly by Google Wheelchair (CC BY 3.0)  asset-library/medical/wheelchair.glb
//   - Poly Haven textures (CC0)              downloaded from the public Poly Haven file API and cached under
//                                            asset-library/hospital/originals (ignored by Git)
// Outputs (versioned): public/assets/hospital/{models,textures}/ and scripts/hospital.prepared.json
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import prettier from 'prettier';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (!process.argv[2]) throw new Error('Pass the existing offline glTF tools directory.');
const require = createRequire(path.resolve(process.argv[2], 'package.json'));
const { NodeIO } = require('@gltf-transform/core');
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions');
const sharp = require('sharp');

const sha256 = async (file) =>
    createHash('sha256')
        .update(await readFile(file))
        .digest('hex');
const kenney = 'asset-library/source-packs/kenney_furniture-kit/Models/GLTF format';
const outModels = path.join(root, 'public/assets/hospital/models');
const outTextures = path.join(root, 'public/assets/hospital/textures');
const cache = path.join(root, 'asset-library/hospital/originals');
await Promise.all([outModels, outTextures, cache].map((dir) => mkdir(dir, { recursive: true })));

const KENNEY = {
    author: 'Kenney (www.kenney.nl)',
    license: 'CC0 1.0',
    source: 'https://kenney.nl/assets/furniture-kit'
};
const HOSPITAL_CC0 = (slug, assetId) => ({
    author: '3D Assets (3dassets.dev)',
    license: 'CC0 1.0',
    source: `https://3dassets.dev/assets/${slug}`,
    download: `https://cdn.3dassets.dev/assets/${assetId}/v1/model.glb`,
    aiGenerated: true,
    aiModel: 'Claude Fable 5.1'
});
const models = [
    ['bed', `${kenney}/bedSingle.glb`, KENNEY, 'Kenney Furniture Kit 2.0: bedSingle'],
    [
        'wardBed',
        'asset-library/hospital/originals/adjustable-ward-bed.glb',
        HOSPITAL_CC0('hospital-wards-and-clinic-operations-adjustable-ward-b-007092c8', 23588),
        'Adjustable Ward Bed (Hospital Wards and Clinic Operations)'
    ],
    [
        'wardBedRaised',
        'asset-library/hospital/originals/ward-bed-head-raised.glb',
        HOSPITAL_CC0('hospital-wards-and-clinic-operations-ward-bed-head-rai-dced629d', 23591),
        'Ward Bed Head Raised (Hospital Wards and Clinic Operations)'
    ],
    [
        'patientMonitor',
        'asset-library/hospital/originals/patient-monitor.glb',
        HOSPITAL_CC0('hospital-wards-and-clinic-operations-patient-monitor-af189b00', 23589),
        'Patient Monitor (Hospital Wards and Clinic Operations)'
    ],
    [
        'ivStand',
        'asset-library/hospital/originals/iv-stand.glb',
        HOSPITAL_CC0('hospital-wards-and-clinic-operations-iv-stand-b8bbdf52', 23594),
        'IV Stand (Hospital Wards and Clinic Operations)'
    ],
    [
        'privacyCurtain',
        'asset-library/hospital/originals/curtain-rail-drape.glb',
        HOSPITAL_CC0('hospital-wards-and-clinic-operations-curtain-rail-with-219d2fc4', 23597),
        'Curtain Rail With Drape (Hospital Wards and Clinic Operations)'
    ],
    [
        'surgicalLamp',
        'asset-library/hospital/originals/surgical-lamp.glb',
        HOSPITAL_CC0('hospital-wards-and-clinic-operations-surgical-lamp-8bc7fd9e', 23611),
        'Surgical Lamp (Hospital Wards and Clinic Operations)'
    ],
    [
        'operatingTable',
        'asset-library/hospital/originals/operating-table.glb',
        HOSPITAL_CC0('hospital-wards-and-clinic-operations-operating-table-8a6f0838', 23610),
        'Operating Table (Hospital Wards and Clinic Operations)'
    ],
    [
        'anaesthesiaMachine',
        'asset-library/hospital/originals/anaesthesia-machine.glb',
        HOSPITAL_CC0('hospital-wards-and-clinic-operations-anaesthesia-machi-35f6ab34', 23612),
        'Anaesthesia Machine (Hospital Wards and Clinic Operations)'
    ],
    [
        'instrumentTrolley',
        'asset-library/hospital/originals/instrument-trolley.glb',
        HOSPITAL_CC0('hospital-wards-and-clinic-operations-instrument-trolle-933c0844', 23613),
        'Instrument Trolley (Hospital Wards and Clinic Operations)'
    ],
    [
        'theatreColumn',
        'asset-library/hospital/originals/theatre-light-column.glb',
        HOSPITAL_CC0('hospital-wards-and-clinic-operations-theatre-light-col-c0495ec7', 23616),
        'Theatre Light Column (Hospital Wards and Clinic Operations)'
    ],
    ['bedsideTable', `${kenney}/cabinetBedDrawerTable.glb`, KENNEY, 'Kenney Furniture Kit 2.0: cabinetBedDrawerTable'],
    ['tableLamp', `${kenney}/lampRoundTable.glb`, KENNEY, 'Kenney Furniture Kit 2.0: lampRoundTable'],
    ['deskChair', `${kenney}/chairDesk.glb`, KENNEY, 'Kenney Furniture Kit 2.0: chairDesk'],
    ['desk', `${kenney}/desk.glb`, KENNEY, 'Kenney Furniture Kit 2.0: desk'],
    ['monitor', `${kenney}/computerScreen.glb`, KENNEY, 'Kenney Furniture Kit 2.0: computerScreen'],
    ['fileCabinet', `${kenney}/bookcaseClosed.glb`, KENNEY, 'Kenney Furniture Kit 2.0: bookcaseClosed'],
    ['bin', `${kenney}/trashcan.glb`, KENNEY, 'Kenney Furniture Kit 2.0: trashcan'],
    ['plant', `${kenney}/pottedPlant.glb`, KENNEY, 'Kenney Furniture Kit 2.0: pottedPlant'],
    ['waitingChair', `${kenney}/loungeChair.glb`, KENNEY, 'Kenney Furniture Kit 2.0: loungeChair'],
    ['sideTable', `${kenney}/sideTable.glb`, KENNEY, 'Kenney Furniture Kit 2.0: sideTable'],
    [
        'firstAid',
        'asset-library/medical/first-aid-kit.glb',
        { author: 'Quaternius', license: 'CC0 1.0', source: 'https://poly.pizza/m/wP00rePSRD' },
        'Quaternius First Aid Kit'
    ],
    [
        'wheelchair',
        'asset-library/medical/wheelchair.glb',
        {
            author: 'Poly by Google',
            license: 'CC BY 3.0',
            source: 'https://poly.pizza/m/eeoGDcg9a-a'
        },
        'Poly by Google Wheelchair (unmodified)'
    ]
];

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const boundsOf = async (file) => {
    const doc = await io.read(file);
    const points = [];
    const visit = (node) => {
        const mesh = node.getMesh();
        if (mesh) {
            const m = node.getWorldMatrix();
            for (const primitive of mesh.listPrimitives()) {
                const position = primitive.getAttribute('POSITION');
                const v = [0, 0, 0];
                for (let i = 0; i < position.getCount(); i++) {
                    position.getElement(i, v);
                    points.push([
                        m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
                        m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
                        m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14]
                    ]);
                }
            }
        }
        node.listChildren().forEach(visit);
    };
    const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
    if (!scene) throw new Error(`No scene in ${file}`);
    scene.listChildren().forEach(visit);
    const min = [0, 1, 2].map((a) => Math.min(...points.map((p) => p[a])));
    const max = [0, 1, 2].map((a) => Math.max(...points.map((p) => p[a])));
    return { min, max, textures: doc.getRoot().listTextures().length };
};

const manifest = { generated: new Date().toISOString(), models: [], textures: [] };
for (const [id, source, attribution, title] of models) {
    const from = path.join(root, source);
    const to = path.join(outModels, `${id}.glb`);
    await copyFile(from, to); // Unmodified: bytes are preserved so the CC BY wheelchair stays a verbatim copy.
    const bounds = await boundsOf(to);
    manifest.models.push({
        id,
        file: `${id}.glb`,
        title,
        ...attribution,
        modified: false,
        sourceFile: source,
        bytes: (await stat(to)).size,
        sha256: await sha256(to),
        bounds: { min: bounds.min, max: bounds.max }
    });
}

const polyHaven = 'Poly Haven (https://polyhaven.com) - CC0 1.0';
const surfaces = [
    ['floor', 'interior_tiles', 'Charlotte Baglioni', ['diff', 'nor_gl', 'rough']],
    ['wall', 'concrete_wall_003', 'Dimitrios Savva, Rico Cilliers', ['diff', 'nor_gl', 'rough']],
    ['ceiling', 'white_stucco', 'Amal Kumar', ['diff', 'nor_gl']]
];
for (const [surface, asset, author, maps] of surfaces) {
    const files = await (await fetch(`https://api.polyhaven.com/files/${asset}`)).json();
    const key = { diff: 'Diffuse', nor_gl: 'nor_gl', rough: 'Rough' };
    for (const map of maps) {
        const { url } = files[key[map]]['1k'].jpg;
        const original = path.join(cache, `${asset}_${map}_1k.jpg`);
        try {
            await stat(original);
        } catch {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`Download failed (${response.status}): ${url}`);
            await writeFile(original, Buffer.from(await response.arrayBuffer()));
        }
        const out = path.join(outTextures, `${surface}_${map}.jpg`);
        await sharp(original)
            .resize(1024, 1024, { fit: 'fill' })
            .jpeg({ quality: map === 'nor_gl' ? 86 : 80, mozjpeg: true })
            .toFile(out);
        manifest.textures.push({
            surface,
            map,
            file: `${surface}_${map}.jpg`,
            title: `${asset} (${map}, 1k)`,
            author,
            license: 'CC0 1.0',
            source: `https://polyhaven.com/a/${asset}`,
            download: url,
            modified: 'Re-encoded as 1024x1024 JPEG; no pixel edits',
            sourceBytes: (await stat(original)).size,
            sourceSha256: await sha256(original),
            bytes: (await stat(out)).size,
            sha256: await sha256(out)
        });
    }
}
manifest.notes = polyHaven;
manifest.totalBytes = [...manifest.models, ...manifest.textures].reduce((sum, entry) => sum + entry.bytes, 0);
const prettierConfig = (await prettier.resolveConfig(path.join(root, 'scripts/hospital.prepared.json'))) ?? {};
const manifestJson = await prettier.format(JSON.stringify(manifest), {
    ...prettierConfig,
    parser: 'json',
    filepath: path.join(root, 'scripts/hospital.prepared.json')
});
await writeFile(path.join(root, 'scripts/hospital.prepared.json'), manifestJson);
console.log(
    JSON.stringify({ models: manifest.models.length, textures: manifest.textures.length, bytes: manifest.totalBytes })
);
