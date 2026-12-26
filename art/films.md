# Portfolio films

All home loops are silent H.264 with progressive playback. The posters are local so the first frame does not depend on a decoder, WebGL or permission to autoplay.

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

The flight film uses the existing Orbit sequence. The original flower loop was made with [bloom.py](bloom.py). Its 48,000 points are distinct from the new live type sculpture.
