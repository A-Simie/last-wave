import typescriptConfig from '@playcanvas/eslint-config/typescript';

export default [
    {
        ignores: [
            '.claude',
            '.agents',
            'public/ammo',
            'asset-library/source-packs/**',
            'verification.local/**',
            'dist-*/**'
        ]
    },
    ...typescriptConfig
];
