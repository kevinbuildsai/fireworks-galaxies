# Little Stone Bridge — 3D toy diorama brief

Build a 3D toy-diorama stone bridge in three.js as the `pages/bridge.html` scene page of `apps/little-dioramas` (three.js 0.188 loaded from the repository's local `node_modules` via an import map; markup in `pages/bridge.html`, scene modelling in `src/scenes/stone-bridge.js`, the swimming koi in `src/scenes/stone-bridge-fish.js`, shared runtime in `src/runtime/*.js` and `src/styles/diorama.css`). It should look like a polished CGI render of a handmade toy diorama photographed in a bright studio: slightly blocky, every edge softly rounded, smooth matte colors, no textures, very soft light. Cozy, cheerful, storybook mood.

## Hard constraints

- Scene page `pages/bridge.html` plus its modules `src/scenes/stone-bridge.js` and `src/scenes/stone-bridge-fish.js`; three.js 0.188 from the repository's local `node_modules` via import map; build on the shared stage, rounded-box builders, shadow-light rig, mode toggle, navigation and render loop in `src/runtime/`; no placeholders, nothing left out.
- Island is a thick square grass slab with strongly rounded corners, also when seen from above; about 1.6 times as wide as the bridge is long. Under the grass is a slightly smaller layer of brown soil.
- River is a channel about a fifth of the island width, running from the front edge to the back edge, cut through both layers, filled with a semi-transparent resin water slab over a teal bed with pebbles and six toy koi swimming beneath the surface (see Motion).
- Bridge crosses the river left to right through the middle of the island, its two ends resting on the banks; front face with the arch and right end visible.
- Default view: front right, slightly from above, narrow field of view (about 26 degrees) so it feels like a miniature. The whole island, including the river and the trees, fits in the frame with free space around it, on desktop and on portrait phones.
- Lighting: 5 sun directional lights + 6 sky directional lights, all casting shadows; whole sun ~3.5, whole sky ~2, sun at most twice as strong as the whole sky together; `PCFShadowMap` with a large radius; ACES filmic tone mapping; shadows refreshed only on day/evening switch.
- Counts: 21 voussoirs, 9 cobble rows across the deck, about 8 trees, about 8 dragonflies, at least 12 lavender flowers per planter, 6 koi.
- Reuse geometries and materials, and use instancing for voussoirs, ashlar blocks, cobbles, balusters and boulders so it runs smoothly.

## Style

Everything looks like it comes from one set of soft, rounded toy blocks. No sharp cones, no perfect spheres, no thin flat planes. The arch is built from chunky blocky stones, never from a smooth tube. Balusters, oars and ropes are chunky rounded pieces, never thin bars or wires. Trees, bushes and flowers are chunky rounded blocks too. Give repeated pieces tiny differences in size, angle and shade so they feel handmade.

## Composition

The island is well filled, with no big empty areas. The background is a soft powder pink that blends into the floor with no visible horizon. The island casts a soft shadow on that floor.

On portrait phones, increase the camera distance or widen the FOV until the whole island fits with clear margin on all four sides; never crop the island, river or trees. Keep the fog far plane well beyond the farthest camera distance so the model is never washed out by fog on narrow screens. The button rows wrap or scale down on narrow screens and never cover the bridge or the island.

Trees never block the view of the arch, the deck or the river.

## Light — THE MOST IMPORTANT PART

Do not use a single sun. One light always gives hard shadows. Imagine a huge softbox and a bright sky dome above the model:

- Sun: 5 directional lights placed close together, like points on a large round disc, at the front left and fairly high, so the front of the bridge and the whole deck are fully lit. Each casts its own shadow. Together they act as one big warm sun.
- Sky: 6 weak, slightly cool directional lights spread around a dome, one of them almost straight above. They cast shadows too. They create gentle darkening inside the arch barrel, under the parapets, on the far bank and under the trees.
- Only a little light without shadows. The sun is at most twice as strong as the whole sky together.
- Blur every shadow. `PCFSoftShadowMap` ignores the blur radius, so use `PCFShadowMap` with a larger radius. The separate outlines must melt into one smooth gradient: clearer where an object touches the ground, softer further away.
- Shadows are light and slightly cool, never black. The picture is bright, sunny and pastel, never dark or muddy.
- Current three.js needs quite high light values: start with about 3.5 for the whole sun and 2 for the whole sky, then divide each between its lights.
- Use filmic tone mapping so the highlights are never burnt out.
- The scene is still apart from the fish in the river; they cast no shadows, so calculate the shadows once and refresh them only when switching between day and evening.
- No fake dark circles under objects.

## The bridge — 5-3-2 detail rule

The bridge has 5 parts. Each part has 3 elements. Each element has 2 details. Model all 15 elements and all 30 details for real. These same 3 elements and 2 details also drive the three camera navigation levels, so keep the groups exactly as listed.

### 1. Arch — one big round arch, the opening the river flows through

- **Arch ring**
  - 21 wedge-shaped voussoirs in 4 shades of warm grey, varied widths, every other one standing slightly proud, joints recessed; a chunky band where the curve starts.
  - Keystone: slightly larger than the rest, cream colored, with a small round boss on the front.
- **Spandrel walls** — the masonry filling the space between the arch curve and the underside of the deck, on the front face and on the back face
  - Coursed blocks with recessed joints, following the curve of the arch; projecting impost bands on both faces at the springing line.
  - A small round open oculus at the top of each face, with a chunky stone rim.
- **Arch barrel** — the thick curved slab you see through the opening, never a thin shell
  - Radial joint grooves running along the inside of the curve.
  - A cooler, damp-grey band low in the barrel where the water passes under.

### 2. Deck — the roadway and its edges

- **Paving**
  - Chunky rounded cobbles in 4 shades, 9 rows across the deck, with tiny differences in size, angle and shade; a worn path of paler cobbles down the middle.
  - Kerb stones along both edges, standing slightly taller than the paving.
- **Parapets** — low chunky walls along both sides of the deck, about a third of the deck width high
  - Chunky rounded balusters with recessed panels between them.
  - A coping of slightly wider stones on top, with softly rounded edges.
- **Newel posts** — a chunky post at each of the four corners of the deck, standing on the coping
  - A stepped cap on each post.
  - A squashed rounded ball finial, not a perfect sphere.

### 3. Stonework — the body of the bridge

- **Ashlar** — coursed stone blocks in 4 warm grey shades wrapping the whole visible body, varied widths, joints staggered so no two rows line up
  - Corner quoins: larger alternating blocks at the four corners.
  - Darker header stones set at intervals through the courses.
- **Foundation** — two tight rows of rounded grey boulders all around the bridge, below the waterline, without gaps
  - A darker damp band exactly where the stone meets the water.
  - A small rounded weep hole low in the front face.
- **Wing walls** — walls that flare out from each end of the bridge and tie into the bank
  - Splayed faces at about 30 degrees.
  - A coping along the top that follows the flare.

### 4. Approach — the ends of the bridge, the lamps and the planters

- **Steps** — two stone steps down at the front end and two at the back end
  - Treads that slightly overhang the risers.
  - Low cheek walls on both sides of each flight.
- **Lamp posts** — two chunky lamp posts standing on the parapet coping, one near each end, clear of the planters
  - A rounded lantern with warm glowing glass set in a dark metal frame.
  - A chunky iron bracket and a rounded finial on top.
- **Planters** — two wooden flower boxes on the parapet coping, one on each side, in the middle span between the lamp posts
  - At least 12 lavender flowers in dense greenery in each box.
  - Two wooden brackets under each box.

### 5. River — the water and its shores

- **Water** — a chunky slab of semi-transparent resin-like teal water filling the channel, its surface clearly below the grass tops, its rounded edges meeting both banks with no gap; slightly less rough than everything else, still no texture, with a teal river bed and small pebbles showing through
  - Three or four chunky rounded ripple bars in the water near the arch.
  - A small wooden rowing boat floating in it, with two chunky oars laid across it.
- **Banks** — grass that slopes gently down to the water on both sides
  - A few rounded boulders set into the edge of each bank.
  - Two or three clumps of reeds and cattails.
- **Landing** — a small stone path from the steps down to the water, with a tiny plank landing
  - Flat rounded stepping stones set into the bank.
  - Two chunky mooring posts at the landing.

Under the surface, six chunky toy koi cruise along their own lanes (see Motion).

## Motion — the river fish

The only moving things in the scene are the fish; everything else stays still so the shadow map stays static.

- **Module.** Keep the fish in `src/scenes/stone-bridge-fish.js`, exporting `createFishSchool({ scene, mat })` which returns `{ update(now), group }`. Give it its own seeded RNG (`createRng(20270105)`) so the fish never disturb the layout of the rest of the scene. `stone-bridge.js` creates it beside the water slab and calls `update(now)` from the render loop's `onFrame(now)` hook.
- **Water and bed.** Water is a chunky slab of `MeshStandardMaterial` with color `0x4fb6bb`, roughness about 0.24, metalness 0.02, `transparent: true`, `opacity` about 0.32 and `depthWrite: false` so the bed and fish show through. The bed slab (top at y = 0.90) is teal (`0x4f9a9c`); scatter 12–16 small rounded pebbles on the bed with a separate seed (instanced, no shadows). Water top sits at y = 1.30, grass tops above it.
- **Fish shape — must read as a fish at a glance.** Each fish is a small group facing +X and built from custom chunky geometry, not boxes:
  - Body: a lofted teardrop along +X, about 0.70 long, half-height 0.11, half-width 0.085 (10 radial sides, 14 rings): round full nose, widest girth at about 55% of the length, then tapering smoothly to a slim tail root. Low-poly smooth normals, matte finish (roughness about 0.58).
  - Tail stalk (peduncle): a body-coloured ellipsoid of half-extents about (0.085, 0.050, 0.038) centred near (-0.30, 0.004, 0) so the tapered body flows into a rounded tail base and never pinches to a point.
  - Tail: small and slim so it reads as a light fin rather than a chunky plastic slab. A forked fan in the vertical XY plane, its narrow root reaching forward to about x = +0.075 so it sits inside the peduncle, two rounded lobes reaching only about x = -0.155 and y = ±0.082 with a V-notch at about (−0.095, 0), extruded to a thin ~0.017 sheet with small bevels and a matte finish (fin roughness about 0.82). It hangs on a pivot just behind the peduncle (about x = -0.372, y = 0.004) so it grows out of the stalk and swings without any visible gap.
  - Dorsal fin: a rounded fin leaning back over the middle of the back, base about 0.24 long, height about 0.075, same thin matte beveled-sheet look.
  - Pectoral fins: one small rounded side fin per flank just behind the head, splayed back and outward, tilted about 1.15 rad around X so it reads from above.
  - Eyes: two small dark glossy spheres (radius 0.026) on the sides of the head, slightly proud of the body, roughness about 0.3.
  - Six body tints with a lighter fin tint: orange `0xf47a2f`, gold `0xf5b93a`, cream `0xfbf3e3`, coral `0xe84f3d`, slate `0x4f76a3`, amber `0xee8440`. Vary each fish's overall scale by about 0.90–1.04 from the seeded RNG.
- **Lanes.** Each fish cruises on its own horizontal ellipse in the river: `x = cx + rx * cos(theta)`, `z = cz + rz * sin(theta)`, with `theta` advancing at a constant signed angular speed. Keep every lane inside |x| ≤ 1.1 and |z| ≤ 6.3 and the body centers at y = 1.06–1.09, so fish, fins and tail stay under the water surface (1.30) and above the bed (0.90), clear of banks and bridge foundation. Suggested lanes:

  | # | cx | cz | rx | rz | y | surface speed | dir | phase |
  |---|---|---|---|---|---|---|---|---|
  | 1 | -0.42 | 2.10 | 0.55 | 2.40 | 1.06 | 0.52 | 1 | 0.3 |
  | 2 | 0.48 | -1.60 | 0.42 | 2.80 | 1.09 | 0.46 | -1 | 2.1 |
  | 3 | 0.05 | 4.40 | 0.62 | 1.90 | 1.07 | 0.58 | 1 | 4.2 |
  | 4 | -0.35 | -4.20 | 0.52 | 2.00 | 1.09 | 0.55 | 1 | 1.2 |
  | 5 | 0.35 | 0.20 | 0.38 | 1.15 | 1.06 | 0.72 | -1 | 5.0 |
  | 6 | -0.05 | 1.00 | 0.74 | 1.35 | 1.08 | 0.60 | 1 | 3.3 |

  Angular speed = surface speed / ((rx + rz) / 2).
- **Animation.** Position from the ellipse; heading from the tangent (`rotation.y = atan2(-vz, vx)` plus a small body sway of ±0.06 rad); a gentle vertical bob of about ±0.018 at a different rate per fish; tail pivot swings about ±0.44 rad at 4.6 + surface speed × 3.2 rad/s, phase-offset per fish. All motion is a pure function of elapsed time in seconds, so there is no integration drift.
- **Shadows.** Fish set `castShadow = false` (receive shadows is fine); they are under water and must never invalidate the static shadow map. Do not refresh the shadow map per frame.
- **Reduced motion.** When `window.matchMedia('(prefers-reduced-motion: reduce)').matches` or the page URL carries `?motion=0`, call only the initial pose (`update(0)`) and skip per-frame updates; the fish hold still and everything else renders unchanged.

## Surroundings

About 8 rounded trees of different sizes at the back and the two sides, some of them in pink blossom. A low white picket fence along the front edge of the island, with a gap where a short stone path crosses it. Many small lavender bushes, grass tufts, flowers, a few rocks and a small wooden watering tub on the front bank. Around 8 tiny chunky dragonflies hover above the water without moving.

## Colors

Warm cream and dove-grey stone in four shades, warm brown wood, light fresh green grass, white trim, teal water, small touches of lavender and raspberry red on the boat and the planters. Saturated but gentle.

## Evening mode

A button labeled "Evening" smoothly changes the scene in about one second: dusky violet background, the same lights but weaker and cooler, the two lanterns glowing strongly and spilling warm light onto the deck, the parapets and the water, the oculus rims catching a warm edge. Everything stays readable, not black. Refresh the shadows when the switch completes. The button then says "Day" and switching back reverses the change.

## Camera and interface

Rotate and zoom with mouse or touch, with smooth damping. Clamp the polar angle and zoom distance so the camera never goes under the ground and never dips below the water surface. Small title "Little Stone Bridge" in the top left, in a rounded friendly font. No emoji, no instructions, no large info cards.

At the bottom, five buttons: Arch, Deck, Stonework, Approach, River. Clicking one flies the camera there in about one second and shows a second row above with its 3 elements. Clicking an element shows a third row with its 2 details. Every button on every level moves the camera closer to that exact thing and keeps it visible above the buttons, centered in the clear area above the interface. Esc returns to the full view.

## Check before you finish

Go through the positions and sizes of the parts and fix these typical mistakes:

- the arch is a real hole through both spandrel walls: no cobble, masonry block or wing wall may cross it, and no voussoir may plug it
- the water sits inside the channel and below the grass tops, never spilling over a bank and never floating
- the deck rests on the spandrel walls and the abutments, the parapets rest on the deck, the coping on the parapets, the newel posts, lamp posts and planters on the coping; nothing floats, nothing is detached
- the steps reach the ground at both ends and touch the deck, and the wing walls meet the banks with no gap and no overlap
- the boat floats on the water surface and does not cut into a bank or the arch
- the fish swim entirely under the water surface and above the bed, never poking through the surface, a bank or the bridge foundation, and their tails never poke out of the water
- the water is translucent enough that the bed pebbles and fish colours read clearly from the full view and from the River / Water close-up, yet still reads as teal water; every fish clearly reads as a fish from the side and from above (tapered body, forked tail, dorsal and side fins, visible eyes), faces its direction of travel, wags its forked tail, and nothing jitters or flips when a fish passes under the arch or the boat
- fish cast no shadows and the shadow map is not refreshed per frame
- with `prefers-reduced-motion` or `?motion=0` the fish hold a still pose and the rest of the page renders unchanged
- voussoirs, ashlar blocks, cobbles and boulders sit on their surfaces and never z-fight or poke through each other
- the picket fence shadow on the grass has soft edges and no multiple outlines
- the whole island is visible when the page opens, on desktop and on portrait phones

Render and inspect five views before delivering: the default desktop view, evening mode, a level-3 detail close-up (Arch / Arch ring / Voussoirs), the River / Water close-up with the koi, and a portrait phone view. Check each one against the list above and fix anything that fails.
