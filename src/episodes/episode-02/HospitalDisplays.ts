export const drawVitals = (context: CanvasRenderingContext2D, w: number, h: number, time: number) => {
    context.fillStyle = '#030b0a';
    context.fillRect(0, 0, w, h);
    context.strokeStyle = '#54e99a';
    context.lineWidth = 3;
    context.beginPath();
    const pulse = (x: number) => {
        const phase = (((x / 72 + time * 0.65) % 1) + 1) % 1;
        if (phase < 0.42) return 0;
        if (phase < 0.48) return (phase - 0.42) * 55;
        if (phase < 0.53) return 3.3 - (phase - 0.48) * 100;
        if (phase < 0.59) return -1.7 + (phase - 0.53) * 28;
        return 0;
    };
    for (let x = 0; x <= w; x += 2) {
        const y = h * 0.48 - pulse(x) * h * 0.055;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
    }
    context.stroke();
    context.fillStyle = '#9cf7c4';
    context.font = 'bold 22px ui-monospace, monospace';
    context.fillText('017', 12, 26);
    context.font = 'bold 36px ui-monospace, monospace';
    context.fillText('72', w - 62, 40);
    context.fillStyle = '#d8b978';
    context.font = '14px ui-monospace, monospace';
    context.fillText('PAIR ACTIVE', 12, h - 12);
};

export const drawFootage = (
    context: CanvasRenderingContext2D,
    w: number,
    h: number,
    time: number,
    powered: boolean
) => {
    context.fillStyle = '#04070a';
    context.fillRect(0, 0, w, h);
    if (!powered) {
        context.fillStyle = 'rgba(120,140,150,0.05)';
        for (let i = 0; i < 40; i++)
            context.fillRect(((i * 97 + Math.floor(time * 6) * 31) % w) | 0, (i * 53) % h, 3, 1);
        return;
    }
    const gradient = context.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#16322d');
    gradient.addColorStop(1, '#0a1614');
    context.fillStyle = gradient;
    context.fillRect(0, 0, w, h);
    // Corridor perspective lines.
    context.strokeStyle = 'rgba(140,200,180,0.35)';
    context.lineWidth = 2;
    for (const [x0, y0, x1, y1] of [
        [0, 0, w * 0.34, h * 0.34],
        [w, 0, w * 0.66, h * 0.34],
        [0, h, w * 0.34, h * 0.66],
        [w, h, w * 0.66, h * 0.66]
    ] as const) {
        context.beginPath();
        context.moveTo(x0, y0);
        context.lineTo(x1, y1);
        context.stroke();
    }
    context.strokeRect(w * 0.34, h * 0.34, w * 0.32, h * 0.32);
    // Two covered beds roll beneath the camera; faces stay obscured.
    const progress = (time * 0.12) % 1;
    for (const [index, offset] of [0, 0.26].entries()) {
        const x = (progress - offset) * (w + 220) - 120;
        context.fillStyle = index ? '#37505a' : '#3d5d68';
        context.fillRect(x, h * 0.58, 130, 36);
        context.fillStyle = '#c9d7d3';
        context.fillRect(x + 6, h * 0.58 - 10, 96, 12);
        context.fillStyle = '#10181b';
        context.fillRect(x + 10, h * 0.58 + 36, 8, 22);
        context.fillRect(x + 110, h * 0.58 + 36, 8, 22);
    }
    context.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < h; y += 4) context.fillRect(0, y, w, 1);
    context.fillStyle = '#d9efe6';
    context.font = 'bold 20px monospace';
    context.fillText('CAM 04 — CORRIDOR B', 14, 28);
    context.fillText('TRANSFER 017 / 018', 14, h - 18);
    context.fillStyle = '#f0b46a';
    context.fillText(`REC ${String(Math.floor(time) % 60).padStart(2, '0')}`, w - 98, 28);
    context.fillStyle = '#9fb7b0';
    context.fillText('03:12:44', w - 118, h - 18);
};

export const drawWindow = (canvas: HTMLCanvasElement) => {
    const context = canvas.getContext('2d')!;
    const { width, height } = canvas;
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#e5e0bd');
    sky.addColorStop(1, '#81947e');
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    let seed = 20261118;
    const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    for (let i = 0; i < 70; i++) {
        context.fillStyle = ['#1c3a2a', '#244a34', '#16301f', '#2f5a3c'][i % 4]!;
        context.beginPath();
        context.ellipse(random() * width, random() * height, 14 + random() * 44, 8 + random() * 26, random() * 3, 0, 7);
        context.fill();
    }
    context.fillStyle = '#10241a';
    context.fillRect(width * 0.12, 0, 14, height);
    context.fillRect(width * 0.66, 0, 20, height);
    context.strokeStyle = 'rgba(58,48,35,0.18)';
    context.lineWidth = 2;
    for (let x = 20; x < width; x += 46) {
        context.beginPath();
        context.moveTo(x, 0);
        context.bezierCurveTo(x - 8, height * 0.3, x + 10, height * 0.65, x - 2, height);
        context.stroke();
    }
};
