# Nephthya Anya — Dual-Realm 3D Spatial Web (`UVER ID 3rd Gen`)

Pengalaman web **3D Spasial Dual-Realm** yang didedikasikan untuk **Nephthya Anya** (`Nephthya Anya Ch. [ UVER ID ]`), VTuber dwibahasa Indonesia & Inggris dari **UVER ID Generasi ke-3**.

## Dual Realms
- **Mode Divine — Golden Dawn & Sacred Temple**: Langit fajar pastel emas, pilar kuil surya, *Volumetric God Rays*, kelopak teratai emas, dan *Web Audio* harpa pagi.
- **Mode Twilight — Obsidian Eclipse & Corrupted Ruins**: Langit obsidian berbintang, reruntuhan retak, *dual rim lighting* neon cyan & rose, asap ungu korup, dan *dark ambient synth*.

## Arsitektur & Fitur Utama
- **Opening Sequence 3 Fase**:
  - **Fase 0 (`PRELOADER`)**: *Assembling Astral Emblem* 3D (Awakening → Alignment → Resonance) dengan `THREE.LoadingManager` dan kamera *top-down drop-in*.
  - **Fase 1 (`COVER_360`)**: Beranda 360° *free-look* dengan `cover_main.webp` 2.5D dan cincin galeri 20 foto kasual 3D CGI Live2D.
  - **Fase 2 (`DASHBOARD_PORTAL` + `TRANSITION_3S`)**: Split-Screen 50/50 Horizontal (Atas: Divine, Bawah: Twilight), *live 3D hover preview*, serta transisi 3 detik serentak melesat ke atas (`+Y`) menuju Pos 00.
- **Dual-Curve 3D Camera Rails (`CameraPaths.ts`)**: Dua kurva tertutup `CatmullRomCurve3` terpisah untuk Mode Divine dan Mode Twilight dengan koreografi kamera unik dari **Pos 00 hingga Pos 07 + Seamless 180° Loop**.
- **8 Stasiun Spasial (`Pos 00` – `Pos 07`)**:
  - **Pos 00**: Welcome Courtyard / Obsidian Ruins + 360° casual ring
  - **Pos 01**: Pastel Sanctuary / Fractured Mirror Hall (Card Holder 3D-Tilt + 8 Biodata Borderless + Likes/Dislikes)
  - **Pos 02**: Solar / Corrupted Obelisk (3 Monolit Lore + 5 Kostum dengan *Quick-Peek Flip*)
  - **Pos 03**: Golden / Cyber Media Vortex (6 bilah kinetik 12 video YouTube + Hover Slow-Mo + YouTube Embed Modal)
  - **Pos 04**: **Reflective Chamber** — Gerbang Dashboard (*Masuk* / *Lewati ke Pos 05*), dinding melengkung 180° 6 baris (84 slot unik berlawanan arah), aliran galeri datar atas (16+ slot), kolam refleksi interaktif `WaterRippleShader`, dan `Pos04TexturePool` lazy-loading.
  - **Pos 05**: Chronos / Eclipse Sundial (Jadwal 4 hari + konverter `WIB · WITA · WIT · UTC` + Next Stream Countdown)
  - **Pos 06**: Sacred / Forbidden Archive (6 Kristal Tagar One-Click Copy + 5 Prasasti Aturan UVER ID `EN / ID`)
  - **Pos 07**: Offering Altar (Trakteer, Subscribe YouTube, 6 Portal Sosmed, Credits, Copy Email Bisnis, & Switch Realm)
- **Zero-Crash Procedural Fallback System**: Website langsung berjalan 100% tanpa 404 saat folder `/public/assets/` masih kosong, dan otomatis memuat aset asli segera setelah file `.webp`/`.png` dimasukkan (lihat [ASSET_MANIFEST.md](ASSET_MANIFEST.md)).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Build produksi:

```bash
npm run build
```
