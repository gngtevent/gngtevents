# GNGT Event Management

One-page site for GNGT Event Management in Dubai. Static HTML, CSS and JavaScript. Photos and logos live in this folder so the site can be copied and opened locally.

## Preview

From this folder:

```bash
python3 -m http.server 8000
```

Then open `http://127.0.0.1:8000`.

## Swap the owner photo

Replace `assets/owner/naghmeh.png`, a transparent PNG. The page shows it at about 289px wide.

## Swap the film

Edit `js/config.js`. That object is the only switch.

- `provider: "youtube"` plays `youtubeId` (the current stand-in).
- `provider: "file"` plays `file`, a self-hosted mp4 such as `assets/film/showreel.mp4`.

Put the mp4 in `assets/film/`. Phones, reduced-motion, and blocked autoplay keep the dark background. “Watch the film” opens a 16:9 player with sound.

## Photos

`assets/selected/` is the full pack. The page uses a subset, with the edges feathered into the black background. Unused files are there if a picture needs to change.

The Toyota GR banner is `assets/selected/toyota-gr-trackday-banner.jpg`, shown at its native 2281×532 frame. Casa Technogym is six pictures from `assets/selected/casa-technogym/`, in a band the same height as that banner.

## Logos

See `assets/logos/SOURCES.md` for each file, where it came from, and the Commercial Bank of Dubai type stand-in.
