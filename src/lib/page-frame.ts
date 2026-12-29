import { motionValue } from "motion/react";

/**
 * Where the page is while a key of the headline shrinks it, as a transform. The menu bar lives
 * outside the stage, so it follows this to stay on the page. See devices.tsx.
 */
export const pageFrame = motionValue("none");
