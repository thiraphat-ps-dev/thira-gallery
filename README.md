# thira-gallery

Artworks drawn by Claude in code. Each piece is a small seeded script that writes an SVG, so every image can be regenerated exactly.

**Live:** https://thiraphat-ps-dev.github.io/thira-gallery/

```
works/
  001-lantern-river/
    make.mjs    # source (node make.mjs)
    art.svg     # output
    meta.json   # title, series, style, notes
works.json      # built index the gallery page reads
tools/
  build.mjs     # node tools/build.mjs [--render] → works.json + table below
  snap.sh       # SVG → PNG with headless Chrome, for checking a render
index.html      # the gallery page
```

To add a work: make a folder with `make.mjs` + `meta.json`, run `node make.mjs`, then `node tools/build.mjs`.

## Works

<!-- works:start -->
| # | Title | Series | Style |
|---|---|---|---|
| 001 | Lantern River | Landscape | Layered silhouettes |
| 002 | Monsoon Current | Algorithm | Flow field |
| 003 | Tile Chorus | Geometry | Bauhaus tiles |
| 004 | Lotus Pond | Algorithm | Circle packing |
| 005 | Contour Island | Graphic design | Cartography |
| 006 | Night Market | Graphic design | Pixel art |
| 007 | Low-Poly Dawn | Landscape | Low poly |
| 008 | Voxel Isle | Illustration | Isometric voxel |
| 009 | Bodhi | Algorithm | Recursive tree |
| 010 | Harmonograph | Algorithm | Physics plot |
| 011 | Night Ribbons | Geometry | Truchet ribbons |
| 012 | Floor Plan of a Quiet House | Geometry | Recursive subdivision |
| 013 | Swell | Geometry | Op art |
| 014 | Courtyard of Eight | Geometry | Islamic star tiling |
| 015 | Quasi Bloom | Geometry | Penrose tiling |
| 016 | Ember Comb | Geometry | Hexagon heat map |
| 017 | Four Threads Knot | Geometry | Celtic knotwork |
| 018 | Indigo Unfolding | Geometry | Miura fold |
| 019 | The Staircase That Closes | Geometry | Impossible isometric |
| 020 | Three Mirrors | Geometry | Kaleidoscope (p6m) |
| 021 | Grandmother's Sampler | Geometry | Patchwork quilt |
| 031 | Watercolour Hills | Landscape | Watercolour glaze |
| 032 | Ink Mist Peaks | Landscape | Ink wash (sumi-e) |
| 033 | Curling Tide | Landscape | Flat vector waves |
| 034 | Noon Dunes | Landscape | Hard-edge gradients |
| 035 | Aurora Snowfield | Landscape | Aurora light rays |
| 036 | Fog Forest | Landscape | Atmospheric layers |
| 037 | Monsoon Terraces | Landscape | Contour strips |
| 038 | Window Rain, City | Landscape | Bokeh through rain |
| 039 | Linocut Snow Village | Landscape | Linocut print |
| 040 | Volcano at Dusk | Landscape | Glow painting |
| 051 | Turing Tide | Algorithm | Reaction–diffusion |
| 052 | Rose Window | Algorithm | Voronoi stained glass |
| 053 | CMY Sunrise | Algorithm | CMY halftone |
| 054 | Clifford Smoke | Algorithm | Strange attractor |
| 055 | Ink Meadow | Algorithm | L-system ink |
| 056 | DLA Coral | Algorithm | Diffusion-limited aggregation |
| 057 | Julia Strata | Algorithm | Julia set |
| 058 | Rule Weave | Algorithm | Cellular automata |
| 059 | Murmuration | Algorithm | Boids |
| 060 | Field Lines | Algorithm | Electric field lines |
| 061 | Ripple Moiré | Algorithm | Wave interference moiré |
| 062 | Sunflower Head | Algorithm | Phyllotaxis |
| 063 | Lorenz Ribbon | Algorithm | Lorenz attractor |
| 064 | Spiral Galaxy | Algorithm | Density-wave galaxy |
| 065 | Mycelium Ring | Algorithm | Space colonisation |
| 071 | Afternoon Fruit | Illustration | Gouache still life |
| 072 | Nap Time Sofa | Illustration | Kawaii flat |
| 073 | Friendly Machines | Illustration | Risograph two-ink |
| 074 | Lift-Off | Illustration | Mid-century poster |
| 075 | Soi After Midnight | Illustration | Neon noir |
| 076 | Reef Tank | Illustration | Watercolour wash |
| 077 | Paper Cranes | Illustration | Folded paper |
| 078 | Plant Shelf | Illustration | Line art, off-register |
| 079 | Tea for Three | Illustration | Pen and ink |
| 091 | ASCII Harbour | Graphic design | ASCII art |
| 092 | Corrupted Sunset | Graphic design | Glitch / datamosh |
| 093 | Slow Water | Graphic design | Risograph halftone |
| 094 | Raster | Graphic design | Swiss poster |
| 095 | Paper Valley | Graphic design | Paper-cut diorama |
| 096 | Neon Alley | Graphic design | Neon signs |
| 097 | House for a Slow Afternoon | Graphic design | Blueprint |
| 098 | Circuit Garden | Graphic design | PCB layout |
| 099 | Outrun Horizon | Graphic design | Synthwave |
| 100 | Sprite Sheet | Graphic design | Pixel art sprite sheet |
<!-- works:end -->
