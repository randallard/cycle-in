# Example backgrounds (Epic M3)

Ryan's picks, 2026-12-13, from 30 candidates found through Openverse with the CC0 and public-domain filters (story
[M3](stories.md#m3-lets-pick-a-background-opens-the-quickstart-built-2026-12-13-on-branch-m-what-moves-me)). Each needs no
attribution, but the app shows the credit anyway, on peek. The full-size file comes from the source page.

The credit follows the form StockSnap gives with each download: *Photo* (linked to the source page) *by*
the photographer (linked to their author page) *on StockSnap* (linked to stocksnap.io).

| Key | Photo | By | Author page | Licence | Size | Source |
|---|---|---|---|---|---|---|
| landscape-2 | Mountains Mountain | Elliott Chau | [stocksnap](https://stocksnap.io/author/elliott) | CC0 1.0 | 4955×3144 | [stocksnap](https://stocksnap.io/photo/mountains-mountain-AXGGPGUUML) |
| landscape-4 | Dock Lake | Matt Bango | [stocksnap](https://stocksnap.io/author/mattbangophotos) | CC0 1.0 | 3937×2953 | [stocksnap](https://stocksnap.io/photo/dock-lake-UBHIXTOCI7) |
| animal-1 | Pug Dog | Matthew Henry | [stocksnap](https://stocksnap.io/author/200) | CC0 1.0 | 4951×3301 | [stocksnap](https://stocksnap.io/photo/pug-dog-JHPVE3XLUE) |
| animal-2 | Dog Pet | Michal Kulesza | [stocksnap](https://stocksnap.io/author/5384) | CC0 1.0 | 4323×2882 | [stocksnap](https://stocksnap.io/photo/dog-pet-4T0BQID9GS) |
| animal-3 | Dog Cat | Krista Mangulsone | [stocksnap](https://stocksnap.io/author/18923) | CC0 1.0 | 2896×1704 | [stocksnap](https://stocksnap.io/photo/dog-cat-YNI4E0XAAS) |
| sky-1 | Sunrise Beach | Vikram Mudaliar | [stocksnap](https://stocksnap.io/author/1017) | CC0 1.0 | 2732×1536 | [stocksnap](https://stocksnap.io/photo/sunrise-beach-YGV6SF4MZU) |
| sky-3 | Ocean Sunset | Wyncliffe | [stocksnap](https://stocksnap.io/author/wyncliffe) | CC0 1.0 | 5175×3450 | [stocksnap](https://stocksnap.io/photo/ocean-sunset-GXT9B38XWG) |
| sky-4 | Pastel Beach | Ethan Brooke | [stocksnap](https://stocksnap.io/author/seoulinspired) | CC0 1.0 | 3840×2179 | [stocksnap](https://stocksnap.io/photo/pastel-beach-LD4NXVRRBL) |
| homey-5 | Cup of tea | Umesh Balayar | — | CC0 1.0 | 1536×2048 shown; the file is 4000×3000, turned by its EXIF | [wordpress](https://wordpress.org/photos/photo/79263ef338/) |
| water-3 | Lake Water | Leeroy | [stocksnap](https://stocksnap.io/author/374) | CC0 1.0 | 3504×2336 | [stocksnap](https://stocksnap.io/photo/lake-water-62DB16AB14) |
| garden-1 | Flowers Garden | Ales Krivec | [stocksnap](https://stocksnap.io/author/dreamypixel) | CC0 1.0 | 7360×4912 | [stocksnap](https://stocksnap.io/photo/flowers-garden-LB6S9HXDJ2) |
| garden-2 | Flower Garden | Steinar Hovland | [stocksnap](https://stocksnap.io/author/5565) | CC0 1.0 | 5500×3667 | [stocksnap](https://stocksnap.io/photo/flower-garden-BU3MUUEWMU) |
| garden-3 | Flowers Garden | Gaetano Cessati | [stocksnap](https://stocksnap.io/author/34605) | CC0 1.0 | 5616×3744 | [stocksnap](https://stocksnap.io/photo/flowers-garden-WE6XFLLXAA) |

**Getting the files:** StockSnap (12 of the 13) is behind Cloudflare bot protection and refuses
scripted downloads, so those are downloaded by hand from each source page's Free Download button. The
WordPress Photos one (homey-5) downloads directly. Openverse only indexes StockSnap's 960-pixel preview, so
its own thumbnails are too small for a computer background.

**Status, 2026-12-13:** all 13 are downloaded, checked against the sizes above, and resized into
`public/backgrounds/<key>.jpg` (at most 2000 pixels on the long side, EXIF stripped, quality 82;
3.3 MB in all). A
fourteenth pick, garden-5 (Flowers Garden by Brooke Cagle, `stocksnap.io/photo/flowers-garden-E4DIVBGUHS`),
was dropped the same day: its StockSnap page now redirects to the home page. Ryan chose to leave it off
rather than replace it.

**In the app (M3, 2026-12-13):** each is listed with its alt text and credit in `src/core/photosearch.ts`
(`EXAMPLES`), and a unit test checks that list against this table. The QuickStart's grid shows small
copies in `public/backgrounds/thumbs/` (480 pixels on the long side, quality 75, 276 KB in all).
