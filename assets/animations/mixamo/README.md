# Mixamo animation sources

Clips downloaded from mixamo.com (user session) and converted FBX -> GLB with
`tools/fbx2glb.html` (three.js FBXLoader + GLTFExporter, no external binaries).

| File | Mixamo animation | Skin | Bones | Notes |
|---|---|---|---:|---|
| `Walking.fbx` / `Walking.glb` | Walking (In Place) | Without Skin | 65 | Clip name `mixamo.com`; retarget with `retargetMixamoClips` |

The game's locomotion donor (`character.glb`) already ships Idle/Run/Walk, so
these clips are extra sources for future retargeting, not loaded at runtime yet.
