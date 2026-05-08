
// Deep Approach Palette - Premium, High Contrast, Accessible
export const DEEP_PALETTE = [
    '#6094fcff', // from #598FFC (muted)
    '#081141ff', // from #030C3B (muted navy)
    '#ed5638ff', // from #EC4727 (deep red-orange)
    '#1c8697ff', // from #107685 (deep teal)
    '#386db6ff', // from #2D63AE (deep royal blue)
    '#a0a4a2ff', // from #8D918F (muted gray)
    '#6f45b8ff', // from #673AB7 (muted purple)
    '#6c9dfdff', // from #598FFC (second one)
    '#6d6414ff', // from #5B5204 (deep mustard/brown)
    '#177378ff', // from #04575B (deep aqua)
];

// Full Color Palette - Comprehensive color selection with multiple shades
export const FULL_COLOR_PALETTE = [
    // Reds & Pinks
    '#DC2626', '#EF4444', '#F87171', '#FCA5A5', '#FEE2E2',
    '#BE123C', '#E11D48', '#F43F5E', '#FB7185', '#FDA4AF',
    '#DB2777', '#EC4899', '#F472B6', '#F9A8D4', '#FBCFE8',

    // Oranges & Ambers
    '#EA580C', '#F97316', '#FB923C', '#FDBA74', '#FED7AA',
    '#D97706', '#F59E0B', '#FBBF24', '#FCD34D', '#FDE68A',
    '#ed5638ff', '#FF6B4A', '#FF8C6B', '#FFAD8C', '#FFCEAD',

    // Yellows & Golds
    '#CA8A04', '#EAB308', '#FACC15', '#FDE047', '#FEF08A',
    '#6d6414ff', '#8B7E1F', '#A99832', '#C7B245', '#E5CC58',

    // Greens
    '#15803D', '#16A34A', '#22C55E', '#4ADE80', '#86EFAC',
    '#047857', '#059669', '#10B981', '#34D399', '#6EE7B7',
    '#0D9488', '#14B8A6', '#2DD4BF', '#5EEAD4', '#99F6E4',

    // Teals & Cyans
    '#177378ff', '#1c8697ff', '#22A5B8', '#4BC4D9', '#74E3FA',
    '#0E7490', '#0891B2', '#06B6D4', '#22D3EE', '#67E8F9',

    // Blues
    '#1E40AF', '#2563EB', '#3B82F6', '#60A5FA', '#93C5FD',
    '#1E3A8A', '#1D4ED8', '#2563EB', '#3B82F6', '#60A5FA',
    '#386db6ff', '#6094fcff', '#6c9dfdff', '#8BB3FF', '#AACBFF',
    '#081141ff', '#0F1F5C', '#162D77', '#1D3B92', '#2449AD',

    // Purples & Violets
    '#6B21A8', '#7C3AED', '#8B5CF6', '#A78BFA', '#C4B5FD',
    '#6f45b8ff', '#8B5FD9', '#A779FA', '#C393FF', '#DFADFF',
    '#7E22CE', '#9333EA', '#A855F7', '#C084FC', '#D8B4FE',

    // Grays & Neutrals
    '#1F2937', '#374151', '#4B5563', '#6B7280', '#9CA3AF',
    '#a0a4a2ff', '#B8BCB9', '#D0D4D1', '#E8ECE9', '#F5F7F6',
    '#0F172A', '#1E293B', '#334155', '#475569', '#64748B',
];



// Premium Light Shade Palette - Soft, elegant backgrounds with subtle vibrancy
export const LIGHT_PALETTE = [
    '#6094fcff', // from #598FFC (muted)
    '#081141ff', // from #030C3B (muted navy)
    '#ed5638ff', // from #EC4727 (deep red-orange)
    '#1c8697ff', // from #107685 (deep teal)
    '#386db6ff', // from #2D63AE (deep royal blue)
    '#a0a4a2ff', // from #8D918F (muted gray)
    '#6f45b8ff', // from #673AB7 (muted purple)
    '#6c9dfdff', // from #598FFC (second one)
    '#6d6414ff', // from #5B5204 (deep mustard/brown)
    '#177378ff', // from #04575B (deep aqua)
];

// Premium gradient combinations for cards
export const GRADIENT_PAIRS = [
    { from: '#1a4fd6', to: '#2563EB' }, // Blue gradient
    { from: '#4F46E5', to: '#7C3AED' }, // Indigo-Violet
    { from: '#059669', to: '#10B981' }, // Emerald gradient
    { from: '#DC2626', to: '#EF4444' }, // Red gradient
    { from: '#7C3AED', to: '#A78BFA' }, // Violet gradient
    { from: '#2563EB', to: '#3B82F6' }, // Royal Blue gradient
    { from: '#DB2777', to: '#EC4899' }, // Pink gradient
    { from: '#D97706', to: '#F59E0B' }, // Amber gradient
    { from: '#0891B2', to: '#06B6D4' }, // Cyan gradient
    { from: '#BE123C', to: '#E11D48' }, // Rose gradient
];

// Deterministic color generation based on ID
export const getColorForId = (id: string): string => {
    if (!id) return DEEP_PALETTE[0];

    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }

    const index = Math.abs(hash) % DEEP_PALETTE.length;
    return DEEP_PALETTE[index];
};

// Get matching light shade for a deep color
export const getLightShadeForId = (id: string): string => {
    if (!id) return LIGHT_PALETTE[0];

    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }

    const index = Math.abs(hash) % LIGHT_PALETTE.length;
    return LIGHT_PALETTE[index];
};

// Get both colors at once for convenience
export const getColorPairForId = (id: string): { deep: string; light: string } => {
    if (!id) return { deep: DEEP_PALETTE[0], light: LIGHT_PALETTE[0] };

    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }

    const index = Math.abs(hash) % DEEP_PALETTE.length;
    return {
        deep: DEEP_PALETTE[index],
        light: LIGHT_PALETTE[index],
    };
};

// Helper to get a custom opacity shade from any color
export const getLightShade = (color: string, opacity: number = 0.1): string => {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};

// Get gradient pair for ID
export const getGradientForId = (id: string): { from: string; to: string } => {
    if (!id) return GRADIENT_PAIRS[0];

    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }

    const index = Math.abs(hash) % GRADIENT_PAIRS.length;
    return GRADIENT_PAIRS[index];
};

// Premium color utilities
export const ColorUtils = {
    // Check if color is light or dark (for text contrast)
    isLightColor: (color: string): boolean => {
        const hex = color.replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
        return brightness > 155;
    },

    // Get appropriate text color (white or dark) based on background
    getContrastText: (backgroundColor: string): string => {
        return ColorUtils.isLightColor(backgroundColor) ? '#1F2937' : '#FFFFFF';
    },

    // Darken a color by percentage
    darken: (color: string, percent: number): string => {
        const hex = color.replace('#', '');
        const r = Math.max(0, parseInt(hex.substring(0, 2), 16) * (1 - percent / 100));
        const g = Math.max(0, parseInt(hex.substring(2, 4), 16) * (1 - percent / 100));
        const b = Math.max(0, parseInt(hex.substring(4, 6), 16) * (1 - percent / 100));

        return `#${Math.round(r).toString(16).padStart(2, '0')}${Math.round(g).toString(16).padStart(2, '0')}${Math.round(b).toString(16).padStart(2, '0')}`;
    },

    // Lighten a color by percentage
    lighten: (color: string, percent: number): string => {
        const hex = color.replace('#', '');
        const r = Math.min(255, parseInt(hex.substring(0, 2), 16) + (255 - parseInt(hex.substring(0, 2), 16)) * (percent / 100));
        const g = Math.min(255, parseInt(hex.substring(2, 4), 16) + (255 - parseInt(hex.substring(2, 4), 16)) * (percent / 100));
        const b = Math.min(255, parseInt(hex.substring(4, 6), 16) + (255 - parseInt(hex.substring(4, 6), 16)) * (percent / 100));

        return `#${Math.round(r).toString(16).padStart(2, '0')}${Math.round(g).toString(16).padStart(2, '0')}${Math.round(b).toString(16).padStart(2, '0')}`;
    },
};

// Theme presets for different use cases
export const ThemePresets = {
    card: {
        background: DEEP_PALETTE,
        text: '#FFFFFF',
        accent: 'rgba(255, 255, 255, 0.2)',
    },
    lightCard: {
        background: LIGHT_PALETTE,
        text: '#1F2937',
        accent: 'rgba(0, 0, 0, 0.05)',
    },
    header: {
        primary: '#0033cc',
        secondary: '#1a4fd6',
        text: '#FFFFFF',
    },
    status: {
        success: '#059669',
        warning: '#D97706',
        error: '#DC2626',
        info: '#2563EB',
    },
};