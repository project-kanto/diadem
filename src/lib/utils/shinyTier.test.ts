import { describe, expect, it, vi } from "vitest";
import { shinyBadge, shinyTier } from "./shinyTier";
import { loadRemoteLocale, mPokemon, mShinyTier } from "@/lib/services/ingameLocale";
import messages from "../../../messages/en.json";

vi.mock("@/lib/services/masterfile", () => ({ getMasterPokemon: () => undefined }));
vi.mock("@/lib/utils/gymUtils", () => ({}));
vi.mock("@/lib/utils/pokemonUtils", () => ({}));
vi.mock("@/lib/utils/pokestopUtils", () => ({}));
vi.mock("@/lib/utils/appPath", () => ({ appPath: (path: string) => path }));
vi.mock("@/lib/paraglide/runtime", () => ({ getLocale: () => "en" }));
vi.mock("@/lib/paraglide/messages", () => ({
	contest_shiny: () => messages.contest_shiny,
	blue_shiny: () => messages.blue_shiny,
	exotic_shiny: () => messages.exotic_shiny
}));

describe("personal shiny tiers", () => {
	it("requires the shiny flag and an exact tier number", () => {
		for (const shiny_tier of [undefined, null, 0, -1, 1.5, 3, 99, "1", true]) {
			expect(shinyTier({ shiny: true, shiny_tier })).toBe(0);
		}
		for (const shiny_tier of [1, 2]) {
			expect(shinyTier({ shiny: true, shiny_tier })).toBe(shiny_tier);
			for (const shiny of [false, undefined, "true", 1]) {
				expect(shinyTier({ shiny, shiny_tier })).toBe(0);
			}
		}
	});

	it("preserves popup names and no extra badge without a tier, and labels both higher tiers", async () => {
		await loadRemoteLocale("en", async () => Response.json({ poke_25: "Pikachu" }));
		const pokemon = { pokemon_id: 25, shiny: true };
		expect(mPokemon({ pokemon_id: 25 })).toBe("Pikachu");
		expect(mPokemon({ ...pokemon, shiny: false })).toBe("Pikachu");
		expect(mPokemon(pokemon)).toBe("Pikachu ✨");
		expect(mPokemon({ ...pokemon, shiny_tier: 0 })).toBe("Pikachu ✨");
		expect(shinyBadge(shinyTier(pokemon))).toBeUndefined();
		expect(mShinyTier(0)).toBe("Shiny");
		expect(mPokemon({ ...pokemon, shiny_tier: 1 })).toBe("Pikachu (Blue Shiny)");
		expect(mPokemon({ ...pokemon, shiny_tier: 2 })).toBe("Pikachu (Exotic Shiny)");
		expect(shinyBadge(1)).toEqual({ color: "#20f8f0", count: 2 });
		expect(shinyBadge(2)).toEqual({ color: "#df0c46", count: 3 });
	});
});
