import { expect, it, vi } from "vitest";
import { MapObjectType } from "@/lib/mapObjects/mapObjectTypes";
import type { PokemonData } from "@/lib/types/mapObjectData/pokemon";

const { render, select } = vi.hoisted(() => ({ render: vi.fn(() => []), select: vi.fn() }));
vi.mock("./render/manageGeojson", () => ({ updateMapObjectsGeoJson: vi.fn() }));
vi.mock("./render/renderMapObjects", () => ({ getRenderer: () => ({ render }) }));
vi.mock("@/lib/services/userSettings.svelte", () => ({ getUserSettings: () => ({ actions: {} }) }));
vi.mock("@/lib/mapObjects/currentSelectedState.svelte.js", () => ({
	getCurrentSelectedData: () => select.mock.lastCall?.[0],
	setCurrentSelectedData: select,
	isCurrentSelectedOverwrite: () => false
}));

it("refreshes a stationary selected spawn on a tier change, including rollback", async () => {
	vi.stubGlobal("$state", (value: unknown) => value);
	try {
		const { updateFeatures, hasSeenShinyTier } = await import("./featuresGen.svelte");
		const original = {
			mapId: "pokemon-1",
			type: MapObjectType.POKEMON,
			lat: 1,
			lon: 2,
			shiny: true
		} as PokemonData;
		select(original);
		const scan = (pokemon: PokemonData) => updateFeatures({ [pokemon.mapId]: pokemon });
		scan(original);
		scan({ ...original });
		expect(render).toHaveBeenCalledTimes(1);
		expect(hasSeenShinyTier()).toBe(false);
		for (const shiny_tier of [1, 2, undefined] as const) {
			const next = { ...original, shiny_tier };
			scan(next);
			expect(select).toHaveBeenLastCalledWith(next, false);
			expect(hasSeenShinyTier()).toBe(true);
		}
		expect(render).toHaveBeenCalledTimes(4);
	} finally {
		vi.unstubAllGlobals();
	}
});
