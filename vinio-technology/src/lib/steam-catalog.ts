import { prisma } from "./prisma";
import { pickAccentForSeed, removeVietnameseTones, slugify } from "./utils";

export interface ExternalSteamGame {
  steamAppId: number;
  name: string;
  coverUrl: string;
  heroBgUrl: string;
  storeUrl: string;
  developer?: string;
  releaseYear?: number;
  genres?: string[];
}

// Built-in global PC games catalog fallback (works instantaneously even if Vietnamese ISP blocks store.steampowered.com DNS!)
const GLOBAL_PC_FALLBACK_CATALOG: Array<{
  steamAppId: number;
  name: string;
  developer: string;
  releaseYear: number;
  genres: string[];
}> = [
  { steamAppId: 367520, name: "Hollow Knight", developer: "Team Cherry", releaseYear: 2017, genres: ["Metroidvania", "Indie"] },
  { steamAppId: 814380, name: "Sekiro: Shadows Die Twice", developer: "FromSoftware", releaseYear: 2019, genres: ["Hành động", "Soulslike"] },
  { steamAppId: 377160, name: "Fallout 4", developer: "Bethesda Game Studios", releaseYear: 2015, genres: ["RPG", "Thế giới mở"] },
  { steamAppId: 22380, name: "Fallout: New Vegas", developer: "Obsidian Entertainment", releaseYear: 2010, genres: ["RPG", "Hậu tận thế"] },
  { steamAppId: 1716740, name: "Starfield", developer: "Bethesda Game Studios", releaseYear: 2023, genres: ["RPG", "Sci-Fi"] },
  { steamAppId: 990080, name: "Hogwarts Legacy", developer: "Avalanche Software", releaseYear: 2023, genres: ["RPG", "Thế giới mở"] },
  { steamAppId: 1623730, name: "Palworld", developer: "Pocketpair", releaseYear: 2024, genres: ["Sinh tồn", "Co-op"] },
  { steamAppId: 105600, name: "Terraria", developer: "Re-Logic", releaseYear: 2011, genres: ["Sandbox", "Phiêu lưu"] },
  { steamAppId: 1145360, name: "Hades", developer: "Supergiant Games", releaseYear: 2020, genres: ["Roguelike", "Indie"] },
  { steamAppId: 1145350, name: "Hades II", developer: "Supergiant Games", releaseYear: 2024, genres: ["Roguelike", "Indie"] },
  { steamAppId: 264710, name: "Subnautica", developer: "Unknown Worlds", releaseYear: 2018, genres: ["Sinh tồn", "Khám phá"] },
  { steamAppId: 892970, name: "Valheim", developer: "Iron Gate Studio", releaseYear: 2021, genres: ["Sinh tồn", "Co-op"] },
  { steamAppId: 294100, name: "RimWorld", developer: "Ludeon Studios", releaseYear: 2018, genres: ["Chiến thuật", "Mô phỏng"] },
  { steamAppId: 427520, name: "Factorio", developer: "Wube Software", releaseYear: 2020, genres: ["Xây dựng", "Mô phỏng"] },
  { steamAppId: 526870, name: "Satisfactory", developer: "Coffee Stain Studios", releaseYear: 2024, genres: ["Xây dựng", "Thế giới mở"] },
  { steamAppId: 108600, name: "Project Zomboid", developer: "The Indie Stone", releaseYear: 2013, genres: ["Sinh tồn", "Zombie"] },
  { steamAppId: 1966720, name: "Lethal Company", developer: "Zeekerss", releaseYear: 2023, genres: ["Kinh dị", "Co-op"] },
  { steamAppId: 374320, name: "DARK SOULS III", developer: "FromSoftware", releaseYear: 2016, genres: ["Soulslike", "RPG"] },
  { steamAppId: 1627720, name: "Lies of P", developer: "NEOWIZ", releaseYear: 2023, genres: ["Soulslike", "Hành động"] },
  { steamAppId: 601150, name: "Devil May Cry 5", developer: "CAPCOM", releaseYear: 2019, genres: ["Hành động", "Chặt chém"] },
  { steamAppId: 2215430, name: "Ghost of Tsushima DIRECTOR'S CUT", developer: "Sucker Punch", releaseYear: 2024, genres: ["Hành động", "Thế giới mở"] },
  { steamAppId: 1593500, name: "God of War", developer: "Santa Monica Studio", releaseYear: 2022, genres: ["Hành động", "Phiêu lưu"] },
  { steamAppId: 2322010, name: "God of War Ragnarök", developer: "Santa Monica Studio", releaseYear: 2024, genres: ["Hành động", "Phiêu lưu"] },
  { steamAppId: 1817070, name: "Marvel's Spider-Man Remastered", developer: "Insomniac Games", releaseYear: 2022, genres: ["Hành động", "Thế giới mở"] },
  { steamAppId: 244210, name: "Assetto Corsa", developer: "Kunos Simulazioni", releaseYear: 2014, genres: ["Đua xe", "Mô phỏng"] },
  { steamAppId: 284160, name: "BeamNG.drive", developer: "BeamNG", releaseYear: 2015, genres: ["Mô phỏng", "Đua xe"] },
  { steamAppId: 1551360, name: "Forza Horizon 5", developer: "Playground Games", releaseYear: 2021, genres: ["Đua xe", "Thế giới mở"] },
  { steamAppId: 261550, name: "Mount & Blade II: Bannerlord", developer: "TaleWorlds", releaseYear: 2022, genres: ["Chiến thuật", "RPG"] },
  { steamAppId: 1771300, name: "Kingdom Come: Deliverance II", developer: "Warhorse Studios", releaseYear: 2025, genres: ["RPG", "Trung cổ"] },
  { steamAppId: 2246340, name: "Monster Hunter Wilds", developer: "CAPCOM", releaseYear: 2025, genres: ["Hành động", "Co-op"] },
  { steamAppId: 2054970, name: "Dragon's Dogma 2", developer: "CAPCOM", releaseYear: 2024, genres: ["RPG", "Hành động"] },
  { steamAppId: 1222670, name: "The Sims 4", developer: "Maxis", releaseYear: 2014, genres: ["Mô phỏng", "Đời sống"] },
  { steamAppId: 255710, name: "Cities: Skylines", developer: "Colossal Order", releaseYear: 2015, genres: ["Xây dựng", "Mô phỏng"] },
  { steamAppId: 949230, name: "Cities: Skylines II", developer: "Colossal Order", releaseYear: 2023, genres: ["Xây dựng", "Mô phỏng"] },
  { steamAppId: 394360, name: "Hearts of Iron IV", developer: "Paradox", releaseYear: 2016, genres: ["Chiến thuật", "Lịch sử"] },
  { steamAppId: 289070, name: "Sid Meier's Civilization VI", developer: "Firaxis Games", releaseYear: 2016, genres: ["Chiến thuật", "Theo lượt"] },
  { steamAppId: 550, name: "Left 4 Dead 2", developer: "Valve", releaseYear: 2009, genres: ["Bắn súng", "Co-op"] },
  { steamAppId: 4000, name: "Garry's Mod", developer: "Facepunch Studios", releaseYear: 2006, genres: ["Sandbox", "Cộng đồng"] },
  { steamAppId: 220, name: "Half-Life 2", developer: "Valve", releaseYear: 2004, genres: ["Bắn súng", "Sci-Fi"] },
  { steamAppId: 620, name: "Portal 2", developer: "Valve", releaseYear: 2011, genres: ["Giải đố", "Sci-Fi"] },
  { steamAppId: 730, name: "Counter-Strike 2", developer: "Valve", releaseYear: 2023, genres: ["FPS", "Thi đấu"] },
  { steamAppId: 570, name: "Dota 2", developer: "Valve", releaseYear: 2013, genres: ["MOBA", "Chiến thuật"] },
  { steamAppId: 782330, name: "DOOM Eternal", developer: "id Software", releaseYear: 2020, genres: ["FPS", "Hành động"] },
  { steamAppId: 2124490, name: "SILENT HILL 2", developer: "Bloober Team", releaseYear: 2024, genres: ["Kinh dị sinh tồn"] },
  { steamAppId: 1888930, name: "The Last of Us Part I", developer: "Naughty Dog", releaseYear: 2023, genres: ["Hành động", "Phiêu lưu"] },
  { steamAppId: 1151640, name: "Horizon Zero Dawn", developer: "Guerrilla", releaseYear: 2020, genres: ["RPG", "Thế giới mở"] },
  { steamAppId: 524220, name: "NieR:Automata", developer: "PlatinumGames", releaseYear: 2017, genres: ["RPG", "Hành động"] },
  { steamAppId: 1687950, name: "Persona 5 Royal", developer: "ATLUS", releaseYear: 2022, genres: ["JRPG"] },
  { steamAppId: 2909400, name: "FINAL FANTASY VII REBIRTH", developer: "Square Enix", releaseYear: 2025, genres: ["RPG", "Hành động"] },
  { steamAppId: 1364780, name: "Street Fighter 6", developer: "CAPCOM", releaseYear: 2023, genres: ["Đối kháng"] },
  { steamAppId: 1778820, name: "TEKKEN 8", developer: "Bandai Namco", releaseYear: 2024, genres: ["Đối kháng"] },
  { steamAppId: 2300320, name: "Farming Simulator 25", developer: "GIANTS Software", releaseYear: 2024, genres: ["Mô phỏng", "Nông trại"] },
  { steamAppId: 270880, name: "American Truck Simulator", developer: "SCS Software", releaseYear: 2016, genres: ["Mô phỏng", "Lái xe"] },
  { steamAppId: 252490, name: "Rust", developer: "Facepunch Studios", releaseYear: 2018, genres: ["Sinh tồn", "Multiplayer"] },
  { steamAppId: 2399830, name: "ARK: Survival Ascended", developer: "Studio Wildcard", releaseYear: 2023, genres: ["Sinh tồn", "Khủng long"] },
  { steamAppId: 275850, name: "No Man's Sky", developer: "Hello Games", releaseYear: 2016, genres: ["Khám phá", "Sci-Fi"] },
  { steamAppId: 648800, name: "Raft", developer: "Redbeet Interactive", releaseYear: 2022, genres: ["Sinh tồn", "Co-op"] },
  { steamAppId: 1326470, name: "Sons Of The Forest", developer: "Endnight Games", releaseYear: 2024, genres: ["Sinh tồn", "Kinh dị"] },
  { steamAppId: 1172470, name: "Apex Legends", developer: "Respawn", releaseYear: 2020, genres: ["Battle Royale", "FPS"] },
  { steamAppId: 1203220, name: "NARAKA: BLADEPOINT", developer: "24 Entertainment", releaseYear: 2021, genres: ["Hành động", "Battle Royale"] },
];

function toSteamGameItem(entry: (typeof GLOBAL_PC_FALLBACK_CATALOG)[number]): ExternalSteamGame {
  return {
    steamAppId: entry.steamAppId,
    name: entry.name,
    developer: entry.developer,
    releaseYear: entry.releaseYear,
    genres: entry.genres,
    coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${entry.steamAppId}/header.jpg`,
    heroBgUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${entry.steamAppId}/library_hero.jpg`,
    storeUrl: `https://store.steampowered.com/app/${entry.steamAppId}/`,
  };
}

export async function searchSteamStoreCatalog(query: string): Promise<ExternalSteamGame[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  // Support pasting a Steam store URL directly, e.g. https://store.steampowered.com/app/367520/Hollow_Knight/
  const urlMatch = trimmed.match(/store\.steampowered\.com\/app\/(\d+)/i);
  if (urlMatch) {
    const appId = Number(urlMatch[1]);
    const detail = await fetchSteamAppDetails(appId);
    if (detail) return [detail];
  }

  // First try live Steam Store Search API with a short 3s timeout
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(trimmed)}&l=english&cc=US`,
      {
        headers: { "User-Agent": "VinioTechnologyModHub/1.0" },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);
    if (res.ok) {
      const data = (await res.json()) as {
        items?: Array<{ id: number; name: string }>;
      };
      if (data.items && data.items.length > 0) {
        return data.items
          .filter((item) => item.id && item.name)
          .slice(0, 12)
          .map((item) => ({
            steamAppId: item.id,
            name: item.name,
            coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${item.id}/header.jpg`,
            heroBgUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${item.id}/library_hero.jpg`,
            storeUrl: `https://store.steampowered.com/app/${item.id}/`,
          }));
      }
    }
  } catch {
    // Gracefully fall back to built-in global PC catalog if Steam API is blocked by ISP DNS
  }

  const norm = removeVietnameseTones(trimmed);
  return GLOBAL_PC_FALLBACK_CATALOG.filter(
    (g) =>
      removeVietnameseTones(g.name).includes(norm) ||
      removeVietnameseTones(g.developer).includes(norm) ||
      g.genres.some((gen) => removeVietnameseTones(gen).includes(norm))
  )
    .slice(0, 12)
    .map(toSteamGameItem);
}

export async function fetchSteamAppDetails(steamAppId: number): Promise<
  (ExternalSteamGame & {
    developer?: string;
    releaseYear?: number;
    genres?: string[];
    description?: string;
  }) | null
> {
  const localMatch = GLOBAL_PC_FALLBACK_CATALOG.find((g) => g.steamAppId === steamAppId);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(
      `https://store.steampowered.com/api/appdetails?appids=${steamAppId}&l=english`,
      { headers: { "User-Agent": "VinioTechnologyModHub/1.0" }, signal: controller.signal }
    );
    clearTimeout(timeout);
    if (res.ok) {
      const json = (await res.json()) as Record<
        string,
        {
          success: boolean;
          data?: {
            name: string;
            short_description?: string;
            developers?: string[];
            genres?: Array<{ description: string }>;
            release_date?: { date?: string };
          };
        }
      >;
      const entry = json[String(steamAppId)];
      if (entry?.success && entry.data) {
        const yearMatch = entry.data.release_date?.date?.match(/(19|20)\d{2}/);
        return {
          steamAppId,
          name: entry.data.name,
          developer: entry.data.developers?.[0],
          releaseYear: yearMatch ? Number(yearMatch[0]) : undefined,
          genres: entry.data.genres?.map((g) => g.description) || ["PC Game"],
          description: entry.data.short_description,
          coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${steamAppId}/header.jpg`,
          heroBgUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${steamAppId}/library_hero.jpg`,
          storeUrl: `https://store.steampowered.com/app/${steamAppId}/`,
        };
      }
    }
  } catch {
    // Fallback below
  }

  if (localMatch) {
    return {
      ...toSteamGameItem(localMatch),
      description: `Kho mod cộng đồng 100% miễn phí cho ${localMatch.name} trên Vinio Technology.`,
    };
  }

  return null;
}

export async function activateSteamGameHub(steamAppId: number, fallbackName?: string) {
  const existing = await prisma.game.findUnique({ where: { steamAppId } });
  if (existing) return existing;

  const details = await fetchSteamAppDetails(steamAppId);
  const name = details?.name || fallbackName || `Steam Game #${steamAppId}`;
  const baseSlug = slugify(name) || `game-${steamAppId}`;
  const slugConflict = await prisma.game.findUnique({ where: { slug: baseSlug } });
  const slug = slugConflict ? `${baseSlug}-${steamAppId}` : baseSlug;

  return prisma.game.create({
    data: {
      slug,
      name,
      normalizedName: removeVietnameseTones(name),
      steamAppId,
      storeUrl: details?.storeUrl || `https://store.steampowered.com/app/${steamAppId}/`,
      catalogStatus: "CATALOG_ONLY",
      isCustomGame: false,
      genresJson: JSON.stringify(details?.genres || ["PC Game"]),
      releaseYear: details?.releaseYear,
      developer: details?.developer || "PC Studio",
      description:
        details?.description ||
        `Kho mod cộng đồng 100% miễn phí cho ${name} trên Vinio Technology.`,
      coverUrl:
        details?.coverUrl ||
        `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${steamAppId}/header.jpg`,
      heroBgUrl:
        details?.heroBgUrl ||
        `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${steamAppId}/library_hero.jpg`,
      accentHex: pickAccentForSeed(name),
      activeModCount: 0,
      totalDownloads: 0,
    },
  });
}
