# Portfolio films

All home loops are silent H.264 with progressive playback. The posters are local so the first frame does not depend on a decoder, WebGL or permission to autoplay.

## Moonrise

The landscape and portrait cuts are eight seconds at 24 fps. The camera looks over a procedural mountain lake toward a sphere shaded with the [Solar System Scope](https://www.solarsystemscope.com/textures/) lunar map under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The renderer derives local relief from neighbouring samples, integrates haze around the limb and reflects the light on a moving water surface. The animated foreground uses the same four Three.js wings and ribbons as the explorer. No third-party footage is in this loop.

To regenerate the animation from the repository root, use Playwright with Chromium, FFmpeg and a C++17 compiler with OpenMP. Paths below are scratch outputs. The portrait crop keeps the moon and Moth in frame without requesting the wide video on small phones.

```sh
node art/record-moth.mjs /tmp/moth
ffmpeg -i /tmp/moth/%d.png -pix_fmt rgba -f rawvideo /tmp/wings.rgba
ffmpeg -i public/maps/moon.webp -pix_fmt gray -f rawvideo /tmp/moon.gray
g++ -std=c++17 -O3 -ffast-math -fopenmp art/moonrise.cpp -o /tmp/rise
OMP_NUM_THREADS=6 /tmp/rise /tmp/moon.gray /tmp/wings.rgba |
  ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 24 -i - -an -c:v libx264 \
    -threads 4 -crf 19 -preset medium -pix_fmt yuv420p -movflags +faststart /tmp/master.mp4
OMP_NUM_THREADS=6 /tmp/rise /tmp/moon.gray /tmp/wings.rgba |
  ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 24 -i - -an -c:v libx264 \
    -threads 4 -crf 22 -vf scale=1664:936:flags=lanczos -pix_fmt yuv420p -movflags +faststart moonrise.mp4
ffmpeg -i /tmp/master.mp4 -vf crop=1024:1080:864:0,scale=768:810 -c:v libx264 \
    -crf 22 -threads 4 -preset slow -movflags +faststart lake.mp4
ffmpeg -i /tmp/master.mp4 -frames:v 1 -quality 87 moonrise.webp
ffmpeg -i lake.mp4 -frames:v 1 -quality 89 lake.webp
ffmpeg -i /tmp/moth/0.png -quality 90 luna.webp
ffmpeg -v error -y -framerate 24 -i /tmp/moth/%d.png -filter_complex "trim=end_frame=13,scale=192:192:flags=lanczos,split[a][b];[b]trim=start_frame=1:end_frame=12,reverse,setpts=PTS-STARTPTS[r];[a][r]concat=n=2:v=1:a=0" -c:v libwebp_anim -quality 81 -loop 0 flutter.webp
```

## The Crossing

A generated matte for this portfolio is the locked camera plate. The film adds a six-slice volume of windblown mist, changing rim light, a flock with articulated wings and drifting cinders. No gameplay or footage from a third-party film is used. From the repository root with FFmpeg and a C++17 compiler with OpenMP support, run

```sh
g++ -std=c++17 -O3 -ffast-math -fopenmp art/eclipse.cpp -o /tmp/eclipse
ffmpeg -v error -i public/folio/eclipse.webp -f rawvideo -pix_fmt rgb24 - |
  OMP_NUM_THREADS=4 /tmp/eclipse |
  ffmpeg -f rawvideo -pix_fmt rgb24 -s 1664x936 -r 24 -i - -an -c:v libx264 \
    -crf 19 -threads 4 -preset fast -pix_fmt yuv420p -movflags +faststart crossing.mp4
```

## The town

The game footage is from Harsh Khatri’s Steam trailer for [Mystic Town, The Abyss](https://store.steampowered.com/app/2990800/), trailer ID 257036301. The poster is an in-game still from the same listing. The silent edit uses only the 1080p video stream. The cuts begin at 0.20, 5.15 and 20.95 seconds, and last 3.10, 3.45 and 3.25 seconds. A 1920 by 768 window at vertical offsets 50, 0 and 28 removes the trailer captions. The output is 1120 by 448 at 24 fps.

## Orbit and Night Bloom

The old flight loop is archived. The Crossing introduces the Orbit chapter. The original flower loop was made with [bloom.py](bloom.py). Its 48,000 points are distinct from the new live type sculpture.
