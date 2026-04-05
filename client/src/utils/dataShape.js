export function asArray(...candidates) {
    for (const candidate of candidates) {
        const resolved = resolveArray(candidate);
        if (resolved) return resolved;
    }
    return [];
}

function resolveArray(value) {
    if (Array.isArray(value)) return value;
    if (!value || typeof value !== 'object') return null;

    const keys = [
        'data', 'items', 'rows', 'results', 'list', 'records',
        'notices', 'issues', 'students', 'wardens', 'rooms', 'passes',
        'menu', 'history', 'feeHistory', 'complaints', 'gatePasses',
        'monthlyFees', 'roomDistribution', 'recentActivity', 'outStudents',
        'pendingIssuesList'
    ];

    for (const key of keys) {
        if (Array.isArray(value[key])) return value[key];
    }

    return null;
}

export function asMealItems(value) {
    if (Array.isArray(value)) return value.filter(Boolean).map(String);
    if (typeof value === 'string') {
        return value
            .split(',')
            .map((item) => item.trim())
            .filter(Boolean);
    }
    return [];
}

export function toValidDate(...candidates) {
    for (const candidate of candidates) {
        if (!candidate) continue;
        const parsed = new Date(candidate);
        if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    return null;
}

export function formatDate(value, fallback = 'N/A') {
    const parsed = toValidDate(value);
    return parsed ? parsed.toLocaleDateString() : fallback;
}

export function asMenuDays(...candidates) {
    for (const candidate of candidates) {
        const resolved = resolveMenuDays(candidate);
        if (resolved.length > 0) return resolved;
    }
    return [];
}

function resolveMenuDays(value) {
    if (!value) return [];

    if (Array.isArray(value)) {
        return value.filter((item) => item && typeof item === 'object');
    }

    if (typeof value !== 'object') return [];

    if (Array.isArray(value.menu)) return resolveMenuDays(value.menu);
    if (Array.isArray(value.data)) return resolveMenuDays(value.data);
    if (value.data && typeof value.data === 'object') {
        const nested = resolveMenuDays(value.data);
        if (nested.length > 0) return nested;
    }

    const weeklyMenu = value.weeklyMenu || value.menu?.weeklyMenu || value.data?.weeklyMenu;
    if (!weeklyMenu || typeof weeklyMenu !== 'object') return [];

    const dayOrder = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    return dayOrder
        .filter((day) => weeklyMenu[day])
        .map((day) => ({
            day: day.charAt(0).toUpperCase() + day.slice(1),
            breakfast: weeklyMenu[day]?.breakfast || '',
            lunch: weeklyMenu[day]?.lunch || '',
            dinner: weeklyMenu[day]?.dinner || '',
            snacks: weeklyMenu[day]?.snacks || '',
        }));
}
