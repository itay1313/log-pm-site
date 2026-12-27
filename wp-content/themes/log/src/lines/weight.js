/** The one weight of a line, for what is drawn on a canvas: the same whole device pixels header.php sets for the page (--line-w). */
export const lineW = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--line-w')) || 1;
