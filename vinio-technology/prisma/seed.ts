import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import JSZip from "jszip";

const prisma = new PrismaClient();

function removeVietnameseTones(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

async function createSampleZip(fileKey: string, files: Record<string, string>) {
  const zip = new JSZip();
  for (const [entryPath, content] of Object.entries(files)) {
    zip.file(entryPath, content);
  }
  const buffer = await zip.generateAsync({ type: "nodebuffer" });
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const fullPath = path.join(process.cwd(), "uploads", fileKey);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);
  return {
    sha256,
    sizeBytes: buffer.byteLength,
    archiveTree: Object.keys(files),
  };
}

async function main() {
  console.log("🚀 Đang khởi tạo dữ liệu mẫu cho Vinio Technology...");

  const passHash = await bcrypt.hash("vinio123", 10);

  // 1. Users
  const admin = await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      displayName: "Admin Vinio",
      email: "admin@vinio.vn",
      passwordHash: passHash,
      role: "ADMIN",
      bio: "Đội ngũ phát triển nền tảng chia sẻ mod game PC 100% miễn phí Vinio Technology.",
      badgesJson: JSON.stringify(["Sáng lập Vinio", "Kiểm duyệt viên", "Trusted Uploader"]),
      reputationPoints: 18500,
    },
  });

  const kuro = await prisma.user.upsert({
    where: { username: "kuro_modder" },
    update: {},
    create: {
      username: "kuro_modder",
      displayName: "KuroModVN",
      email: "kuro@vinio.vn",
      passwordHash: passHash,
      role: "CREATOR",
      bio: "Chuyên mod đồ họa Path Tracing, ReShade, tối ưu hiệu năng cho Cyberpunk 2077, GTA V và Wukong.",
      badgesJson: JSON.stringify(["Modder Xác Thực", "Bậc Thầy Đồ Họa", "Trusted Uploader"]),
      reputationPoints: 14820,
    },
  });

  const viethoa = await prisma.user.upsert({
    where: { username: "viethoa_team" },
    update: {},
    create: {
      username: "viethoa_team",
      displayName: "Biệt Đội Việt Hóa",
      email: "viethoa@vinio.vn",
      passwordHash: passHash,
      role: "CREATOR",
      bio: "Cộng đồng dịch thuật & Việt hóa phi lợi nhuận dành cho game thủ PC Việt Nam.",
      badgesJson: JSON.stringify(["Dịch Giả Việt Hóa", "Top Đóng Góp", "Trusted Uploader"]),
      reputationPoints: 12940,
    },
  });

  const gamer = await prisma.user.upsert({
    where: { username: "gamer_hanoi" },
    update: {},
    create: {
      username: "gamer_hanoi",
      displayName: "Minh Tuấn PC",
      email: "tuan@vinio.vn",
      passwordHash: passHash,
      role: "USER",
      bio: "Đam mê mod game thế giới mở và sưu tầm modpack sạch không lỗi.",
      badgesJson: JSON.stringify(["Thành viên tiên phong"]),
      reputationPoints: 1240,
    },
  });

  // 2. Universal Categories (gameId = null -> applies to ALL PC games worldwide)
  const universalCategories = [
    { slug: "do-hoa-reshade", name: "Đồ họa & ReShade", icon: "Sparkles", sortOrder: 1 },
    { slug: "viet-hoa", name: "Việt hóa & Ngôn ngữ", icon: "Languages", sortOrder: 2 },
    { slug: "gameplay", name: "Gameplay & Cân bằng", icon: "Gamepad2", sortOrder: 3 },
    { slug: "giao-dien-ui", name: "Giao diện (UI/HUD)", icon: "Layout", sortOrder: 4 },
    { slug: "nhan-vat-trang-phuc", name: "Nhân vật & Trang phục", icon: "User", sortOrder: 5 },
    { slug: "vu-khi-phuong-tien", name: "Vũ khí & Phương tiện", icon: "Car", sortOrder: 6 },
    { slug: "ban-do-nhiem-vu", name: "Bản đồ & Nhiệm vụ", icon: "Map", sortOrder: 7 },
    { slug: "toi-uu-fps", name: "Tối ưu FPS & Sửa lỗi", icon: "Zap", sortOrder: 8 },
    { slug: "am-thanh", name: "Âm thanh & Nhạc", icon: "Volume2", sortOrder: 9 },
    { slug: "save-game", name: "Save Game", icon: "Save", sortOrder: 10 },
    { slug: "cong-cu-framework", name: "Công cụ & Framework", icon: "Wrench", sortOrder: 11 },
  ];

  const catMap: Record<string, string> = {};
  for (const cat of universalCategories) {
    const existing = await prisma.category.findFirst({
      where: { gameId: null, slug: cat.slug },
    });
    const record =
      existing ||
      (await prisma.category.create({
        data: { ...cat, gameId: null },
      }));
    catMap[cat.slug] = record.id;
  }

  // 3. Seed Major PC Games (with real Steam CDN artwork + unique accentHex for Dynamic Ambient Theming)
  const gamesData = [
    {
      slug: "cyberpunk-2077",
      name: "Cyberpunk 2077",
      steamAppId: 1091500,
      developer: "CD PROJEKT RED",
      releaseYear: 2020,
      genres: ["RPG", "Thế giới mở", "Sci-Fi"],
      accentHex: "#F5D018",
      description:
        "Thế giới Night City tương lai với kho mod đồ họa Path Tracing, xe cộ, gameplay và Việt hóa cực kỳ phong phú.",
    },
    {
      slug: "grand-theft-auto-v",
      name: "Grand Theft Auto V",
      steamAppId: 271590,
      developer: "Rockstar North",
      releaseYear: 2015,
      genres: ["Hành động", "Thế giới mở"],
      accentHex: "#10F5A0",
      description:
        "Tựa game mod sôi động bậc nhất Việt Nam: mod đồ họa chân thực, xe Việt Nam, cảnh sát LSPDFR và menu script.",
    },
    {
      slug: "black-myth-wukong",
      name: "Black Myth: Wukong",
      steamAppId: 2358720,
      developer: "Game Science",
      releaseYear: 2024,
      genres: ["Hành động RPG", "Thần thoại"],
      accentHex: "#F59E0B",
      description:
        "Hành trình Thiên Mệnh Nhân với bản đồ mini-map, tối ưu Unreal Engine 5 FPS, trang phục và Việt hóa chuẩn cốt truyện.",
    },
    {
      slug: "elden-ring",
      name: "Elden Ring",
      steamAppId: 1245620,
      developer: "FromSoftware",
      releaseYear: 2022,
      genres: ["Soulslike", "RPG", "Thế giới mở"],
      accentHex: "#EAB308",
      description:
        "Kho mod Seamless Co-op, mở khóa 60+ FPS, Việt hóa đầy đủ Shadow of the Erdtree và overhaul vũ khí.",
    },
    {
      slug: "euro-truck-simulator-2",
      name: "Euro Truck Simulator 2",
      steamAppId: 227300,
      developer: "SCS Software",
      releaseYear: 2012,
      genres: ["Mô phỏng", "Lái xe"],
      accentHex: "#22D3EE",
      description:
        "Cộng đồng lái xe đường dài lớn nhất VN: mod xe khách giường nằm Thaco, map Việt Nam đèo dốc và thời tiết thực.",
    },
    {
      slug: "skyrim-special-edition",
      name: "The Elder Scrolls V: Skyrim SE",
      steamAppId: 489830,
      developer: "Bethesda Game Studios",
      releaseYear: 2016,
      genres: ["RPG", "Fantasy", "Thế giới mở"],
      accentHex: "#38BDF8",
      description:
        "Huyền thoại modding PC mọi thời đại với hàng chục nghìn mod combat hiện đại, đồ họa next-gen và nhiệm vụ mới.",
    },
    {
      slug: "stardew-valley",
      name: "Stardew Valley",
      steamAppId: 413150,
      developer: "ConcernedApe",
      releaseYear: 2016,
      genres: ["Mô phỏng", "Indie", "Nông trại"],
      accentHex: "#34D399",
      description:
        "Thị trấn Pelican mở rộng vô tận với SMAPI, Stardew Valley Expanded, Việt hóa chuẩn và gói giao diện pastel.",
    },
    {
      slug: "the-witcher-3",
      name: "The Witcher 3: Wild Hunt",
      steamAppId: 292030,
      developer: "CD PROJEKT RED",
      releaseYear: 2015,
      genres: ["RPG", "Fantasy"],
      accentHex: "#F43F5E",
      description:
        "Hành trình Geralt với HD Reworked, Next-Gen lighting, Việt hóa bản Complete Edition và tối ưu giao diện.",
    },
    {
      slug: "baldurs-gate-3",
      name: "Baldur's Gate 3",
      steamAppId: 1086940,
      developer: "Larian Studios",
      releaseYear: 2023,
      genres: ["CRPG", "Chiến thuật"],
      accentHex: "#A855F7",
      description:
        "Mở rộng giới hạn tổ đội, Việt hóa hàng triệu từ hội thoại, thêm class/tộc mới và tùy biến nhân vật.",
    },
    {
      slug: "red-dead-redemption-2",
      name: "Red Dead Redemption 2",
      steamAppId: 1174180,
      developer: "Rockstar Games",
      releaseYear: 2019,
      genres: ["Hành động", "Thế giới mở", "Viễn Tây"],
      accentHex: "#EF4444",
      description:
        "Thế giới miền Tây hoang dã với bản Việt hóa trau chuốt, Rampage Trainer, cải thiện vật lý và đồ họa 4K.",
    },
    {
      slug: "monster-hunter-world",
      name: "Monster Hunter: World",
      steamAppId: 582010,
      developer: "CAPCOM",
      releaseYear: 2018,
      genres: ["Hành động", "Co-op"],
      accentHex: "#14B8A6",
      description:
        "Kho mod giao diện săn quái, hiển thị sát thương thông minh, trang phục Layered Armor và tối ưu hiệu năng.",
    },
    {
      slug: "resident-evil-4",
      name: "Resident Evil 4",
      steamAppId: 2050650,
      developer: "CAPCOM",
      releaseYear: 2023,
      genres: ["Kinh dị sinh tồn", "Hành động"],
      accentHex: "#EC4899",
      description:
        "REFramework, mod trang phục Leon/Ashley, tối ưu VRAM và Việt hóa hoàn chỉnh Separate Ways.",
    },
  ];

  const gameMap: Record<string, string> = {};
  for (const g of gamesData) {
    const record = await prisma.game.upsert({
      where: { slug: g.slug },
      update: {},
      create: {
        slug: g.slug,
        name: g.name,
        normalizedName: removeVietnameseTones(g.name),
        steamAppId: g.steamAppId,
        storeUrl: `https://store.steampowered.com/app/${g.steamAppId}/`,
        catalogStatus: "ACTIVE_HUB",
        isCustomGame: false,
        genresJson: JSON.stringify(g.genres),
        releaseYear: g.releaseYear,
        developer: g.developer,
        description: g.description,
        coverUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.steamAppId}/header.jpg`,
        heroBgUrl: `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${g.steamAppId}/library_hero.jpg`,
        accentHex: g.accentHex,
      },
    });
    gameMap[g.slug] = record.id;
  }

  // Only seed mods if DB has 0 mods yet (idempotent)
  const existingModCount = await prisma.mod.count();
  if (existingModCount === 0) {
    // Helper to create real downloadable zip files for demo!
    const cetZip = await createSampleZip("mods/cyber-engine-tweaks-vn/cet-1.34.1.zip", {
      "bin/x64/version.dll": "VINIO_DEMO_BINARY_STUB",
      "bin/x64/plugins/cyber_engine_tweaks.asi": "VINIO_DEMO_ASI_STUB",
      "bin/x64/plugins/cyber_engine_tweaks/config.json": JSON.stringify({ font: "BeVietnamPro", overlayKey: "F1" }, null, 2),
      "HUONG_DAN_CAI_DAT.txt": "Giải nén toàn bộ thư mục bin vào thư mục gốc chứa game Cyberpunk 2077.\nNhấn phím ~ hoặc F1 trong game để mở bảng điều khiển.",
    });

    const cpGraphicsZip = await createSampleZip("mods/night-city-photoreal-lut/photoreal-lut-2.4.zip", {
      "archive/pc/mod/Vinio_Photoreal_LUT_v2.4.archive": "VINIO_DEMO_LUT_ARCHIVE",
      "bin/x64/reshade-shaders/Shaders/VinioAtmosColor.fx": "// Obsidian Atmos LUT shader",
      "bin/x64/Vinio_Photoreal_Preset.ini": "[General]\nExposure=1.04\nContrast=1.08\nBloom=0.22",
      "README_VI.txt": "Chép thư mục archive và bin vào thư mục gốc Cyberpunk 2077. Tương thích Patch 2.21 & Path Tracing.",
    });

    const cpVietHoaZip = await createSampleZip("mods/cyberpunk-2077-viet-hoa/cp2077-vh-phantom-liberty.zip", {
      "archive/pc/mod/basegame_VietHoa_Full_2.21.archive": "VINIO_DEMO_VIETHOA_ARCHIVE",
      "archive/pc/mod/ep1_PhantomLiberty_VietHoa.archive": "VINIO_DEMO_DLC_ARCHIVE",
      "r6/config/vietnamese_font_fix.ini": "[Fonts]\nEnableUTF8=true",
      "HUONG_DAN_VIET_HOA.txt": "1. Giải nén vào thư mục gốc game.\n2. Mở game -> Settings -> Language -> Subtitle: English (đã được chuyển sang Tiếng Việt chuẩn dấu).",
    });

    const gtaScriptHookZip = await createSampleZip("mods/script-hook-v-enhanced/scripthookv-vn.zip", {
      "ScriptHookV.dll": "VINIO_DEMO_DLL",
      "dinput8.dll": "VINIO_DEMO_DINPUT8",
      "NativeTrainer.asi": "VINIO_DEMO_TRAINER",
      "README_VI.txt": "Chép 3 file vào thư mục gốc GTA V (cùng chỗ với GTA5.exe).",
    });

    const gtaVietnamZip = await createSampleZip("mods/gta-v-natural-vietnam-reshade/gta5-vn-pack-3.1.zip", {
      "mods/update/x64/dlcpacks/vn_vehicles/dlc.rpf": "VINIO_DEMO_RPF",
      "scripts/VN_Traffic_Spawner.dll": "VINIO_DEMO_SCRIPT",
      "reshade-presets/Vinio_Saigon_Sunset.ini": "[Preset]\nWarmth=1.12",
      "HUONG_DAN_CAI.txt": "Yêu cầu cài Script Hook V & OpenIV trước. Thêm dòng dlcpacks:/vn_vehicles/ vào dlclist.xml.",
    });

    const wukongMapZip = await createSampleZip("mods/wukong-minimap-fps-boost/wukong-minimap-v1.8.zip", {
      "b1/Content/Paks/~mods/Vinio_Wukong_MiniMap_P.pak": "VINIO_DEMO_PAK",
      "b1/Binaries/Win64/ue4ss/Mods/MiniMap/Scripts/main.lua": "-- Wukong MiniMap & Stutter Fix",
      "HUONG_DAN.txt": "Giải nén vào thư mục b1. Nhấn phím M để bật/tắt bản đồ thu nhỏ và phím F6 bật tối ưu shader.",
    });

    const eldenCoopZip = await createSampleZip("mods/elden-ring-seamless-coop-vn/seamless-coop-1.8.9.zip", {
      "SeamlessCoop/ersc_settings.ini": "[GAMEPLAY]\nallow_invaders=0\npassword=viniovn",
      "SeamlessCoop/ersc.dll": "VINIO_DEMO_ERSC",
      "HUONG_DAN_COOP.txt": "Chạy game bằng launcher SeamlessCoop. Lưu save riêng .co2 không ảnh hưởng tài khoản online gốc.",
    });

    const ets2ThacoZip = await createSampleZip("mods/ets2-thaco-mobihome-2025/thaco-mobihome-1.53.zip", {
      "Thaco_Mobihome_2025_Vinio.scs": "VINIO_DEMO_SCS",
      "Skin_PhuongTrang_ThanhBuoi_4K.scs": "VINIO_DEMO_SKIN",
      "Interior_Cabin_Vietnam_LED.scs": "VINIO_DEMO_CABIN",
      "HUONG_DAN_MOD_MANAGER.txt": "Chép các file .scs vào Documents/Euro Truck Simulator 2/mod rồi kích hoạt trong Mod Manager.",
    });

    const stardewVhZip = await createSampleZip("mods/stardew-valley-1.6-viet-hoa/sdv-1.6-viethoa-full.zip", {
      "[CP] StardewValley_VietHoa_1.6/manifest.json": JSON.stringify({ Name: "Stardew Valley Viet Hoa 1.6", Version: "1.6.15" }, null, 2),
      "[CP] StardewValley_VietHoa_1.6/content.json": JSON.stringify({ Format: "2.0.0", Changes: [] }, null, 2),
      "HUONG_DAN.txt": "Cài SMAPI & Content Patcher trước, sau đó chép thư mục vào Stardew Valley/Mods.",
    });

    const skyrimCombatZip = await createSampleZip("mods/skyrim-modern-combat-overhaul/skyrim-mco-vn.zip", {
      "Data/SKSE/Plugins/MCO_Vinio.dll": "VINIO_DEMO_SKSE",
      "Data/meshes/actors/character/animations/MCO/attack1.hkx": "VINIO_DEMO_ANIM",
      "Data/VinioModernCombat.esp": "VINIO_DEMO_ESP",
    });

    // Mod 1 (Foundation): Cyber Engine Tweaks
    const cetMod = await prisma.mod.create({
      data: {
        gameId: gameMap["cyberpunk-2077"],
        authorId: kuro.id,
        categoryId: catMap["cong-cu-framework"],
        slug: "cyber-engine-tweaks-vn-guide",
        title: "Cyber Engine Tweaks (Bản Chuẩn + HD Tiếng Việt)",
        normalizedTitle: removeVietnameseTones("Cyber Engine Tweaks (Ban Chuan + HD Tieng Viet)"),
        summary: "Nền tảng scripting bắt buộc cho hơn 80% mod Cyberpunk 2077, mở khóa Console, fix hiệu năng CPU AMD/Intel.",
        descriptionMd: `**Cyber Engine Tweaks (CET)** là framework cốt lõi mà gần như mọi mod gameplay, đồ họa và tối ưu của Cyberpunk 2077 đều cần.\n\n### Tính năng nổi bật\n- Bật bảng điều khiển Lua Console trực tiếp trong game để chạy script mod.\n- Tích hợp sẵn bản vá giảm giật khung hình trên CPU đa nhân.\n- Giao diện overlay hỗ trợ font Unicode tiếng Việt rõ nét.\n- Tự động phát hiện phiên bản game 2.21+ và cảnh báo xung đột mod.`,
        installGuideMd: `### Các bước cài đặt chuẩn (2 phút)\n1. Tải **Tệp chính (Main File)** bên tab Tệp tải về.\n2. Giải nén thư mục \`bin\` trực tiếp vào thư mục cài đặt gốc của **Cyberpunk 2077** (ví dụ: \`C:\\Program Files (x86)\\Steam\\steamapps\\common\\Cyberpunk 2077\\\`).\n3. Khởi động game, ở lần mở đầu tiên cửa sổ chọn phím tắt Overlay sẽ hiện ra (khuyên dùng phím \`~\` hoặc \`F1\`).\n4. Hoàn tất! Các mod yêu cầu CET giờ sẽ tự hoạt động.`,
        modOrigin: "CURATED",
        originalAuthorName: "yamashi & CET Team",
        originalSourceUrl: "https://github.com/maximegmd/CyberEngineTweaks",
        permissionsJson: JSON.stringify({
          reupload: "Cho phép (MIT License)",
          assetUse: "Mã nguồn mở MIT",
          creditsRequired: true,
        }),
        compatibilityJson: JSON.stringify({
          gameVersion: "Patch 2.21+",
          platforms: ["Steam", "GOG", "Epic"],
          dlcRequired: "Tương thích cả Base & Phantom Liberty",
        }),
        tagsJson: JSON.stringify(["Framework", "Bắt buộc", "Lua", "Tối ưu CPU"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/ss_b529b0abc43f55fc23fe8058eddb6e37c9289a1a.1920x1080.jpg",
        status: "PUBLISHED",
        latestVersion: "1.34.1",
        totalDownloads: 48290,
        uniqueDownloads: 34120,
        endorsementCount: 3890,
        viewCount: 92400,
        files: {
          create: [
            {
              name: "Cyber Engine Tweaks v1.34.1 (Patch 2.21)",
              version: "1.34.1",
              fileCategory: "MAIN",
              description: "Bản đầy đủ tương thích Cyberpunk 2077 Patch 2.21 và Phantom Liberty.",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/cyber-engine-tweaks-vn/cet-1.34.1.zip",
              originalFileName: "cet-1.34.1.zip",
              archiveTreeJson: JSON.stringify(cetZip.archiveTree),
              sizeBytes: 18450200,
              sha256: cetZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện • Đã xác thực SHA-256.",
              downloadCount: 41200,
            },
            {
              name: "Cyber Engine Tweaks v1.32.3 (Cho bản cũ 2.13)",
              version: "1.32.3",
              fileCategory: "OLD",
              description: "Phiên bản lưu trữ cho người chơi chưa cập nhật lên Patch 2.2+.",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/cyber-engine-tweaks-vn/cet-1.34.1.zip",
              originalFileName: "cet-1.32.3-old.zip",
              archiveTreeJson: JSON.stringify(cetZip.archiveTree),
              sizeBytes: 17910000,
              sha256: cetZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện.",
              downloadCount: 7090,
            },
          ],
        },
        changelogs: {
          create: [
            { version: "1.34.1", changesMd: "- Cập nhật tương thích hoàn toàn Patch 2.21\n- Sửa lỗi văng game khi bật Frame Generation\n- Bổ sung hướng dẫn tiếng Việt trong gói tải" },
            { version: "1.32.3", changesMd: "- Hỗ trợ Patch 2.13 và cải thiện tốc độ nạp Lua script" },
          ],
        },
      },
    });

    // Mod 2: Cyberpunk Photoreal LUT (with Before/After Slider + Dependencies + Hybrid Mirror!)
    const cpGraphicsMod = await prisma.mod.create({
      data: {
        gameId: gameMap["cyberpunk-2077"],
        authorId: kuro.id,
        categoryId: catMap["do-hoa-reshade"],
        slug: "night-city-photoreal-lut-4k",
        title: "Night City Photoreal Atmos LUT & Path Tracing 4K",
        normalizedTitle: removeVietnameseTones("Night City Photoreal Atmos LUT & Path Tracing 4K"),
        summary: "Loại bỏ lớp ám xanh mờ gốc, cân bằng ánh sáng điện ảnh chân thực như đời thật mà gần như không giảm FPS.",
        descriptionMd: `**Night City Photoreal Atmos** tái thiết kế toàn bộ bảng màu (LUT) và phản xạ ánh sáng ban đêm của Cyberpunk 2077 theo tông điện ảnh chân thực.\n\n### Điểm khác biệt so với các bản LUT khác\n- **Không cháy sáng ban ngày** và **không tối đen bệt màu trong hầm/hẻm**.\n- Tối ưu riêng cho cả màn hình SDR lẫn HDR OLED.\n- Hiệu năng cực nhẹ: chỉ mất **0–2 FPS** với bản LUT chính, đi kèm gói Texture 4K tùy chọn qua Mirror tốc độ cao.`,
        installGuideMd: `### Hướng dẫn cài đặt chi tiết\n1. Đảm bảo đã cài trước **Cyber Engine Tweaks** (xem mục Yêu cầu bên phải).\n2. Tải gói **Main File (Photoreal LUT v2.4)** và giải nén vào thư mục gốc Cyberpunk 2077.\n3. (Tùy chọn) Nếu dùng màn hình 2K/4K và card từ RTX 3070 trở lên, tải thêm gói **Optional 4K Road & Neon Texture Pack**.\n4. Vào game → Tắt *Film Grain* và *Chromatic Aberration* để đạt độ sắc nét cao nhất.`,
        modOrigin: "ORIGINAL",
        permissionsJson: JSON.stringify({
          reupload: "Không cho phép re-upload khi chưa xin phép",
          assetUse: "Cho phép dùng trong Collections có ghi tên tác giả",
          creditsRequired: true,
        }),
        compatibilityJson: JSON.stringify({
          gameVersion: "Patch 2.21",
          platforms: ["Steam", "GOG", "Epic"],
          gpuNote: "Tốt nhất trên RTX 3060 / RX 6700 XT trở lên",
        }),
        tagsJson: JSON.stringify(["Đồ họa", "Path Tracing", "LUT", "4K", "Không tụt FPS"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/ss_4eb068b1cf52c91b57157b84bed18a186ed7714b.1920x1080.jpg",
        beforeImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/ss_d9596d4912925884a70815235455825040f40f91.1920x1080.jpg",
        afterImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/ss_4eb068b1cf52c91b57157b84bed18a186ed7714b.1920x1080.jpg",
        videoUrl: "https://www.youtube.com/watch?v=8X2kIfS6fb8",
        status: "PUBLISHED",
        latestVersion: "2.4.0",
        totalDownloads: 36410,
        uniqueDownloads: 28950,
        endorsementCount: 4120,
        viewCount: 84200,
        images: {
          create: [
            { url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/ss_4eb068b1cf52c91b57157b84bed18a186ed7714b.1920x1080.jpg", caption: "Night City sau cơn mưa với Photoreal Atmos LUT v2.4", sortOrder: 1 },
            { url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/ss_b529b0abc43f55fc23fe8058eddb6e37c9289a1a.1920x1080.jpg", caption: "Ánh sáng đèn Neon phản chiếu chân thực trên mặt đường ướt", sortOrder: 2 },
            { url: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/ss_d9596d4912925884a70815235455825040f40f91.1920x1080.jpg", caption: "Cân bằng sáng ban ngày trong khu trung tâm", sortOrder: 3 },
          ],
        },
        dependencies: {
          create: [
            {
              requiredModId: cetMod.id,
              isRequired: true,
              notes: "Bắt buộc để nạp menu tinh chỉnh độ sáng LUT trực tiếp trong game.",
            },
            {
              externalName: "ReShade 6.3+ (Add-on Support)",
              externalUrl: "https://reshade.me/",
              isRequired: false,
              notes: "Chỉ cần nếu bạn muốn bật thêm preset hậu kỳ Vinio_Photoreal_Preset.ini.",
            },
          ],
        },
        files: {
          create: [
            {
              name: "Night City Photoreal Atmos LUT v2.4 (Core)",
              version: "2.4.0",
              fileCategory: "MAIN",
              description: "Gói LUT cốt lõi siêu nhẹ, tối ưu ánh sáng cả SDR và HDR.",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/night-city-photoreal-lut/photoreal-lut-2.4.zip",
              originalFileName: "photoreal-lut-2.4.zip",
              archiveTreeJson: JSON.stringify(cpGraphicsZip.archiveTree),
              sizeBytes: 42850000,
              sha256: cpGraphicsZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện • Hosting tốc độ cao trực tiếp.",
              downloadCount: 29100,
            },
            {
              name: "4K Wet Roads & Neon Reflections Texture Pack (2.4 GB)",
              version: "2.4.0",
              fileCategory: "OPTIONAL",
              description: "Gói texture đường nhựa ướt & biển hiệu 4K dung lượng lớn (> 500MB, phân phối qua Đa Mirror miễn phí).",
              storageType: "EXTERNAL_MIRROR",
              originalFileName: "NightCity_4K_Textures_v2.4.7z",
              mirrorLinksJson: JSON.stringify([
                { provider: "Gofile", label: "Gofile (Tốc độ cao VN)", url: "https://gofile.io/", alive: true },
                { provider: "Google Drive", label: "Google Drive Mirror #1", url: "https://drive.google.com/", alive: true },
                { provider: "Pixeldrain", label: "Pixeldrain Dự phòng", url: "https://pixeldrain.com/", alive: true },
              ]),
              archiveTreeJson: JSON.stringify([
                "archive/pc/mod/Vinio_4K_Roads_Part1.archive",
                "archive/pc/mod/Vinio_4K_Roads_Part2.archive",
                "archive/pc/mod/Vinio_4K_NeonSigns.archive",
              ]),
              sizeBytes: 2576980377,
              sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
              scanStatus: "CLEAN",
              scanDetail: "Đã kiểm tra link Mirror hoạt động 100% • Hash đã xác thực.",
              downloadCount: 7310,
            },
          ],
        },
        changelogs: {
          create: [
            { version: "2.4.0", changesMd: "- Tinh chỉnh lại độ phơi sáng khi lái xe góc nhìn thứ nhất (không còn chói kính lái)\n- Bổ sung preset riêng cho bản mở rộng Dogtown\n- Giảm mức ăn VRAM của gói texture tùy chọn thêm 18%" },
            { version: "2.1.0", changesMd: "- Hỗ trợ Path Tracing Ray Reconstruction 3.5\n- Sửa lỗi bầu trời hơi tím lúc 6 giờ sáng" },
          ],
        },
        bugs: {
          create: [
            {
              reporterId: gamer.id,
              title: "Ánh sáng hơi tối khi đi vào đường hầm Dogtown lúc tắt HDR",
              description: "Mình dùng màn IPS SDR, khi chạy xe vào hầm ở Dogtown thấy bóng tối hơi sâu hơn bản gốc.",
              gameVersion: "2.21 (Steam)",
              status: "FIXED",
              priority: "MEDIUM",
              authorReply: "Đã nâng mức Shadow Lift lên +0.06 ở bản v2.4.0! Bạn tải bản mới nhất là sáng rõ ngay nhé.",
            },
            {
              reporterId: viethoa.id,
              title: "Xung đột nhẹ với mod thời tiết Nova LUT cũ",
              description: "Nếu cài chung 2 file .archive LUT thì màu bị gắt.",
              gameVersion: "2.21",
              status: "NOT_A_BUG",
              priority: "LOW",
              authorReply: "Chỉ nên cài 1 mod LUT duy nhất tại một thời điểm để tránh đè bảng màu nha bạn.",
            },
          ],
        },
        posts: {
          create: [
            {
              authorId: kuro.id,
              content: "Chào anh em! Mọi người cài xong nhớ tắt Film Grain trong phần Graphics để thấy độ trong trẻo đúng chuẩn của LUT 2.4 nhé. Ai cần chỉnh preset cho màn OLED cứ bình luận bên dưới!",
              isPinned: true,
            },
            {
              authorId: gamer.id,
              content: "Quá đỉnh luôn bác ơi, nhìn Night City ban đêm khác bọt hoàn toàn mà RTX 3060 của mình vẫn giữ nguyên 75 FPS!",
            },
          ],
        },
      },
    });

    // Mod 3: Cyberpunk 2077 Việt Hóa Full
    const cpVhMod = await prisma.mod.create({
      data: {
        gameId: gameMap["cyberpunk-2077"],
        authorId: viethoa.id,
        categoryId: catMap["viet-hoa"],
        slug: "cyberpunk-2077-viet-hoa-full-phantom-liberty",
        title: "Cyberpunk 2077 + Phantom Liberty — Việt Hóa Full 100%",
        normalizedTitle: removeVietnameseTones("Cyberpunk 2077 + Phantom Liberty — Viet Hoa Full 100%"),
        summary: "Dịch trọn bộ cốt truyện chính, DLC Phantom Liberty, toàn bộ tin nhắn, shard và giao diện bằng văn phong đời thường sắc sảo.",
        descriptionMd: `Dự án **Việt hóa cộng đồng miễn phí 100%** cho Cyberpunk 2077 và bản mở rộng Phantom Liberty.\n\n### Nội dung đã dịch\n- 100% nhiệm vụ chính, nhiệm vụ phụ, hợp đồng (Gigs) và DLC Dogtown.\n- Toàn bộ cây kỹ năng, mô tả Cyberware, vũ khí và menu cài đặt.\n- Font chữ tùy biến sắc nét không lỗi dấu ở độ phân giải 1080p, 2K và 4K.`,
        installGuideMd: `### Cài đặt trong 30 giây\n1. Tải **Tệp chính** (chỉ ~125MB, tải thẳng tốc độ tối đa).\n2. Giải nén vào thư mục gốc của game Cyberpunk 2077.\n3. Mở game → giữ nguyên ngôn ngữ **English** (bản dịch tự thay thế mượt mà, không ảnh hưởng file save).`,
        modOrigin: "TRANSLATION",
        permissionsJson: JSON.stringify({
          reupload: "Chia sẻ tự do phi thương mại, ghi nguồn Biệt Đội Việt Hóa",
          assetUse: "Không bán lại dưới mọi hình thức",
          creditsRequired: true,
        }),
        compatibilityJson: JSON.stringify({
          gameVersion: "Patch 2.21",
          platforms: ["Steam", "GOG", "Epic"],
        }),
        tagsJson: JSON.stringify(["Việt hóa", "Phantom Liberty", "Font đẹp", "Miễn phí"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/ss_d9596d4912925884a70815235455825040f40f91.1920x1080.jpg",
        status: "PUBLISHED",
        latestVersion: "3.2.0",
        totalDownloads: 64120,
        uniqueDownloads: 51300,
        endorsementCount: 6240,
        viewCount: 141200,
        files: {
          create: [
            {
              name: "Cyberpunk 2077 + DLC Việt Hóa Full v3.2",
              version: "3.2.0",
              fileCategory: "MAIN",
              description: "Tương thích Patch 2.21, bao gồm font Việt hóa sắc nét.",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/cyberpunk-2077-viet-hoa/cp2077-vh-phantom-liberty.zip",
              originalFileName: "cp2077-vh-phantom-liberty.zip",
              archiveTreeJson: JSON.stringify(cpVietHoaZip.archiveTree),
              sizeBytes: 128450000,
              sha256: cpVietHoaZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện.",
              downloadCount: 64120,
            },
          ],
        },
        changelogs: {
          create: [
            { version: "3.2.0", changesMd: "- Biên tập lại hơn 1.200 câu thoại của Johnny Silverhand cho tự nhiên hơn\n- Sửa lỗi tràn chữ ở bảng chỉ số Cyberware" },
          ],
        },
      },
    });

    // Mod 4: GTA V Script Hook V
    const gtaShvMod = await prisma.mod.create({
      data: {
        gameId: gameMap["grand-theft-auto-v"],
        authorId: admin.id,
        categoryId: catMap["cong-cu-framework"],
        slug: "script-hook-v-ban-moi-nhat",
        title: "Script Hook V + Native Trainer (Hỗ Trợ GTA V Mới Nhất)",
        normalizedTitle: removeVietnameseTones("Script Hook V + Native Trainer (Ho Tro GTA V Moi Nhat)"),
        summary: "Thư viện nền tảng bắt buộc cho hầu hết các mod GTA V (xe độ, menu, siêu anh hùng, đồ họa) kèm hướng dẫn tiếng Việt.",
        descriptionMd: `**Script Hook V** cho phép nạp các tệp script \`.asi\` tùy chỉnh trong chế độ chơi đơn (Story Mode) của GTA V.`,
        installGuideMd: `1. Giải nén file tải về.\n2. Chép \`ScriptHookV.dll\`, \`dinput8.dll\` và \`NativeTrainer.asi\` vào thư mục gốc chứa \`GTA5.exe\`.\n3. Nhấn \`F4\` trong game để mở Native Trainer.\n*Lưu ý: Gỡ file mod ra trước khi vào GTA Online.*`,
        modOrigin: "CURATED",
        originalAuthorName: "Alexander Blade",
        originalSourceUrl: "http://www.dev-c.com/gtav/scripthookv/",
        permissionsJson: JSON.stringify({ reupload: "Theo điều khoản tác giả", creditsRequired: true }),
        compatibilityJson: JSON.stringify({ gameVersion: "v1.0.3411+", platforms: ["Steam", "Epic", "Rockstar"] }),
        tagsJson: JSON.stringify(["Framework", "Bắt buộc", "Trainer"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/271590/ss_bab596ea9a6924055cd8c097996420416640262a.1920x1080.jpg",
        status: "PUBLISHED",
        latestVersion: "1.0.3411",
        totalDownloads: 82400,
        uniqueDownloads: 61800,
        endorsementCount: 5420,
        viewCount: 162000,
        files: {
          create: [
            {
              name: "Script Hook V v1.0.3411",
              version: "1.0.3411",
              fileCategory: "MAIN",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/script-hook-v-enhanced/scripthookv-vn.zip",
              originalFileName: "scripthookv-vn.zip",
              archiveTreeJson: JSON.stringify(gtaScriptHookZip.archiveTree),
              sizeBytes: 3450000,
              sha256: gtaScriptHookZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện.",
              downloadCount: 82400,
            },
          ],
        },
      },
    });

    // Mod 5: GTA V Vietnam Vehicles & Saigon Sunset ReShade
    await prisma.mod.create({
      data: {
        gameId: gameMap["grand-theft-auto-v"],
        authorId: kuro.id,
        categoryId: catMap["vu-khi-phuong-tien"],
        slug: "gta-v-pack-xe-viet-nam-saigon-reshade",
        title: "Pack Xe Đường Phố Việt Nam & Hoàng Hôn Sài Gòn ReShade",
        normalizedTitle: removeVietnameseTones("Pack Xe Duong Pho Viet Nam & Hoang Hon Sai Gon ReShade"),
        summary: "Gói Add-on gồm VinFast VF8/VF9, xe máy Exciter/SH, xe buýt nội đô và bộ lọc màu nắng chiều Sài Gòn siêu mượt.",
        descriptionMd: `Mang hơi thở đường phố Việt Nam vào Los Santos với bộ xe Add-on tối ưu nhẹ mesh (không gây crash game) kết hợp ánh sáng hoàng hôn ấm áp.`,
        installGuideMd: `1. Cài trước **Script Hook V** và **OpenIV**.\n2. Chép thư mục \`vn_vehicles\` vào \`mods/update/x64/dlcpacks/\`.\n3. Thêm \`<Item>dlcpacks:/vn_vehicles/</Item>\` vào file \`dlclist.xml\`.\n4. Vào game gọi xe bằng Trainer với mã \`vf9\`, \`sh150\`, \`vn_bus\`.`,
        modOrigin: "ORIGINAL",
        permissionsJson: JSON.stringify({ reupload: "Không re-upload", creditsRequired: true }),
        compatibilityJson: JSON.stringify({ gameVersion: "v1.0.3411", platforms: ["Steam", "Epic", "Rockstar"] }),
        tagsJson: JSON.stringify(["Xe Việt Nam", "Add-on", "ReShade", "GTA V"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/271590/ss_5512255a66d219f27262135a41731694d0590398.1920x1080.jpg",
        beforeImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/271590/ss_bab596ea9a6924055cd8c097996420416640262a.1920x1080.jpg",
        afterImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/271590/ss_5512255a66d219f27262135a41731694d0590398.1920x1080.jpg",
        status: "PUBLISHED",
        latestVersion: "3.1.0",
        totalDownloads: 44800,
        uniqueDownloads: 37200,
        endorsementCount: 3910,
        viewCount: 95100,
        dependencies: {
          create: [
            { requiredModId: gtaShvMod.id, isRequired: true, notes: "Cần Script Hook V để gọi xe Add-on." },
          ],
        },
        files: {
          create: [
            {
              name: "Vietnam Street Vehicles & ReShade Pack v3.1",
              version: "3.1.0",
              fileCategory: "MAIN",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/gta-v-natural-vietnam-reshade/gta5-vn-pack-3.1.zip",
              originalFileName: "gta5-vn-pack-3.1.zip",
              archiveTreeJson: JSON.stringify(gtaVietnamZip.archiveTree),
              sizeBytes: 312500000,
              sha256: gtaVietnamZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện.",
              downloadCount: 44800,
            },
          ],
        },
      },
    });

    // Mod 6: Black Myth Wukong MiniMap & UE5 Stutter Fix
    await prisma.mod.create({
      data: {
        gameId: gameMap["black-myth-wukong"],
        authorId: kuro.id,
        categoryId: catMap["giao-dien-ui"],
        slug: "wukong-minimap-pro-va-toi-uu-fps",
        title: "Bản Đồ Thu Nhỏ (MiniMap Pro) + Giảm Giật Shader UE5",
        normalizedTitle: removeVietnameseTones("Ban Do Thu Nho (MiniMap Pro) + Giam Giat Shader UE5"),
        summary: "Thêm bản đồ mini đánh dấu đầy đủ Miếu Thổ Địa, Boss ẩn, rương báu và tối ưu khung hình cho máy tầm trung.",
        descriptionMd: `Giải quyết nỗi đau dễ lạc đường trong **Black Myth: Wukong** với MiniMap thiết kế theo phong cách thủy mặc cực kỳ hài hòa với giao diện gốc của game.`,
        installGuideMd: `1. Giải nén trực tiếp vào thư mục gốc Black Myth: Wukong.\n2. Thêm tham số khởi chạy \`-fileopenlog\` trên Steam.\n3. Trong game bấm \`M\` để phóng to bản đồ, bấm \`F6\` để tùy chỉnh hiển thị vị trí Boss ẩn.`,
        modOrigin: "ORIGINAL",
        permissionsJson: JSON.stringify({ reupload: "Cho phép chia sẻ link Vinio", creditsRequired: true }),
        compatibilityJson: JSON.stringify({ gameVersion: "v1.0.14+", platforms: ["Steam", "Epic", "WeGame"] }),
        tagsJson: JSON.stringify(["MiniMap", "Tối ưu FPS", "UE5", "Boss ẩn"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2358720/ss_86c4b7462bba219a0d0b89931a35812b9f188976.1920x1080.jpg",
        status: "PUBLISHED",
        latestVersion: "1.8.2",
        totalDownloads: 53900,
        uniqueDownloads: 42600,
        endorsementCount: 4880,
        viewCount: 118400,
        files: {
          create: [
            {
              name: "Wukong MiniMap Pro + Shader Fix v1.8.2",
              version: "1.8.2",
              fileCategory: "MAIN",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/wukong-minimap-fps-boost/wukong-minimap-v1.8.zip",
              originalFileName: "wukong-minimap-v1.8.zip",
              archiveTreeJson: JSON.stringify(wukongMapZip.archiveTree),
              sizeBytes: 24600000,
              sha256: wukongMapZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện.",
              downloadCount: 53900,
            },
          ],
        },
      },
    });

    // Mod 7: Elden Ring Seamless Co-op
    await prisma.mod.create({
      data: {
        gameId: gameMap["elden-ring"],
        authorId: viethoa.id,
        categoryId: catMap["gameplay"],
        slug: "elden-ring-seamless-coop-huong-dan-vn",
        title: "Elden Ring Seamless Co-op (Chơi Chung Full Map & DLC)",
        normalizedTitle: removeVietnameseTones("Elden Ring Seamless Co-op (Choi Chung Full Map & DLC)"),
        summary: "Chơi cùng bạn bè xuyên suốt toàn bộ Lands Between & Shadow of the Erdtree không bị ngắt kết nối sau khi hạ Boss.",
        descriptionMd: `Mod Co-op hay nhất lịch sử Elden Ring: cưỡi ngựa Torrent cùng nhau, chia sẻ tiến trình nhiệm vụ, không tường sương mù chắn đường, dùng file save riêng cực kỳ an toàn.`,
        installGuideMd: `1. Giải nén vào thư mục \`ELDEN RING/Game/\`.\n2. Mở file \`SeamlessCoop/ersc_settings.ini\` và đặt chung mật khẩu phòng ở dòng \`password=\`.\n3. Chạy game bằng file khởi chạy SeamlessCoop (tự bỏ qua Easy Anti-Cheat, không sợ bị ban tài khoản gốc).`,
        modOrigin: "CURATED",
        originalAuthorName: "LukeYui",
        originalSourceUrl: "https://github.com/LukeYui/EldenRingSeamlessCoopRelease",
        permissionsJson: JSON.stringify({ reupload: "Theo giấy phép tác giả", creditsRequired: true }),
        compatibilityJson: JSON.stringify({ gameVersion: "v1.16 + Shadow of the Erdtree", platforms: ["Steam"] }),
        tagsJson: JSON.stringify(["Co-op", "Multiplayer", "DLC", "An toàn"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1245620/ss_ae44317e3bd07b7690b4d62cc5d0d1df30367a91.1920x1080.jpg",
        status: "PUBLISHED",
        latestVersion: "1.8.9",
        totalDownloads: 39150,
        uniqueDownloads: 31400,
        endorsementCount: 3560,
        viewCount: 79200,
        files: {
          create: [
            {
              name: "Seamless Co-op v1.8.9 (Full DLC)",
              version: "1.8.9",
              fileCategory: "MAIN",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/elden-ring-seamless-coop-vn/seamless-coop-1.8.9.zip",
              originalFileName: "seamless-coop-1.8.9.zip",
              archiveTreeJson: JSON.stringify(eldenCoopZip.archiveTree),
              sizeBytes: 15800000,
              sha256: eldenCoopZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện.",
              downloadCount: 39150,
            },
          ],
        },
      },
    });

    // Mod 8: ETS2 Thaco Mobihome 2025
    await prisma.mod.create({
      data: {
        gameId: gameMap["euro-truck-simulator-2"],
        authorId: kuro.id,
        categoryId: catMap["vu-khi-phuong-tien"],
        slug: "ets2-thaco-mobihome-2025-full-led",
        title: "Xe Khách Giường Nằm Thaco Mobihome 2025 Full LED Cabin",
        normalizedTitle: removeVietnameseTones("Xe Khach Giuong Nam Thaco Mobihome 2025 Full LED Cabin"),
        summary: "Mô hình chuẩn tỉ lệ 1:1 kèm bộ skin nhà xe Phương Trang, Thành Bưởi, Kumho và âm thanh còi ong vàng chân thực.",
        descriptionMd: `Mod xe khách giường nằm chất lượng cao dành riêng cho cộng đồng ETS2 Việt Nam.\n- Hỗ trợ mở cửa hành khách & cốp hành lý bằng phím tắt.\n- Đèn LED nội thất đổi màu, kính chắn gió hiệu ứng gạt mưa chuẩn bản 1.53.`,
        installGuideMd: `1. Tải file về và giải nén ra 3 tệp \`.scs\`.\n2. Chép vào \`Documents\\Euro Truck Simulator 2\\mod\\\`.\n3. Mở game → Mod Manager → Kích hoạt theo thứ tự từ trên xuống: **Skin → Cabin LED → Xe chính**.\n4. Mua xe tại đại lý **Mod Dealer**.`,
        modOrigin: "ORIGINAL",
        permissionsJson: JSON.stringify({ reupload: "Miễn phí 100%, cấm bán lại", creditsRequired: true }),
        compatibilityJson: JSON.stringify({ gameVersion: "ETS2 1.52 - 1.53", platforms: ["Steam"] }),
        tagsJson: JSON.stringify(["Xe khách VN", "Thaco", "ETS2 1.53", "Skin nhà xe"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/227300/ss_5495432c87119b1031b4f8c668d75920238a5763.1920x1080.jpg",
        status: "PUBLISHED",
        latestVersion: "2.5.0",
        totalDownloads: 71300,
        uniqueDownloads: 58900,
        endorsementCount: 6810,
        viewCount: 155000,
        files: {
          create: [
            {
              name: "Thaco Mobihome 2025 + Pack Skin 4K (ETS2 1.53)",
              version: "2.5.0",
              fileCategory: "MAIN",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/ets2-thaco-mobihome-2025/thaco-mobihome-1.53.zip",
              originalFileName: "thaco-mobihome-1.53.zip",
              archiveTreeJson: JSON.stringify(ets2ThacoZip.archiveTree),
              sizeBytes: 248000000,
              sha256: ets2ThacoZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện.",
              downloadCount: 71300,
            },
          ],
        },
      },
    });

    // Mod 9: Stardew Valley 1.6 Việt Hóa
    await prisma.mod.create({
      data: {
        gameId: gameMap["stardew-valley"],
        authorId: viethoa.id,
        categoryId: catMap["viet-hoa"],
        slug: "stardew-valley-1-6-viet-hoa-chuan",
        title: "Stardew Valley 1.6.15 — Việt Hóa Hoàn Chỉnh (Hỗ Trợ SVE)",
        normalizedTitle: removeVietnameseTones("Stardew Valley 1.6.15 — Viet Hoa Hoan Chinh (Ho Tro SVE)"),
        summary: "Bản Việt hóa đầy đủ toàn bộ nội dung cập nhật 1.6 (lễ hội mới, sách kỹ năng, nông trại Meadowlands) với font pixel tiếng Việt siêu dễ thương.",
        descriptionMd: `Được trau chuốt từng câu thoại của dân làng thị trấn Pelican, giữ trọn sự ấm áp và hài hước của bản gốc.`,
        installGuideMd: `1. Cài **SMAPI** và **Content Patcher**.\n2. Giải nén thư mục \`[CP] StardewValley_VietHoa_1.6\` vào \`Stardew Valley/Mods/\`.\n3. Chạy game qua SMAPI là tự động nhận Tiếng Việt!`,
        modOrigin: "TRANSLATION",
        permissionsJson: JSON.stringify({ reupload: "Chia sẻ miễn phí ghi nguồn", creditsRequired: true }),
        compatibilityJson: JSON.stringify({ gameVersion: "v1.6.15", platforms: ["Steam", "GOG", "Xbox PC"] }),
        tagsJson: JSON.stringify(["Việt hóa", "Stardew 1.6", "Font Pixel", "Content Patcher"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/413150/ss_b887651a93b0525739049eb4194f633de2df75be.1920x1080.jpg",
        status: "PUBLISHED",
        latestVersion: "1.6.15",
        totalDownloads: 59800,
        uniqueDownloads: 47100,
        endorsementCount: 5390,
        viewCount: 121000,
        files: {
          create: [
            {
              name: "Stardew Valley 1.6.15 Việt Hóa Full",
              version: "1.6.15",
              fileCategory: "MAIN",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/stardew-valley-1.6-viet-hoa/sdv-1.6-viethoa-full.zip",
              originalFileName: "sdv-1.6-viethoa-full.zip",
              archiveTreeJson: JSON.stringify(stardewVhZip.archiveTree),
              sizeBytes: 12400000,
              sha256: stardewVhZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện.",
              downloadCount: 59800,
            },
          ],
        },
      },
    });

    // Mod 10: Skyrim Modern Combat Overhaul (Also creates 1 PENDING mod for Moderation demo!)
    await prisma.mod.create({
      data: {
        gameId: gameMap["skyrim-special-edition"],
        authorId: kuro.id,
        categoryId: catMap["gameplay"],
        slug: "skyrim-modern-combat-overhaul-2026",
        title: "Skyrim Modern Combat Overhaul (MCO + Dodge + Parry)",
        normalizedTitle: removeVietnameseTones("Skyrim Modern Combat Overhaul (MCO + Dodge + Parry)"),
        summary: "Lột xác hoàn toàn hệ thống chiến đấu của Skyrim theo phong cách hành động hiện đại với né đòn, đỡ gạt đúng nhịp và chuỗi combo mượt.",
        descriptionMd: `Biến Skyrim 15 năm tuổi thành siêu phẩm nhập vai hành động thế hệ mới với hoạt ảnh vũ khí nặng/nhẹ riêng biệt.`,
        installGuideMd: `1. Cài SKSE64, Address Library và Nemesis Behavior Engine.\n2. Cài file mod bằng Mod Organizer 2 hoặc giải nén vào thư mục \`Data\`.\n3. Chạy Nemesis → tích chọn Vinio Modern Combat → Update & Launch.`,
        modOrigin: "ORIGINAL",
        permissionsJson: JSON.stringify({ reupload: "Không re-upload", creditsRequired: true }),
        compatibilityJson: JSON.stringify({ gameVersion: "SE 1.5.97 & AE 1.6.1170", platforms: ["Steam", "GOG"] }),
        tagsJson: JSON.stringify(["Combat", "MCO", "Animation", "Skyrim AE"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/489830/ss_5d19c69d33abca6f6271d75f371d4241c0d6b2d1.1920x1080.jpg",
        status: "PUBLISHED",
        latestVersion: "4.0.2",
        totalDownloads: 31200,
        uniqueDownloads: 24900,
        endorsementCount: 2870,
        viewCount: 68400,
        files: {
          create: [
            {
              name: "Skyrim MCO Combat Pack v4.0.2",
              version: "4.0.2",
              fileCategory: "MAIN",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/skyrim-modern-combat-overhaul/skyrim-mco-vn.zip",
              originalFileName: "skyrim-mco-vn.zip",
              archiveTreeJson: JSON.stringify(skyrimCombatZip.archiveTree),
              sizeBytes: 89400000,
              sha256: skyrimCombatZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV & VirusTotal: 0/64 phát hiện.",
              downloadCount: 31200,
            },
          ],
        },
      },
    });

    // Pending Mod (for Moderation Queue testing!)
    await prisma.mod.create({
      data: {
        gameId: gameMap["red-dead-redemption-2"],
        authorId: gamer.id,
        categoryId: catMap["do-hoa-reshade"],
        slug: "rdr2-cinematic-wild-west-preset",
        title: "RDR2 Cinematic Wild West ReShade Preset (Chờ duyệt)",
        normalizedTitle: removeVietnameseTones("RDR2 Cinematic Wild West ReShade Preset"),
        summary: "Preset màu phim cao bồi ấm áp, làm sắc nét cây cỏ và ánh nắng lúc bình minh.",
        descriptionMd: "Bản mod đầu tay mình tự cân chỉnh cho Red Dead Redemption 2 trên màn hình 2K.",
        installGuideMd: "Chép file .ini vào thư mục cài game RDR2 và chọn trong bảng ReShade.",
        modOrigin: "ORIGINAL",
        permissionsJson: JSON.stringify({ reupload: "Tự do", creditsRequired: true }),
        compatibilityJson: JSON.stringify({ gameVersion: "Build 1491+", platforms: ["Steam", "Epic", "Rockstar"] }),
        tagsJson: JSON.stringify(["ReShade", "Đồ họa", "RDR2"]),
        coverImageUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1174180/ss_66b553f4c209476d3e4ce25fa4714002cc914c4f.1920x1080.jpg",
        status: "PENDING",
        latestVersion: "1.0.0",
        files: {
          create: [
            {
              name: "RDR2_WildWest_Preset_v1.0.zip",
              version: "1.0.0",
              fileCategory: "MAIN",
              storageType: "LOCAL_HOSTED",
              storageKey: "mods/night-city-photoreal-lut/photoreal-lut-2.4.zip",
              originalFileName: "RDR2_WildWest_Preset_v1.0.zip",
              archiveTreeJson: JSON.stringify(["RDR2_WildWest_Preset.ini", "README.txt"]),
              sizeBytes: 124500,
              sha256: cpGraphicsZip.sha256,
              scanStatus: "CLEAN",
              scanDetail: "ClamAV: 0/64 phát hiện • Chờ Moderator xác nhận bài đăng đầu tay.",
            },
          ],
        },
      },
    });

    // Collections
    await prisma.collection.create({
      data: {
        slug: "cyberpunk-2077-sieu-pham-4k-tieng-viet",
        gameId: gameMap["cyberpunk-2077"],
        authorId: kuro.id,
        title: "Combo Biến Cyberpunk 2077 Thành Siêu Phẩm 4K Tiếng Việt",
        summary: "Bộ sưu tập 3 mod nền tảng chuẩn chỉnh nhất: CET + Photoreal Atmos LUT + Việt Hóa Full Phantom Liberty. Đã test 0% xung đột!",
        descriptionMd: `Bộ sưu tập tối giản nhưng mang lại trải nghiệm nâng cấp toàn diện nhất cho Cyberpunk 2077 Patch 2.21.\n\n### Thứ tự cài đặt chuẩn (Load Order)\n1. Cài **Cyber Engine Tweaks** trước tiên.\n2. Cài **Night City Photoreal Atmos LUT** để nâng tầm ánh sáng.\n3. Cài **Việt Hóa Full Phantom Liberty** để hiểu trọn vẹn cốt truyện.`,
        coverUrl: "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1091500/ss_4eb068b1cf52c91b57157b84bed18a186ed7714b.1920x1080.jpg",
        successRate: 99,
        totalDownloads: 19450,
        endorsementCount: 2340,
        items: {
          create: [
            { modId: cetMod.id, loadOrder: 1, isRequired: true, notes: "Cài đầu tiên làm nền tảng" },
            { modId: cpGraphicsMod.id, loadOrder: 2, isRequired: true, notes: "Nâng cấp đồ họa & ánh sáng" },
            { modId: cpVhMod.id, loadOrder: 3, isRequired: true, notes: "Việt hóa 100% Base + DLC" },
          ],
        },
      },
    });

    // Recalculate activeModCount & totalDownloads for all games
    const games = await prisma.game.findMany();
    for (const g of games) {
      const agg = await prisma.mod.aggregate({
        where: { gameId: g.id, status: "PUBLISHED" },
        _count: { id: true },
        _sum: { totalDownloads: true },
      });
      await prisma.game.update({
        where: { id: g.id },
        data: {
          activeModCount: agg._count.id,
          totalDownloads: agg._sum.totalDownloads || 0,
          catalogStatus: agg._count.id > 0 ? "ACTIVE_HUB" : "CATALOG_ONLY",
        },
      });
    }
  }

  console.log("✅ Seed dữ liệu Vinio Technology hoàn tất!");
}

main()
  .catch((e) => {
    console.error("❌ Lỗi seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

