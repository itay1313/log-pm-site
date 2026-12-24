/** Lets the browser paint and answer the visitor between two pieces of work. */
export const breathe = () => globalThis.scheduler?.yield?.() ?? new Promise((r) => setTimeout(r));
