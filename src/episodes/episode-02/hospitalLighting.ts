export const hospitalLampLevel = (time: number, index: number, steady = false) => {
    if (steady) return 0.92;
    const period = 7.4 + (index % 5) * 1.13;
    const phase = (((time + index * 2.71) % period) + period) % period;
    const dip = Math.max(0, 1 - Math.abs(phase - 1.2) / 0.55);
    const ripple = Math.sin(time * 2.2 + index * 1.7) * 0.035;
    return Math.max(0.2, 0.92 + ripple - dip * (index % 3 === 0 ? 0.7 : 0.45));
};
