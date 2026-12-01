# DESIGN.md — LAYANGAN (Design §5)

## Reference library

**unDraw** — open-source flat SVG illustration library by Katerina Limpitsouni —
gallery page: <https://undraw.co/illustrations> (opened 2 Des 2026; 46 pages of scenes).

Reference illustration picked from the library's own file index (the `undraw-js`
package index, opened the same day): **"A day at the park"** (14.81 KB SVG) — a flat
outdoor park scene with people, trees and open sky. Neighbouring scenes in the same
index that share the look: "At the park", "Country side", "Among nature".

> Catatan jujur: unduhan langsung berkas SVG referensi itu gagal (fetch timeout),
> jadi tidak ada berkas referensi yang disalin ke repo ini. Referensi dicatat di sini
> berdasarkan nama + halaman library-nya; tidak ada gambar library yang dipakai di
> dalam game — semua art game digambar sendiri dengan canvas 2D.

## Pola bernama dari library yang TERLIHAT di hasil visual

### 1. Flat vector scene (gaya rumah unDraw)
Satu adegan dibangun dari bentuk-bentuk datar berwarna solid, tanpa gradien pada
objek dan tanpa bayangan realistis; tiap elemen punya satu warna aksen. Di game ini:
layangan berbentuk belah ketupat dua-warna (`game/src/kites.js`, `drawKite`), manusia
penerbang, palem, dan gubuk semuanya siluet datar. Terlihat di semua screenshot —
misalnya layangan merah-kuning pemain dan layangan ungu/oranye lawan di `1-cover.png`.

### 2. Layered landscape bands (lanskap berlapis)
Langit, bukit jauh, lalu pita-pita tanah bertingkat yang masing-masing bidang datar
dengan garis tepi bergelombang — cara unDraw menyusun latar taman. Di game ini:
gradien langit → bukit hijau jauh → tiga pita sawah (`terrace1/2/3` di
`game/src/render.js`, `drawTerraces`), plus jalan tanah dan palem di tepi. Terlihat
di sepertiga bawah setiap screenshot.

### 3. Frosted HUD panels (panel HUD gelap tembus pandang)
Kartu membulat gelap transparan yang memuat teks putih di atas adegan terang, supaya
angka tetap terbaca tanpa menutupi pemandangan. Di game ini: tiga panel di bar atas —
ikon nyawa kiri, `SKOR` tengah, `WAVE` kanan (`drawHud` di `game/src/render.js`).
Terlihat di bagian atas semua screenshot gameplay.

## Palet (satu aksen, mengikuti sistem satu-warna unDraw)

Langit biru `#5fb2f2 → #d8f1fd`, sawah hijau `#63bd6a / #4da854 / #3d9448`, matahari
kuning `#ffd94a`, dan satu aksen hangat untuk pemain: layangan merah `#e63946` dengan
kuning `#ffb703`. Lawan memakai warna kontras (ungu, oranye, teal, magenta) supaya
langsung terbedakan dari pemain dalam satu tatap.
