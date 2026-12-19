import type { MapObjectIconProperties } from "@/lib/map/render/featureTypes";
import { shinyBadge, starOutline, starPath } from "@/lib/utils/shinyTier";
import type maplibre from "maplibre-gl";

const loadedImages: { [key: string]: HTMLImageElement | ImageBitmap | ImageData } = {};

const pendingImageLoads = new WeakMap<maplibre.Map, Map<string, Promise<void>>>();

export function getMapImageId(props: Pick<MapObjectIconProperties, "imageId" | "dimmed">) {
	return props.dimmed ? props.imageId + "/dimmed" : props.imageId;
}

export async function ensureMapImage(map: maplibre.Map, props: MapObjectIconProperties) {
	const imageId = getMapImageId(props);
	if (!imageId || !props.imageUrl || map.hasImage(imageId)) return;

	let pendingForMap = pendingImageLoads.get(map);
	if (!pendingForMap) {
		pendingForMap = new Map<string, Promise<void>>();
		pendingImageLoads.set(map, pendingForMap);
	}
	const pending = pendingForMap.get(imageId);

	if (pending) {
		await pending;
		// The map may have been removed while we awaited the in-flight load.
		if (!map._removed && !map.hasImage(imageId)) {
			const imageData = loadedImages[imageId];
			if (imageData) map.addImage(imageId, imageData);
		}
		return;
	}

	const loadPromise = (async () => {
		let imageData = loadedImages[imageId];
		if (!imageData) {
			try {
				const image = await map.loadImage(props.imageUrl);
				imageData = renderMapImage(image.data, props);
				loadedImages[imageId] = imageData;
			} catch (e) {
				// URL may not be directly loadable (e.g. virtual URL)
			}
		}

		// The map may have been removed while the image was loading.
		if (imageData && !map._removed && !map.hasImage(imageId)) {
			map.addImage(imageId, imageData);
		}
	})();

	pendingForMap.set(imageId, loadPromise);
	try {
		await loadPromise;
	} finally {
		pendingForMap.delete(imageId);
	}
}

export async function ensureMapImages(map: maplibre.Map, features: MapObjectIconProperties[]) {
	const unique = [...new Map(features.map((f) => [getMapImageId(f), f])).values()];
	await Promise.all(unique.map((props) => ensureMapImage(map, props)));
}

function renderMapImage(
	image: HTMLImageElement | ImageBitmap,
	{ dimmed, shinyTier }: MapObjectIconProperties
): ImageData | HTMLImageElement | ImageBitmap {
	const badge = shinyBadge(shinyTier ?? 0);
	if (!dimmed && !badge) return image;

	const canvas = document.createElement("canvas");
	canvas.width = image.width;
	canvas.height = image.height;

	const context = canvas.getContext("2d");
	if (!context) return image;

	if (dimmed) context.filter = "grayscale(80%)";
	context.drawImage(image, 0, 0);

	if (badge) {
		// Draw inside the original hit box. Stack stars on narrow, tall sprites.
		const { width, height } = canvas;
		const vertical = width < height * 0.8;
		const size = Math.min(
			Math.max(width, height) * 0.31,
			width,
			height,
			(vertical ? height : width) / badge.count
		);
		context.filter = "none";
		context.translate(width - size * (vertical ? 1 : badge.count), 0);
		context.scale(size / 24, size / 24);
		context.lineJoin = "round";
		context.lineWidth = 3;
		context.strokeStyle = starOutline;
		context.fillStyle = badge.color;
		const star = new Path2D(starPath);
		for (let i = 0; i < badge.count; i++) {
			context.fill(star);
			context.stroke(star);
			context.translate(vertical ? 0 : 24, vertical ? 24 : 0);
		}
	}
	return context.getImageData(0, 0, canvas.width, canvas.height);
}
