# Background video sources

The background films are made by `tools/video-bg.sh` (navy grade, seamless loop, 1600 and 960 wide, poster).
Both licenses allow commercial use with no credit required; they don't allow reselling the raw clips.

| Files | Where it plays | Source | License | Command |
|---|---|---|---|---|
| `footer-city-*` | Footer, under the line of "בואו נדבר" (every page but contact), shown grey | Pexels 39370152, twilight cityscape from above | Pexels License | `SAT=0.5 tools/video-bg.sh night.mp4 footer-city 4 14 0.5 0.9` |
| `home-city-*` | Home, the city's chapter | the same clip as `footer-city`, graded lighter and in colour | Pexels License | made from `footer-city-1600.mp4` with ffmpeg: `eq=gamma=1.75:saturation=1.75`, curve `0/0 0.17/0.075 0.5/0.52 1/1`, deband; redo it from the original when it is at hand |
| `careers-build-*` | Careers opening | Pexels 12757594, tower and crane at sunset | Pexels License | `SAT=0.55 tools/video-bg.sh crane.mp4 careers-build 1 14 0.5 0.9` |

Pages: pexels.com/video/stunning-twilight-cityscape-from-above-39370152,
pexels.com/video/drone-shot-of-a-skyscraper-at-sunset-12757594.

When LOG has its own drone footage of its projects, run it through the same script under the same name and it
replaces the stock clip with no code change. Check it with `tools/video-contrast.py <file> 0.45 0,0.35,1,1`.
