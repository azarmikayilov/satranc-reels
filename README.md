# Şahmat tapmacası videoları

Hər gün 3 ədəd türkcə, 2.5D (və ya 3D) şahmat videosu (1080x1920, səsli) hazırlayır. Kompüterin açıq olması lazım deyil, hər şey GitHub Actions-da işləyir.

## Quraşdırma (bir dəfə)

1. GitHub-da yeni **Public** repo yarat, məsələn `satranc-reels`. Public repoda standart serverlər pulsuzdur.
2. **uploading an existing file** linkinə bas və bu qovluğun *içindəkiləri* (`.github` qovluğu daxil) ora sürüşdür. **Commit changes** düyməsinə bas.
3. **Actions** bölməsində **Gündəlik şahmat videoları** → **Run workflow** seç. İlk işləmədə tapmacalar Lichess bazasından seçilib `data/puzzles.csv` faylına yazılır.

## Gündəlik istifadə

- Videolar hər gün 06:17-də (Bakı) başlayır. GitHub-ın yükündən asılı olaraq başlanğıc gecikə bilər.
- Hazır MP4-lər reponun **Releases** bölməsində, həmin günün tarixi altındadır. Instagram üçün hazır mətn də oradadır.
- Əlavə video: **Actions → Run workflow**, sayını yaz (ən çox 10).

## Nəyi harada dəyişmək olar

| Nə | Harada |
|---|---|
| Gündə neçə video | `.github/workflows/gundelik.yml`, `inputs.eded \|\| '3'` |
| Saat | həmin fayl, `cron` (UTC ilə; Bakı vaxtından 4 saat geri) |
| Üslub: `2.5d` və ya `3d` | `config.json`, `gorunum.stil` |
| Düşünmə vaxtı (gediş sayına görə saniyə) | `config.json`, `gorunum.dusunme_saniyesi` |
| Zorluq, populyarlıq, gediş sayı, mat nisbəti | `config.json`. Sonra `data/puzzles.csv` faylını sil, yenisi seçiləcək |
| Ekrandakı yazılar | `src/direct.js`, final yazısı `src/prep.py` |
| Rənglər, işıq, kamera, taşlar | `src/scene.js`; daşlar: `src/pieces25.js` (2.5D), `src/pieces.js` (3D) |
| Səslər | `src/audio.py` |
| Instagram mətni | `src/make_video.py` |

## Avtomatik yoxlamalar

Hər videoda gedişlərin qaydaya uyğunluğu yoxlanır, səhnədəki 3D taşların yeri hər gedişdən sonra python-chess ilə tutuşdurulur, sonda kadr sayı və ölçü yoxlanır. Səhv varsa, həmin video yayımlanmır, qalanları çıxır. İstifadə olunan tapmacalar `data/used.json` faylındadır və təkrar gəlmir.

## Kompüterdə əl ilə

```
pip install -r requirements.txt && npm ci
python src/make_video.py --id 00sHx --rating 1760 --fen "q3k1nr/1pp1nQpp/3p4/1P2p3/4P3/B1PP1b2/B5PP/5K2 b k - 0 17" --moves "e8d7 a2e6 d7d8 f7f8"
```

Google Chrome, ffmpeg, Node 22 və Python 3 lazımdır.

Tapmacalar: Lichess (CC0). Şrift: Anton (OFL). 3D: Three.js (MIT). Taş modelləri və səslər bu layihə üçün kodla yaradılıb.
