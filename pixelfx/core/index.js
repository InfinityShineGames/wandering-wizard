// pixelfx core, trimmed for this game: the same exports as pixelfx's src/core/index.js minus the acting,
// rig, scene and chain modules, which the three effects used here do not import.
// pixelfx: https://github.com/patch-gg/pixelfx (MIT, see ../LICENSE.txt and ../NOTICE.md)

export * from "./math.js";
export * from "./color.js";
export * from "./particles.js";
export * from "./shapes.js";
export { Particles, Bits, Lights, Blazes, P, PF, B, GRAVITY, FIRE_RAMP, SMOKE_RAMP, sparkle, flare, band, crystal } from "./sim.js";
export { Painter } from "./painter.js";
export { FONTS, textWidth } from "./font.js";
export { createFrame, clearFrame, createFx, composite, painterFor, resolveOptions } from "./fx.js";
