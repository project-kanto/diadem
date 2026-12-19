export type ShinyTier = 0 | 1 | 2;

export function shinyTier(data: { shiny?: unknown; shiny_tier?: unknown }): ShinyTier {
	if (data.shiny !== true) return 0;
	return data.shiny_tier === 1 || data.shiny_tier === 2 ? data.shiny_tier : 0;
}

// Each star occupies a 24 x 24 cell, including the outline. Share the geometry
// between the popup SVG and the map's canvas, independent of installed fonts.
export const starPath =
	"M12 2 L15 8.5 22 9.5 17 14.5 18.2 21.5 12 18 5.8 21.5 7 14.5 2 9.5 9 8.5 Z";
export const starOutline = "#101827";

export function shinyBadge(tier: ShinyTier) {
	if (!tier) return;
	return tier === 1 ? { color: "#47b5ff", count: 2 } : { color: "#ffcf31", count: 3 };
}
