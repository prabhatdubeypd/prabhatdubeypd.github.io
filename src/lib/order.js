// The concept designs come first inside UI/UX, but in lists that mix every kind of work the real products lead.
const designOnly = (p) => p.categories.length === 1 && /^ui/i.test(p.categories[0]);
export const productsFirst = (list) => [...list].sort((a, b) => designOnly(a) - designOnly(b));
