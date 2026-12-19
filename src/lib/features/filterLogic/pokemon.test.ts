import { describe, expect, it, vi } from "vitest";
import { matchPokemonFilterset } from "./pokemon";
import type { FilterPokemon } from "../filters/filters";
import type { PokemonData } from "@/lib/types/mapObjectData/pokemon";
vi.mock("@/lib/mapObjects/currentSelectedState.svelte", () => ({
	isCurrentSelectedOverwrite: () => false
}));
vi.mock("@/lib/services/userSettings.svelte", () => ({ getUserSettings: () => ({}) }));
vi.mock("@/lib/utils/pokemonUtils", () => ({ getBestRank: () => undefined, League: {} }));
vi.mock("../filters/icons", () => ({ IconCategory: { POKEMON: "pokemon" } }));

describe("shiny species filtering", () => {
	it("supports every Gen 1 species with normal, shiny and unrestricted filters", () => {
		for (let id = 1; id <= 151; id++) {
			for (const shiny of [undefined, true, false]) {
				const filter = {
					enabled: true,
					filters: [{ enabled: true, pokemon: [{ pokemon_id: id, form: 0 }], shiny }]
				} as FilterPokemon;
				for (const actual of [true, false]) {
					const pokemon = { pokemon_id: id, form: 0, shiny: actual } as PokemonData;
					expect(Boolean(matchPokemonFilterset(pokemon, filter))).toBe(
						shiny === undefined || shiny === actual
					);
					expect(
						matchPokemonFilterset({ ...pokemon, pokemon_id: (id % 151) + 1 }, filter)
					).toBeUndefined();
				}
			}
		}
	});
});

describe("legendary filtering", () => {
	it("includes all five Gen 1 legendaries, including Mew, and stacks with shiny", () => {
		for (let id = 1; id <= 151; id++)
			for (const shiny of [true, false]) {
				const filter = {
					enabled: true,
					filters: [{ enabled: true, legendary: true, shiny: true }]
				} as FilterPokemon;
				const pokemon = { pokemon_id: id, form: 0, shiny } as PokemonData;
				expect(Boolean(matchPokemonFilterset(pokemon, filter))).toBe(
					[144, 145, 146, 150, 151].includes(id) && shiny
				);
			}
	});
});

describe("saved shiny tier choices", () => {
	it("leaves old settings unchanged and matches all tiers by default", async () => {
		const { FiltersetPokemonSchema } = await import("../filters/filtersetSchemas");
		const saved = {
			id: "shiny",
			title: { message: "filter_template_pokemon_fallback" },
			enabled: true,
			icon: { isUserSelected: false },
			shiny: true
		};
		expect(FiltersetPokemonSchema.parse(saved)).toStrictEqual(saved);
		expect(FiltersetPokemonSchema.safeParse({ ...saved, shinyTier: 3 }).success).toBe(false);
		for (const tier of [undefined, 0, 1, 2]) {
			const settings = tier === undefined ? saved : { ...saved, shinyTier: tier };
			const filterset = FiltersetPokemonSchema.parse(JSON.parse(JSON.stringify(settings)));
			expect(filterset).toStrictEqual(settings);
			const filter = { enabled: true, filters: [filterset] } as FilterPokemon;
			for (const actual of [undefined, 0, 1, 2] as const) {
				const pokemon = { shiny: true, shiny_tier: actual } as PokemonData;
				expect(Boolean(matchPokemonFilterset(pokemon, filter))).toBe(
					tier === undefined || tier === (actual ?? 0)
				);
				expect(matchPokemonFilterset({ ...pokemon, shiny: false }, filter)).toBeUndefined();
			}
		}
	});
});
