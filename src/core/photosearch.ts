/** Story M3: where a background photo came from, the examples that ship with cycle-in, and photo
 * search through Openverse. Pure: the shell fetches; this builds the address, reads the answer,
 * ranks it, and writes the credit. */
import { isWebLink } from "./checkin";
import type { Subject } from "./backdrop";
import { CENTRE } from "./backdrop";

/** Who made a photo and where it lives, kept with the photo and shown on peek. Every address is a
 * web address (`isWebLink`) or absent, so the credit can link to it as it is. */
export interface Credit {
  /** The photo's own title, if it has one. */
  readonly title?: string;
  readonly by?: string;
  readonly byUrl?: string;
  /** The photo's page on its site. */
  readonly pageUrl: string;
  /** The site, as it names itself: "StockSnap", "Flickr". */
  readonly site: string;
  readonly siteUrl?: string;
  /** "CC0 1.0", "Public Domain Mark 1.0". */
  readonly licence: string;
  readonly licenceUrl?: string;
}

/** Long side, in pixels, below which a photo looks soft as a computer background. */
export const SHARP_SIDE = 1920;

// ── the examples (docs/example-backgrounds.md) ────────────────────────────────────────────────

export interface Example {
  /** Its file: `public/backgrounds/<key>.jpg`, with a small copy in `thumbs/`. */
  readonly key: string;
  readonly alt: string;
  readonly subject: Subject;
  readonly credit: Credit;
}

const CC0 = { licence: "CC0 1.0", licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/" } as const;
const STOCKSNAP = { site: "StockSnap", siteUrl: "https://stocksnap.io" } as const;

const snap = (key: string, alt: string, title: string, by: string, author: string, page: string, subject: Subject = CENTRE): Example => ({
  key,
  alt,
  subject,
  credit: {
    title,
    by,
    byUrl: `https://stocksnap.io/author/${author}`,
    pageUrl: `https://stocksnap.io/photo/${page}`,
    ...STOCKSNAP,
    ...CC0,
  },
});

/** Ryan's 13 picks (2026-12-13), with the credits StockSnap and WordPress Photos give. */
export const EXAMPLES: readonly Example[] = [
  snap("animal-1", "A pug wrapped in a striped blanket on a forest path", "Pug Dog", "Matthew Henry", "200", "pug-dog-JHPVE3XLUE", { x: 0.5, y: 0.2 }),
  snap("animal-2", "A golden retriever yawning against a pale sky", "Dog Pet", "Michal Kulesza", "5384", "dog-pet-4T0BQID9GS", { x: 0.45, y: 0.35 }),
  snap("animal-3", "A dog and a cat curled up together in the leaves", "Dog Cat", "Krista Mangulsone", "18923", "dog-cat-YNI4E0XAAS"),
  snap("landscape-2", "Snowy mountains under a golden evening cloud", "Mountains Mountain", "Elliott Chau", "elliott", "mountains-mountain-AXGGPGUUML"),
  snap("landscape-4", "A wooden dock on a still lake in morning sun", "Dock Lake", "Matt Bango", "mattbangophotos", "dock-lake-UBHIXTOCI7"),
  snap("water-3", "A white house among trees on the shore of a calm lake", "Lake Water", "Leeroy", "374", "lake-water-62DB16AB14"),
  snap("sky-1", "Pink sunrise over waves on a beach", "Sunrise Beach", "Vikram Mudaliar", "1017", "sunrise-beach-YGV6SF4MZU"),
  snap("sky-3", "An orange sun setting over the sea", "Ocean Sunset", "Wyncliffe", "wyncliffe", "ocean-sunset-GXT9B38XWG"),
  snap("sky-4", "A pastel pink and blue sky over a quiet beach", "Pastel Beach", "Ethan Brooke", "seoulinspired", "pastel-beach-LD4NXVRRBL"),
  {
    key: "homey-5",
    alt: "A hand holding a cup of tea above a lake among hills",
    subject: CENTRE,
    credit: {
      title: "Cup of tea",
      by: "Umesh Balayar",
      pageUrl: "https://wordpress.org/photos/photo/79263ef338/",
      site: "WordPress Photos",
      siteUrl: "https://wordpress.org/photos/",
      ...CC0,
    },
  },
  snap("garden-1", "White daffodils in a green meadow", "Flowers Garden", "Ales Krivec", "dreamypixel", "flowers-garden-LB6S9HXDJ2"),
  snap("garden-2", "Yellow daisies in the sun", "Flower Garden", "Steinar Hovland", "5565", "flower-garden-BU3MUUEWMU"),
  snap("garden-3", "Deep blue hydrangea flowers", "Flowers Garden", "Gaetano Cessati", "34605", "flowers-garden-WE6XFLLXAA"),
];

export function exampleByKey(key: string): Example | undefined {
  return EXAMPLES.find((e) => e.key === key);
}

// ── search (Openverse: CC0 and public-domain images, no key) ──────────────────────────────────

export const OPENVERSE_API = "https://api.openverse.org/v1/images/";
export const MAX_QUERY = 100;
export const PAGE_SIZE = 20;

export interface Hit {
  readonly id: string;
  /** The image itself. */
  readonly url: string;
  /** A small copy for the results grid. */
  readonly thumbnail: string;
  readonly width: number;
  readonly height: number;
  readonly credit: Credit;
}

/** The search address for what was typed, or undefined when there's nothing to search for. */
export function searchUrl(query: string): string | undefined {
  const q = query.trim();
  if (q === "" || q.length > MAX_QUERY) return undefined;
  const p = new URLSearchParams({ q, license: "cc0,pdm", page_size: String(PAGE_SIZE), mature: "false" });
  return `${OPENVERSE_API}?${p.toString()}`;
}

const SITES: Readonly<Record<string, readonly [string, string]>> = {
  stocksnap: ["StockSnap", "https://stocksnap.io"],
  flickr: ["Flickr", "https://www.flickr.com"],
  wikimedia: ["Wikimedia Commons", "https://commons.wikimedia.org"],
  wordpress: ["WordPress Photos", "https://wordpress.org/photos/"],
  nappy: ["nappy", "https://nappy.co"],
  rawpixel: ["rawpixel", "https://www.rawpixel.com"],
};

const LICENCES: Readonly<Record<string, string>> = { cc0: "CC0", pdm: "Public Domain Mark" };

const str = (o: object, k: string): string | undefined => {
  const v: unknown = Reflect.get(o, k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : undefined;
};
const web = (o: object, k: string): string | undefined => {
  const v = str(o, k);
  return v !== undefined && isWebLink(v) ? v : undefined;
};
const size = (o: object, k: string): number | undefined => {
  const v: unknown = Reflect.get(o, k);
  return typeof v === "number" && Number.isInteger(v) && v > 0 ? v : undefined;
};

/** One Openverse result, or undefined if it lacks what a background needs: an image, its page,
 * its size, and a licence cycle-in asked for. */
export function hitOf(r: unknown): Hit | undefined {
  if (typeof r !== "object" || r === null) return undefined;
  const id = str(r, "id");
  const url = web(r, "url");
  const pageUrl = web(r, "foreign_landing_url");
  const width = size(r, "width");
  const height = size(r, "height");
  const lic = str(r, "license");
  const licName = lic === undefined ? undefined : LICENCES[lic];
  if (id === undefined || url === undefined || pageUrl === undefined || width === undefined || height === undefined || licName === undefined) {
    return undefined;
  }
  const provider = str(r, "source") ?? str(r, "provider") ?? "";
  const known = SITES[provider];
  const version = str(r, "license_version");
  const title = str(r, "title");
  const by = str(r, "creator");
  const byUrl = web(r, "creator_url");
  const licenceUrl = web(r, "license_url");
  const credit: Credit = {
    pageUrl,
    site: known?.[0] ?? (provider === "" ? "Openverse" : provider),
    licence: version === undefined ? licName : `${licName} ${version}`,
    ...(title !== undefined ? { title } : {}),
    ...(by !== undefined ? { by } : {}),
    ...(byUrl !== undefined ? { byUrl } : {}),
    ...(known !== undefined ? { siteUrl: known[1] } : {}),
    ...(licenceUrl !== undefined ? { licenceUrl } : {}),
  };
  return { id, url, thumbnail: web(r, "thumbnail") ?? url, width, height, credit };
}

/** The usable results of an Openverse answer, sharp ones first, each group in Openverse's order. */
export function parseHits(json: unknown): Hit[] {
  if (typeof json !== "object" || json === null) return [];
  const results: unknown = Reflect.get(json, "results");
  if (!Array.isArray(results)) return [];
  const hits: Hit[] = [];
  const seen = new Set<string>();
  for (const r of results) {
    const h = hitOf(r);
    if (h !== undefined && !seen.has(h.id)) {
      seen.add(h.id);
      hits.push(h);
    }
  }
  return [...hits.filter((h) => !isSoft(h)), ...hits.filter(isSoft)];
}

/** Whether a photo is too small to look sharp filling a computer screen. */
export function isSoft(s: { readonly width: number; readonly height: number }): boolean {
  return Math.max(s.width, s.height) < SHARP_SIDE;
}
