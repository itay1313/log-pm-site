/**
 * One set of motion values for the site and the brand book (DESIGN.md, Motion). The times come from tokens.json, so CSS
 * (--t-touch, --t-land, --t-enter, --t-scene) and GSAP move at the same pace; the curves are the ones CSS calls
 * --ease-out and --ease-in-out. New motion picks from here. It doesn't add a time, a curve or a distance.
 */
import { gsap } from 'gsap';
import { motion } from './tokens/tokens.js';

const seconds = (v) => parseFloat(v);

export const T = {
  touch: seconds(motion.tTouch), // an answer to the hand
  land: seconds(motion.tLand), // a dot, a small mark
  enter: seconds(motion.tEnter), // words, rows
  scene: seconds(motion.tScene), // a headline, a picture, a line across the page
};

export const EASE = {
  out: 'expo.out', // whatever arrives: quick to answer, long to settle
  line: 'power3.inOut', // whatever is drawn from one place to another
  travel: 'power2.inOut', // the window itself, driving from sheet to sheet
  land: 'back.out(1.7)', // dots and circles: one small overshoot, no bounce
};

export const RISE = 20; // px: how far below its place a word or a row starts
export const START = 'top 88%'; // where in the window things begin to arrive
export const SCRUB = 0.6; // seconds a scroll-driven scene takes to catch up with the hand

/** The gap between neighbours that arrive together. A long list closes up, so its last row never starts later than .48s. */
export const step = (n) => Math.min(0.08, 0.48 / Math.max(1, n - 1));

/** The orange dot, always last. Spread into a from() tween. */
export const landing = { scale: 0, duration: T.land, ease: EASE.land, clearProps: 'transform' };

/** Seconds a line needs for its length: a short one doesn't dawdle and a long one doesn't rush. */
export const lineTime = (px) => gsap.utils.clamp(T.land, T.scene, px / 800);
