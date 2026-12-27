# Vellixel Town

Permainan membangun kota di browser. Dusun kecil di Jepang zaman Edo tumbuh menjadi kota kastel, dalam gambar isometrik pixel art. Semua gambar dan suara dibuat oleh kode di folder ini.

## Menjalankan

```
npm ci
npm run dev        # http://localhost:3000
npm run build      # versi jadi, lalu: npm start
```

Perlu Node 22 atau lebih baru.

## Cara main

Kota baru dibuka oleh Kon, rubah yang memandu delapan langkah pertama. Panah menunjuk tombolnya dan tangan memberi contoh di pulau. Panduan bisa dilewati, dan diulang dari panel Misi.

1. Buat jalan, lalu geser zona rumah, toko, dan bengkel di tepinya. Saat digeser, bayangan bangunan dan harganya sudah terlihat. Satu ketukan melukis satu petak utuh. Bangunan tumbuh sendiri jika ada permintaan, jalan, dan tanah rata.
2. Pajak masuk setiap bulan. Pakai uangnya untuk air, jaga api, kuil, hiburan, sawah, dan hiasan.
3. Baris di bawah bar atas selalu menyebut kebutuhan terbesar kota.
4. Naik peringkat: Dusun, Desa, Kota pos, Kota dagang, Kota kastel, Ibu kota provinsi, Ibu kota besar.
5. Puluhan misi memberi hadiah uang.

### Kota yang lebih dalam

Semuanya ada di **Balai kota**, tombol bergambar kastel.

- **Tiga kelas warga**: rakyat biasa, saudagar, bangsawan. Rumah naik sampai empat tingkat, dan kelas atas meminta tabib, sekolah, jaga malam, dan jalan bersih.
- **Lalu lintas**: jalan tanah, jalan batu, jalan raya, jalan layang, bundaran, pos persimpangan, gerbang tol, tandu, perahu, dan trem sapi di atas rel.
- **Utilitas**: air, tenaga kincir, mana, sampah, dan kotoran bengkel.
- **Uang**: tiga pajak, pinjaman, dan aturan kota.
- **Bencana dan sandbox**: tiga belas kejadian bisa dipanggil sendiri. Sandbox membuka semuanya dan gratis.
- **Wilayah**: lima negeri dengan satu kas. Kota yang ditinggalkan berhenti sejenak dan mengirim pendapatannya. Jalur laut, jalan gunung, dan rel menambah perdagangan.

### Gerbang sihir

Mulai peringkat Kota dagang, gerbang sihir bisa dibangun. Dari sana pemain mengirim barang, memesan kristal mana, baja sihir, dan rempah, lalu masuk ke Dunia Sihir dan mendirikan kota di sana. Elf, dwarf, penyihir, dan manusia hewan bisa menetap di rumah mereka sendiri. Saluran mana membawa tenaga ke pilar pelindung, batu teleportasi, dan menara penyihir. Kalau kelebihan beban, mana bocor. Retakan, badai mana, dan naga liar dilawan oleh serikat petualang, kubah pilar, dan landasan naga.

**Cerita utama** ada delapan bab dan berjalan di kedua dunia (`src/city/story.ts`). Tokohnya Kon, Silwen, Ozra, Brumdar, Raku, dan naga Kagero. Tiap bab punya percakapan, tujuan, hadiah uang, dan satu monumen baru di tab Cerita. Bab terakhir adalah pertarungan dengan naga dan diakhiri satu pilihan.

### Zaman, warga, dan Negeri Awan

- **Barang menunggu zamannya** (`BROUGHT` dan `eraOf` di `src/city/rules.ts`): di kota, barang modern terkunci dan kartunya menyebut zaman yang membukanya. Misi, permintaan warga, dan pelajaran hanya meminta barang yang sudah terbuka. Membangun bebas tidak punya kunci.
- **Gedung tinggi** (`src/art/sprites/skyline.ts`): 24 menara di Jepang dan 46 di tiap dunia lain, plus 14 benda jalan per dunia (`street.ts`).
- **Ladang, wahana, dan kebun binatang**: tanaman ditanam dengan tarikan seperti zona, dan kebun binatang adalah satu tempat besar.
- **Zaman** (`src/city/eras.ts`): sesudah Edo ada Meiji, Showa, Heisei, Reiwa (2019 sampai 2026), dan Masa Depan (2027 dan seterusnya). Tiap zaman punya syarat, harga, bangunan baru, dan warga yang berganti rupa. Semua bangunan ikut berubah satu per satu sampai kota modern, kecuali yang dikunci pemain (`src/art/sprites/renew.ts`). Gapura torii, patung, pembuangan, dan makam tetap seperti semula.
- **Layanan** (`src/city/upgrades.ts`): tombol di sisi kiri untuk meningkatkan sumur, klinik, sekolah, kuil, dan layanan lain sampai tingkat lima. Jangkauan dan kapasitasnya naik, dan bangunannya makin dihias (`src/art/adorn.ts`).
- **Warga**: tombol di sisi kiri menunjukkan perasaan, misi, dan cerita. Warga bisa sakit dan dimakamkan, dan tempat sampah penuh lalu diangkut ke tempat pembuangan.
- **Negeri Awan** (`src/city/heaven.ts`): dicapai dengan roket, di kota dan di Membangun bebas. Ada empat istana, permintaan yang tidak pernah habis, bintang jatuh, dan rasi bintang.
- **Abyssal Dome** (`src/city/abyss.ts`): dunia bawah laut, dicapai dengan kapal selam. Ada tiga kedalaman, tekanan lambung, kebocoran, suhu reaktor, ruang kedap, dan mutiara.
- **Festival, koleksi, tunggangan, medali, dan monster tahunan** (`src/joy/`): sama di kota dan di Membangun bebas, di keempat dunia. Permainan busurnya ada di `src/ui/Hunt.tsx`.
- **Kendaraan dan kereta layang** (`src/engine/parade.ts`): kereta jalan sendiri di rel yang punya stasiun.
- **Bentuk pulau** (`src/world/terrain.ts`): sepuluh pilihan saat mulai baru. Gambarnya dibuat oleh `scripts/lands.mjs`.
- **Dunia yang hidup** (`src/city/seasons.ts`, `dikes.ts`, `procession.ts`, `person.ts`): empat musim dengan efeknya, tanggul, hikeshi, tamu agung, dan warga yang bisa ditanya dan diikuti.
- **Barang dagang** (`src/city/market.ts`): delapan rumah produksi di tiap dunia, gudang, dan pedagang yang datang dengan permintaan berbeda.
- **Tokoh kota** (`src/city/circle.ts`): lima tokoh di tiap dunia, dua yang boleh aktif, tiga mulai Kota kastel.
- **Catatan kota** (`src/city/annals.ts`): riwayat, album, nama jalan dan distrik, dan kenangan yang dimenangkan. Bangunan layanan bisa dipindahkan.
- **Inventaris** Membangun bebas: 325 barang Jepang, 325 barang sihir, dan 325 barang awan dalam 16 kelompok yang sama banyak.

**Musiknya** lofi santai: lima lagu yang dibuat langsung oleh kode (`src/audio/lofi.ts`), tanpa rekaman atau sampel orang lain.

Tombol: `B` bangun, `E` penghapus, `Ctrl+Z` urungkan, `Ctrl+Y` ulangi, spasi jeda, `1` `2` `3` untuk kecepatan 1x, 2x, 4x, `Esc` tutup. Di HP: satu jari menggeser, dua jari untuk zoom.

Tombol minus (atau cubit dua jari) mundur sampai seluruh pulau terlihat, di HP dan laptop. Peta kecil ada di pojok layar lebar dan di panel Peta. Pulau baru berukuran 384 x 384 petak. Simpanan lama tetap memakai pulaunya sendiri (192 x 192).

"Membangun bebas" adalah cara main tanpa uang. Harinya berjalan seperti di kota (`src/world/time.ts`): zaman berganti tiap delapan bulan dan rumah yang ditaruh ikut berubah. Tombol zaman di bar atas memilih zaman atau mengunci semuanya. Di Dunia Sihir dan Negeri Awan tidak ada zaman, tetapi rumahnya makin dihias. Simpanan lama tetap bisa dibuka.

## Dipasang sebagai aplikasi

Tombol "Pasang aplikasi" ada di layar pertama dan di menu pulau. Chrome dan Edge langsung menawarkan pemasangan. Di iPhone dan browser lain, tombol itu menunjukkan langkahnya. Sesudah sekali dibuka dengan internet, game bisa dimainkan tanpa internet, dan versi baru terpasang sendiri saat ada internet.

Ini aplikasi web, bukan APK dari Play Store. Kodenya di `public/sw.js`, `src/app/manifest.ts`, dan `src/state/install.ts`. Ikonnya digambar ulang dengan `node scripts/icons.mjs`.

## Tes

| Perintah | Isi |
| --- | --- |
| `npm test` | Aturan kota tanpa browser: urungkan, laporan, utang, bencana, simpanan, dan pemain otomatis yang harus mencapai kota kastel |
| `npm run sim 10 3 fair` | Simulasi 10 tahun untuk 3 kota. Gaya lain: `greedy` (pajak dari `TAX=18`) dan `idle` |
| `npm run words` | Mencari teks yang belum punya bahasa Indonesia |
| `node scripts/play.mjs laptop` | Main setahun di browser sungguhan. Ganti `laptop` dengan `phone` untuk HP |
| `node scripts/guide.mjs` | Pemain baru mengikuti seluruh panduan di empat ukuran layar |
| `node scripts/realm.mjs laptop` | Balai kota, pinjaman, sandbox, bencana, gerbang sihir, teleport, wilayah, dan kartu bangunan. Juga `phone`, `small`, `side` |
| `node scripts/story.mjs laptop` | Cerita utama dari bab pertama sampai pilihan terakhir, naga, monumen, simpanan, dan ganti lagu. Juga `phone`, `small`, `side` |
| `node scripts/eras.mjs laptop` | Zaman dan bangunannya. Juga `phone` |
| `node scripts/folk.mjs laptop` | Perasaan, permintaan, sakit, pemakaman, dan sampah. Juga `phone` |
| `node scripts/services.mjs laptop` | Peningkatan layanan: panel, kartu, gambar, dan simpanan. Juga `phone`, `side` |
| `node scripts/plans.mjs laptop` | Template siap pasang dan zona layanan. Juga `phone`, `small`, `side`. Bagian `free` atau `town` bisa dijalankan sendiri |
| `node scripts/link.mjs town` | Kode sambung antara laptop dan HP. Server perlu `SYNC_DIR=/folder/apa/saja next start`. Bagian `ways`, `both`, `days`, `after` bisa dijalankan sendiri, juga dengan `free` |
| `node scripts/years.mjs laptop` | Hari dan zaman di Membangun bebas. Juga `phone`, `side` |
| `node scripts/heaven.mjs laptop` | Roket dan Negeri Awan di kota. Juga `phone`, `small`, `side` |
| `node scripts/abyss.mjs laptop` | Kapal selam, Abyssal Dome, festival, koleksi, dan monster di kota. Juga `phone`, `small`, `side` |
| `node scripts/portal.mjs laptop` | Inventaris Jepang dan Sihir (gambar tiap kartu, jumlah sama), portal dan roket di Membangun bebas, jalan pulang, dan simpanan. Juga `phone` |
| `node scripts/plots.mjs laptop` | Tarikan 2 x 2 yang mudah, petak tanpa sisa kosong, petak siap pakai, sawah. Juga `phone`, `small`, `side` |
| `node scripts/neat.mjs laptop` | Blok 3 x 3 dengan jalan 2 baris, undo dan redo rancangan, dermaga kapal selam di tepi laut, pulau yang dikembalikan. Juga `phone`, `small`, `side` |
| `node scripts/worlds.mjs laptop` | Panel yang dibagi per dunia, layanan kota lain, pindah dunia sekali klik. Juga `phone` |
| `node scripts/zones.mjs laptop` | Zona, tombol jeda dan kecepatan, bangunan yang naik bertahap, peta kecil. Juga `phone` |
| `node scripts/settings.mjs laptop` | Semua pilihan di menu Pengaturan bekerja dan diingat. Juga `phone`, `small` dan `side` |
| `node scripts/turns.mjs laptop` | Memutar pulau per seperempat dan tembus pandang. Juga `phone`, `side` |
| `node scripts/aim.mjs laptop` | Kartu target, tombol foto, dan tanda seru di tempat yang butuh sesuatu. Juga `phone`, `small`, `side` |
| `node scripts/anger.mjs laptop` | Permintaan warga, kemarahan karena pajak, unjuk rasa, dan mendengarkan warga. Juga `phone`, `small`, `side` |
| `node scripts/feast.mjs laptop` | Kalender festival, tiga permintaan, tamu berkostum, dan bintang. Juga `phone`, `small`, `side` |
| `node scripts/rails.mjs laptop` | Rel di atas atap, terowongan, pintu metro, dan kereta yang memakainya. Juga `phone`, `small`, `side` |
| `node scripts/lessons.mjs laptop` | Pelajaran Kon dan misi hiburan di keempat dunia. Juga `phone`, `small`, `side` |
| `node scripts/harvest.mjs laptop` | Ladang, wahana, kebun binatang besar, dan misi yang berbunyi keinginan warga. Juga `phone`, `small`, `side` |
| `node scripts/skyline.mjs laptop` | Barang yang terkunci sampai zamannya tiba dan semua menara. Juga `phone`, `small`, `side` |
| `node scripts/loading.mjs` | Layar pembuka |
| `node scripts/more.mjs free` | Mode bebas, simpanan lama, bahasa Inggris. `look-phone`, `look-small`, `look-side`, `look-laptop` memeriksa semua panel |
| `node scripts/far.mjs phone 3` | Seluruh pulau terlihat pada layar rapat (3 titik per piksel), cubit, dan memutar HP |
| `node scripts/app.mjs` | Pemasangan aplikasi, bermain tanpa internet, versi baru, dan grafik yang dimatikan sistem |
| `node scripts/pace.mjs kota.json` | Beban kota besar |

Tes browser perlu permainan yang sedang berjalan (`BASE=alamat`). `more.mjs` memakai `old.json`, `oldtown.json`, dan `big.json` di folder `FILES`, yang dibuat oleh `npm run towns`.

Tanggal yang muat di tombolnya: `node scripts/date.mjs laptop`.

## Isi folder

- `src/city` aturan kota, tanpa kode gambar. Semua angka harga dan syarat ada di `rules.ts`.
- `src/engine` gambar, kamera, dan tangan pemain. `src/world` pulau. `src/art` semua gambar.
- `src/ui` antarmuka. `src/ui/town` khusus untuk kota. `src/i18n.id.ts` bahasa Indonesia.
- `docs/PLAN.md` rancangan mesin gambar, `docs/TOWN.md` rancangan kota, `docs/STYLE.md` gaya gambar.
