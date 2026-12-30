# ASSET MANIFEST — Nephthya Anya Dual-Realm 3D Spatial Web

Seluruh aset karakter 3D CGI transparan (`.webp` / `.png` dengan *alpha channel* penuh) dapat diletakkan langsung ke folder `/public/assets/` di bawah ini.

> **Zero-Crash Auto-Detection**: Vite plugin `publicAssetsManifestPlugin` secara otomatis mendeteksi setiap file yang ada di `/public/assets/`. Sebelum file asli dimasukkan, sistem menggunakan **Procedural Fallback CanvasTexture** dengan siluet transparan bergaya Divine/Twilight + label path target tanpa pernah menimbulkan HTTP 404.

## Anchor & Scale Alignment Rules
Pasangan aset **Divine** dan **Twilight** di setiap Pos menggunakan `anchorY` dan `scale` yang **identik** pada `src/utils/AssetRegistry.ts` agar posisi mata, bahu, dan pijakan kaki tidak bergeser saat pengguna menekan **Floating Eclipse Switch**.

| Slot Key | Target Path | Resolusi Rekomendasi | Rasio | `anchorY` | `scale` | Keterangan |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `cover_main` | `public/assets/shared/cover_main.webp` | `2560 × 1440` (2K) | `16:9` | `0.0` | `1.0` | Ratu Mesir emas-kuning, double V-sign, alpha transparan |
| `gallery360` (×20) | `public/assets/gallery360/01_pantai.webp` .. `20_minimarket.webp` | `1280 × 1600` | `4:5` | `0.0` | `1.0` | 20 variasi foto kasual 3D CGI Live2D cincin 360° |
| `divine.dashboard_idle` | `public/assets/divine/dashboard_idle.webp` | `2560 × 1440` (2K) | `16:9` | `0.0` | `1.0` | Pose idle V-sign ceria (Split-Screen Atas) |
| `divine.dashboard_click` | `public/assets/divine/dashboard_click.webp` | `2560 × 1440` (2K) | `16:9` | `0.0` | `1.0` | Pose transisi 3 detik ceria angkat tangan |
| `divine.pos00_welcome` | `public/assets/divine/pos00_welcome.webp` | `1600 × 2200` | `8:11` | `-0.12` | `1.0` | Full-body / Bust-up menyambut di Sunlit Courtyard |
| `divine.pos01_card` | `public/assets/divine/pos01_card.webp` | `1200 × 1500` | `4:5` | `0.0` | `1.0` | Bust-up wink tanda V (Card Holder Pos 01) |
| `divine.pos02_costumes` (×5) | `public/assets/divine/pos02_costumes/costume_1.webp` .. `costume_5.webp` | `1200 × 1800` | `2:3` | `-0.08` | `1.0` | 5 Kostum utama Divine (dipasangkan 1-to-1 untuk Quick-Peek Flip) |
| `divine.pos03_pose` | `public/assets/divine/pos03_pose.webp` | `1400 × 2000` | `7:10` | `-0.10` | `1.0` | Full-body dinamis penunjuk video Pos 03 |
| `divine.pos04_gallery` (×100+) | `public/assets/divine/pos04_gallery/001.webp` .. `100.webp` | `1600 × 900` (16:9) | `16:9` | `0.0` | `1.0` | 100+ gambar eksklusif Mode Divine (84 di 6 bilah 180° + 16 di aliran atas) |
| `twilight.dashboard_idle` | `public/assets/twilight/dashboard_idle.webp` | `2560 × 1440` (2K) | `16:9` | `0.0` | `1.0` | Pose idle tangan di pipi (Split-Screen Bawah) |
| `twilight.dashboard_click` | `public/assets/twilight/dashboard_click.webp` | `2560 × 1440` (2K) | `16:9` | `0.0` | `1.0` | Pose transisi 3 detik seduktif "memangsa" |
| `twilight.pos00_welcome` | `public/assets/twilight/pos00_welcome.webp` | `1600 × 2200` | `8:11` | `-0.12` | `1.0` | Full-body / Bust-up mengundang + asap ungu |
| `twilight.pos01_card` | `public/assets/twilight/pos01_card.webp` | `1200 × 1500` | `4:5` | `0.0` | `1.0` | Bust-up corrupted menggigit bibir bawah (Card Holder Pos 01) |
| `twilight.pos02_costumes` (×5) | `public/assets/twilight/pos02_costumes/costume_1.webp` .. `costume_5.webp` | `1200 × 1800` | `2:3` | `-0.08` | `1.0` | 5 Kostum utama Twilight (dipasangkan 1-to-1 untuk Quick-Peek Flip) |
| `twilight.pos03_pose` | `public/assets/twilight/pos03_pose.webp` | `1400 × 2000` | `7:10` | `-0.10` | `1.0` | Full-body dinamis tangan terbuka menantang Pos 03 |
| `twilight.pos04_gallery` (×100+) | `public/assets/twilight/pos04_gallery/001.webp` .. `100.webp` | `1600 × 900` (16:9) | `16:9` | `0.0` | `1.0` | 100+ gambar eksklusif Mode Twilight (84 di 6 bilah 180° + 16 di aliran atas) |
