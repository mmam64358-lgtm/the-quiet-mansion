# The Quiet Mansion

**The ghost sees, but cannot hear.** A fantasy stealth game for the browser (Phaser 3 + Vite).

You are a thief sneaking into a haunted manor to steal the **Moonheart Crystal** and escape.
The ghosts are deaf: you can sprint, smash vases and never be heard. But they see everything inside
their cone of vision, so light, shadow and furniture are your only protection.

## Play

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

## Controls

| Key | Action |
| --- | --- |
| WASD / Arrows | Move |
| Shift | Sprint (silent anyway: ghosts cannot hear) |
| E | Switch a lamp, hide in a wardrobe (E again to leave), smash a vase, take the crystal |
| R | Restart from the last checkpoint |
| M / Esc | Mute / pause |

## Rules of the mansion

- The yellow cone is the ghost's sight. It is blocked by walls, bookcases, wardrobes, pillars and the fireplace.
- You are only seen if you are inside the cone **and** lit by a lamp, the fire, the crystal or a doorway, **or** very close to it.
- Switch lamps off to make dark corridors. But a lamp switching on or off in the ghost's line of sight makes it come and look.
- Stand still in its gaze and a bar fills; when it is full the ghost chases you. Break line of sight or hide in a wardrobe to lose it.
- Taking the crystal wakes the mansion: every lamp lights, ghosts are faster and see farther. Go back down and out of the front door.
- **Ending 1:** escape with the crystal. **Ending 2:** get caught and return to your last checkpoint.

## Project layout

```
src/config.js            all tunable numbers (speeds, ranges, light radii)
src/levels/floors.js     both floors: rooms, doors, furniture, ghosts, hints
src/systems/Level.js     walls, line of sight, ray casting, path finding (pure logic)
src/entities/GhostBrain.js   ghost AI (no sound input exists at all)
src/entities/Ghost.js    ghost visuals: sprite, vision cone, suspicion bar
src/systems/Lighting.js  darkness + light polygons that stop at walls
src/systems/Art.js       every texture and floor is drawn by code
src/systems/AudioFX.js   recorded and synthesised sounds
src/scenes/              Boot, Menu, Game, End
tools/validate.mjs       npm run validate: checks level data and ghost AI
```

## Competition notes
Competition notes
Credits: house furniture and window from the free "Main Character's Home" pack by CraftPix.net; engine: Phaser 3.
Menu backgrounds: from Pinterest.
Sounds: from Pixabay (https://pixabay.com).
Ghost image: from Pinterest.
Character: made by hand.
Code written with the help of an AI assistant (allowed by the rules).
Theme: fantasy (haunted manor, spectral guardians, a magic crystal).
Playtime: about 4 minutes for a first run
