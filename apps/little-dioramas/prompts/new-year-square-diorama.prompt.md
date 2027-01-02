# Little New Year Square — 3D toy diorama brief

Build a 3D toy-diorama New Year's Eve square in three.js as the `pages/new-year.html` scene page of `apps/little-dioramas` (three.js 0.188 loaded from the repository's local `node_modules` via an import map; markup in `pages/new-year.html`, scene modelling in `src/scenes/new-year-square.js`, shared runtime in `src/runtime/*.js` and `src/styles/diorama.css`). It should look like a polished CGI render of a handmade toy diorama photographed in a soft studio at dusk: slightly blocky, every edge softly rounded, smooth matte colors, no textures, very soft light. Cozy, celebratory, storybook mood — a tiny snowy town square waiting for midnight, with chunky toy fireworks blooming in the sky.

## Hard constraints

- Scene page `pages/new-year.html` plus its module `src/scenes/new-year-square.js`; three.js 0.188 from the repository's local `node_modules` via import map; build on the shared stage, rounded-box builders, shadow-light rig, mode toggle, navigation and render loop in `src/runtime/`; no placeholders, nothing left out.
- Island is a thick square snow slab with strongly rounded corners, also when seen from above; about 1.6 times as wide as the clock tower is tall. Under the snow is a slightly smaller layer of warm brown soil. A small rounded frozen pond is set into one corner of the island, flush with the snow.
- The square is well filled, with no big empty areas. The clock tower stands at the back center, the ice rink in the middle, the cottages along the back and sides, and the launch tubes along the front right.
- Default view: front right, slightly from above, narrow field of view (about 26 degrees) so it feels like a miniature. The front of the clock tower, the rink and the sky above the town are visible. The whole island, including the trees and the fireworks, fits in the frame with free space around it, on desktop and on portrait phones.
- Lighting: 5 dusk directional lights + 6 sky directional lights, all casting shadows; whole dusk ~3.5, whole sky ~2, dusk at most twice as strong as the whole sky together; `PCFShadowMap` with a large radius; ACES filmic tone mapping; shadows refreshed only on the Dusk/Midnight switch.
- Counts: 4 cottages, about 8 trees, 4 lantern posts, 3 firework launch tubes, 12 clock hour dots, 18 fireworks filling the sky at rest.
- Reuse geometries and materials, and use instancing for snow tiles, ashlar blocks, roof tiles, balusters, tree blocks and firework petals so it runs smoothly.

## Style

Everything looks like it comes from one set of soft, rounded toy blocks. No sharp cones, no perfect spheres, no thin flat planes. The clock tower is built from chunky blocky stones, never from a smooth cylinder. Fireworks are made of chunky rounded petals and beads, never thin lines, sparks or particle streaks. String lights, railings, wreaths and car wheels are chunky rounded pieces, never thin bars or wires. Trees, snow drifts and gifts are chunky rounded blocks too. Give repeated pieces tiny differences in size, angle and shade so they feel handmade.

## Composition

The background is a soft dusky lilac that blends into the floor with no visible horizon. The island casts a soft shadow on that floor. Fireworks sit clearly above the rooftops and inside the frame, never cropped at the top edge.

On portrait phones, increase the camera distance or widen the FOV until the whole island, the tower and the fireworks fit with clear margin on all four sides; never crop the island, the tower or the bursts. Keep the fog far plane well beyond the farthest camera distance so the model is never washed out by fog on narrow screens. The button rows wrap or scale down on narrow screens and never cover the square or the tower.

Trees and cottages never block the view of the clock face, the rink or the fireworks.

## Light — THE MOST IMPORTANT PART

Do not use a single sun. One light always gives hard shadows. Imagine a huge softbox and a bright sky dome above the model:

- Dusk: 5 directional lights placed close together, like points on a large round disc, at the front left and fairly high, so the front of the clock tower, the snow and the rink are fully lit. Each casts its own shadow. Together they act as one big warm dusk light.
- Sky: 6 weak, slightly cool directional lights spread around a dome, one of them almost straight above. They cast shadows too. They create gentle darkening under the roofs, inside the belfry arches, under the trees and along the back of the square.
- Only a little light without shadows. The dusk is at most twice as strong as the whole sky together.
- Blur every shadow. `PCFSoftShadowMap` ignores the blur radius, so use `PCFShadowMap` with a larger radius. The separate outlines must melt into one smooth gradient: clearer where an object touches the snow, softer further away.
- Shadows are light and slightly cool, never black. The picture is bright, wintry and pastel, never dark or muddy. Even at Midnight everything stays readable.
- Current three.js needs quite high light values: start with about 3.5 for the whole dusk and 2 for the whole sky, then divide each between its lights.
- Use filmic tone mapping so the highlights are never burnt out.
- Give the lanterns, the cottage windows and the fireworks a few small warm point lights that spill onto the snow, the rink and the tower face without washing out the soft shadows.
- Nothing moves except the fireworks and the countdown digits, so calculate the shadows once and refresh them only when switching between Dusk and Midnight.
- No fake dark circles under objects.

## The square — 5-3-2 detail rule

The square has 5 parts. Each part has 3 elements. Each element has 2 details. Model all 15 elements and all 30 details for real. These same 3 elements and 2 details also drive the three camera navigation levels, so keep the groups exactly as listed.

### 1. Clock tower — the centerpiece, counting down to midnight

- **Tower body**
  - Coursed cream stone blocks in 4 warm shades, varied widths, joints staggered so no two rows line up, with larger alternating corner quoins.
  - A chunky stone plinth with two rounded steps up to the front door, and a rounded wooden door with a small brass knob.
- **Clock face**
  - A large circular cream dial on the front face, with 12 chunky dark hour dots and two thick rounded hands pointing to midnight.
  - A chunky stone ring around the dial, with a small round boss at the top and a tiny cream keystone below.
- **Belfry and roof**
  - Four round-topped openings in the upper stage, each holding a small chunky bronze bell.
  - A stepped, softly rounded hipped roof of dark slate blocks, topped with a short rounded flagpole and a small raspberry pennant.

### 2. Square — the snowy ground, the ice rink and the lights

- **Snowy paving**
  - Chunky rounded snow tiles in 3 pale shades, 9 rows across the square, with tiny differences in size, angle and shade; a worn pale path from the tower steps to the rink.
  - Rounded kerb stones along the square edges, standing slightly taller than the snow, with small rounded snow drifts banked against them.
- **Ice rink**
  - A rounded rectangular slab of pale blue ice set slightly below the snow, with a few chunky rounded skate-mark bars on its surface.
  - A low rim of rounded snow banks around the ice, and two small wooden benches on the near edge.
- **String lights**
  - Three sagging strands of chunky rounded beads strung between the tower and the lantern posts, with warm glowing rounded bulbs every few beads.
  - A chunky wooden post at each end of each strand, fitted with a small rounded cap.

### 3. Fireworks — chunky toy bursts in the night sky

- **Launch tubes**
  - 3 chunky rounded tubes on the front right bank, tilted slightly outward, in cream and raspberry bands.
  - A small rounded cap beside each tube and a wide rounded wooden base under all three.
- **Bursts**
  - 18 rounded star-shaped bursts of varied sizes filling the sky above the rooftops, staggered in height and depth, each made of 12 to 16 chunky rounded petals radiating from a soft round core, in warm gold, pink and lavender.
  - Every petal differs slightly in size, angle and shade, and a small round bead sits at the tip of each petal.
- **Sparkles**
  - A few chunky rounded diamond beads drifting below each burst, in matching pastel shades.
  - A faint chunky ring of rounded beads around each burst, like a soft halo.

### 4. Town — the cottages, the trees and the little red car

- **Cottages**
  - 4 chunky rounded cottages along the back and sides, cream and pale-blue walls, with thick softly rounded snow-covered roofs.
  - A warm glowing rounded square window and a chunky rounded wooden door on each cottage, with a small snow ledge under each window.
- **Trees**
  - About 8 rounded snowy evergreens of different sizes, built from stacked chunky rounded blocks rather than cones, in deep sage green.
  - A soft white snow cap on each tier and 2 or 3 tiny warm glow beads hanging on the lower branches.
- **Little red car**
  - A chunky rounded toy red car parked beside the rink, with a softly rounded body, a rounded cabin and four thick rounded wheels.
  - Two small rounded headlights glowing warmly, and a tiny ribboned gift box on the roof.

### 5. New Year details — lanterns, countdown and greenery

- **Countdown board**
  - A chunky rounded wooden sign beside the tower steps, showing "2027" in raised cream blocks and a fixed "00:00" midnight readout, independent of the system clock.
  - Two thick rounded wooden legs and a small snow cap along the top edge of the sign.
- **Lantern posts**
  - 4 chunky wooden posts at the corners of the square, each holding a rounded paper lantern with warm glowing glass.
  - A small stepped cap on each post and a rounded tassel block hanging under each lantern.
- **Wreath and gifts**
  - A chunky round green wreath with 3 raspberry berries on the tower door.
  - 3 small ribboned gift boxes in cream, raspberry and lavender beside the tower steps.

## Surroundings

A low white picket fence along the front edge of the island, with a gap directly opposite the clock tower. Seven long, gently sloped chunky rounded stone steps rise from the ground up to the island rim in front of that gap, with thin snow caps on each tread and two flat cream pavers joining the top step to the worn central path across the square. Many small snowy bushes, rounded snow rocks, a few clumps of reeds at the frozen pond, and a small wooden sled leaning against one cottage. Around 8 tiny chunky snowflakes hang motionless above the square. Trees and cottages never block the view of the clock face, the rink or the fireworks.

## Colors

Warm cream and dove-grey stone in four shades, pale snow white and icy blue, warm brown wood, deep sage green trees, raspberry red on the car, pennant and gifts, warm gold lantern and window glow, and small touches of lavender and pink in the fireworks. Saturated but gentle, never neon or muddy.

## Midnight mode

A button labeled "Midnight" smoothly changes the scene in about one second: dusky violet background, the same lights but weaker and cooler, the lanterns, cottage windows, string lights and fireworks glowing strongly and spilling warm light onto the snow, the rink and the clock face, the clock ring and roof edges catching a warm rim. Everything stays readable, not black. Refresh the shadows when the switch completes. The button then says "Dusk" and switching back reverses the change.

## Interaction

Click anywhere in the open night sky to add one more chunky firework burst there, clear of the UI and inside the frame. Press Space to launch five bursts at once. Nothing else moves: the snowflakes, car and trees stay still.

Small title "Little New Year Square" in the top left, in a rounded friendly font. No emoji, no instructions, no large info cards. Rotate and zoom with mouse or touch, with smooth damping. Clamp the polar angle and zoom distance so the camera never goes under the ground and never dips below the ice surface.

At the bottom, five buttons: Clock tower, Square, Fireworks, Town, New Year details. Clicking one flies the camera there in about one second and shows a second row above with its 3 elements. Clicking an element shows a third row with its 2 details. Every button on every level moves the camera closer to that exact thing and keeps it visible above the buttons, centered in the clear area above the interface. Esc returns to the full view.

## Check before you finish

Go through the positions and sizes of the parts and fix these typical mistakes:

- the belfry openings are real openings through the upper stage, and the clock face is a solid raised dial on the front, never floating or sunk into the stone
- the ice rink sits slightly below the snow and meets its snow rim with no gap, never spilling over the square and never floating
- the tower rests on the snow, the roof rests on the belfry, the lantern posts and countdown board rest on the square, and the string lights attach to real posts; nothing floats, nothing is detached
- the cottages and trees stay clear of the clock face, the rink and the firework bursts, and no roof or branch cuts through a string light strand
- all firework bursts sit above the rooftops and inside the frame, never clipping a tree, a cottage or the top edge of the screen
- snow tiles, ashlar blocks, roof blocks, petals and wheels sit on their surfaces and never z-fight or poke through each other
- the picket fence shadow on the snow has soft edges and no multiple outlines
- the whole island is visible when the page opens, on desktop and on portrait phones

Render and inspect four views before delivering: the default desktop view, Midnight mode, a level-3 detail close-up (Clock tower / Clock face / Hands and hour dots), and a portrait phone view. Check each one against the list above and fix anything that fails.
