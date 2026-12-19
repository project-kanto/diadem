import { afterEach, expect, it, vi } from "vitest";
import type maplibre from "maplibre-gl";
import { FeatureTypes, getIconFeature } from "./featureTypes";
import { ensureMapImage, getMapImageId } from "./images";
import { shinyTier, type ShinyTier } from "@/lib/utils/shinyTier";

const shinyUrl = "/assets/kanto-shiny/25?v=3";

function marker(shiny: boolean, shiny_tier?: ShinyTier) {
	return getIconFeature("spawn", [2, 1], {
		id: "pokemon-spawn",
		imageUrl: shiny ? shinyUrl : "/assets/pokemon/25.png",
		imageSize: 0.4,
		selectedScale: 1,
		expires: null,
		shinyTier: shinyTier({ shiny, shiny_tier })
	}).properties;
}

afterEach(() => vi.unstubAllGlobals());

it("preserves ordinary marker properties, request and cache keys exactly without a tier", () => {
	for (const shiny of [false, true]) {
		const url = shiny ? shinyUrl : "/assets/pokemon/25.png";
		const props = marker(shiny);
		expect(props).toStrictEqual({
			id: "pokemon-spawn",
			type: FeatureTypes.ICON,
			imageUrl: url + "?w=64",
			imageId: url,
			imageSize: 0.4,
			selectedScale: 1,
			dimmed: false,
			expires: null
		});
		expect(getMapImageId(props)).toBe(url);
		expect(getMapImageId({ ...props, dimmed: true })).toBe(url + "/dimmed");
		expect(marker(shiny, 0)).toStrictEqual(props);
	}
});

it("keeps the sprite URL, separates both caches and draws stars within the existing hit box", async () => {
	const sprite = { width: 80, height: 128 };
	const context = {
		drawImage: vi.fn(),
		translate: vi.fn(),
		scale: vi.fn(),
		fill: vi.fn(),
		stroke: vi.fn(),
		getImageData: vi.fn((_x, _y, width, height) => ({ width, height }))
	};
	vi.stubGlobal("document", { createElement: () => ({ getContext: () => context }) });
	vi.stubGlobal("Path2D", class {});
	const map = {
		hasImage: () => false,
		loadImage: vi.fn(async () => ({ data: sprite })),
		addImage: vi.fn()
	};
	const keys = new Set<string>();
	for (const tier of [0, 1, 2] as const) {
		const props = marker(true, tier);
		expect(props.imageUrl).toBe(marker(true).imageUrl);
		keys.add(getMapImageId(props));
		keys.add(getMapImageId({ ...props, dimmed: true }));
		context.stroke.mockClear();
		await ensureMapImage(map as unknown as maplibre.Map, props);
		expect(map.addImage).toHaveBeenLastCalledWith(props.imageId, sprite);
		expect(context.stroke).toHaveBeenCalledTimes(tier ? tier + 1 : 0);
	}
	expect(keys.size).toBe(6);
	expect(map.loadImage).toHaveBeenCalledTimes(3);
	expect(context.getImageData).toHaveBeenCalledTimes(2);
});
