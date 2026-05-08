export function generateLicenseKey() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No I, O, 0, 1
    const segments = 5;
    const segmentLength = 4;

    let key = '';
    for (let i = 0; i < segments; i++) {
        for (let j = 0; j < segmentLength; j++) {
            key += chars[Math.floor(Math.random() * chars.length)];
        }
        if (i < segments - 1) key += '-';
    }
    return key;
}
