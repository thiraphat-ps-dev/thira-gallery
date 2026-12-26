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
  sheet.mjs     # contact sheet PNG of any works: node tools/sheet.mjs out.png 101-120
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
| 101 | Floating Market | Illustration | Gouache top view |
| 102 | Tuk-Tuk in Pieces | Illustration | Exploded technical drawing |
| 103 | Lanterns Overhead | Illustration | Worm's-eye glow |
| 104 | Som Tam, Pok! | Illustration | Comic ink |
| 105 | Shophouses at Noon | Illustration | Line and watercolour |
| 106 | Long-Tail Bow | Illustration | Flat vector poster |
| 107 | Kite Day Batik | Illustration | Batik textile |
| 111 | Stripes, Looking Back | Animals | Ink stripes |
| 112 | What the Boat Doesn't Know | Animals | Paper-cut depth |
| 113 | Heron, Gilt Hour | Animals | Art-nouveau panel |
| 114 | Chameleon, in Pieces | Animals | Tessera mosaic |
| 115 | Eight Ideas at Once | Animals | Copperplate engraving |
| 116 | Plate 116: Velvet Moth | Animals | Scientific plate |
| 117 | Three Lines, Running | Animals | Single-line drawing |
| 118 | The Listener | Animals | Scratchboard |
| 119 | Two Koi, One Red | Animals | Sumi ink |
| 121 | The Long Way Down | Architecture | Shaded geometry |
| 122 | Concrete Noon | Architecture | Four-ink flat |
| 123 | Four Hundred Steps | Architecture | Naive gouache |
| 124 | The Long Reading Room | Architecture | Etching |
| 125 | Hangers in Fog | Architecture | Minimal tonal |
| 126 | Window Seat | Architecture | Light dots |
| 127 | The Palm House | Architecture | Line and flat colour |
| 128 | Sailom Underground | Architecture | Transit diagram |
| 131 | Shadow of the Moons | Science | Painterly planet |
| 132 | Brass Heavens | Science | Metal rendering |
| 133 | Four Minutes of Night | Science | Radial filaments |
| 134 | The Household Sky | Science | Antique celestial map |
| 135 | Dust From a Flower | Science | False-colour micrograph |
| 136 | The Room Behind the Window | Science | Radial fibres |
| 137 | Watermelon Stone | Science | Faceted gem rendering |
| 141 | Enamel Gaskets | Algorithm | Circle packing, enamel |
| 142 | Inside-Out Disk | Algorithm | Hyperbolic tiling |
| 143 | One Road Island | Algorithm | Space-filling curve map |
| 144 | Crowded Reef | Algorithm | Differential growth |
| 145 | Argument Garden | Algorithm | Domain colouring |
| 146 | Linked Rings | Algorithm | Hopf fibration |
| 147 | Three Near Starts | Algorithm | Double pendulum light trace |
| 148 | Two-Pen Volcano | Algorithm | Contour plot, plotter pens |
| 149 | Two Dragons, Woven | Algorithm | Dragon curve weave |
| 150 | Tide-Line Pebbles | Algorithm | Superellipse packing |
| 151 | Queen of the Night | Botanical | Flat depth layers |
| 152 | Poppies in Wind | Botanical | Loose watercolour |
| 153 | Mangifera indica | Botanical | Botanical plate |
| 154 | Ramen from Above | Botanical | Crisp vector |
| 155 | Clay Bonsai | Botanical | Soft clay 3D |
| 156 | Lit from Behind | Botanical | Backlit macro |
| 157 | Twelve Thai Desserts | Botanical | Flat icon poster |
| 158 | Leaving | Botanical | Fine line macro |
| 159 | Wildflower Cyanotype | Botanical | Cyanotype |
| 160 | Kitchen Wreath | Botanical | Four-ink block print |
| 161 | Anvil Over the Plains | Landscape | Painterly strokes |
| 162 | The Organ Pipes | Landscape | Projected hexagonal prisms |
| 163 | From Inside the Cave | Landscape | Layered cut-out frame |
| 164 | Birches, October | Landscape | Graphic verticals |
| 165 | First Clear Ice | Landscape | Ice in depth, from above |
| 166 | Delta in False Colour | Landscape | False-colour satellite |
| 167 | The Keeper Stays | Landscape | Three-tone woodcut |
| 171 | Seventeen Jewels | Objects | Precision metal rendering |
| 172 | Dear Reader | Objects | Flat perspective render |
| 173 | Side C | Objects | Retro graphic grid |
| 174 | What the Film Sees | Objects | Technical section |
| 175 | After the Walk | Objects | Oil hatching |
| 181 | The Cloud That Purred | Story | Storybook crayon |
| 182 | The Last Lamplighter | Story | Storybook night |
| 183 | The Whale Comes In to Dock | Story | Coloured engraving |
| 184 | Chapter Nine, With Rain Outside | Story | Cosy cutaway |
| 185 | How Deep Does a Carrot Go | Story | Flat colour |
| 186 | Gone Quiet | Story | Atmospheric painting |
| 191 | Ko Lom Huan | Graphic design | Screenprint travel poster |
| 192 | Forty-Four Consonants | Graphic design | Type specimen |
| 193 | Half-Done Garden | Graphic design | Embroidery |
| 194 | Mended with Gold | Graphic design | Kintsugi ceramic |
| 195 | Twelve Matchboxes | Graphic design | Three-ink letterpress |
| 196 | The Queen and Her Cat | Graphic design | Playing card |
| 197 | Three Over, Three Under | Geometry | Split-bamboo wickerwork |
| 198 | Salt at First Light | Landscape | One-point perspective, mirrored water |
<!-- works:end -->
