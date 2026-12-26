# Movement & Animation Review

## 2026-12-26 (Pass 2) — v0.12.265 (`c28a569`)

> **Review method:** Live browser playtest of `https://01092420868a-lang.github.io/cage-mma/` — one full Kickboxing fight (3-round ring rules, completed 2R 0:34 via 3-knockdown TKO) and one full MMA fight (3-round octagon rules, completed 3R 1:30 via Unanimous Decision) — cross-checked with kinematic and code analysis of `origin/main` (`v0.12.265`, `c28a569`). Note: no version string is shown in the live UI.

---

### Kickboxing

#### 1. [OPEN] New Mocap Stances (`src/mocap.js`) Are Over-Bladed / Low-Guard and Break Kick Hip Rotation

- **What you saw:**
  - The new `스탠스` menu (`기본` / `복싱` / `킥복싱` / `MMA`) updates stances cleanly and 75% of CPU opponents randomly spawn in one of the three mocap stances (`src/game.js`, line 55).
  - Measured directly from `GSTANCE` (`src/mocap.js`):
    - **Kickboxing (`kick`)**: stands **`53.2°` sideways** (`py = 0.928 rad`), narrow (`19.3 cm` width) and overly long (`59.5 cm` front-to-back), leaning slightly backward (`pitch = -0.3°`), with the lead glove at chest level (`y = 1.41 m` vs. head `1.65 m`).
    - **Boxing (`boxing`)**: drops both gloves to sternum level (`gy = -0.021 / -0.026`, `y = 1.36 m` vs. head `1.61 m` — 25 cm below head center, despite DEVLOG describing a chin-high guard).
    - **MMA (`mma`)**: stands on a **`6.8 cm` tightrope** (`fLead.x = 0.009 m`, `fRear.x = 0.059 m`), **`72.9°` sideways** (`py = 1.272 rad`), with `ph = 1.014 m` (higher than `STAND_H = 0.99 m`) and lead hand down at `1.36 m` (33 cm below head `1.69 m`).
  - Worse, because kick pelvis rotation adds `pivot` directly onto `-ls * gpy`, throwing kicks from `kick` or `mma` stance breaks hip alignment: a rear head kick (`rhead`, `pivot = +1.6`) only opens the pelvis to **`+38°` (`kick`) / `+19°` (`mma`)** instead of `+69°`, while a lead high kick or switch kick (`lhead`/`swk`, `pivot = -1.15`) over-rotates the pelvis to **`-119°` (`kick`) / `-139°` (`mma`)**, turning the fighter's back toward the opponent.
- **Why it is wrong:**
  - Real K-1/Glory kickboxers stand **more square** (~20°–30° bladed, ~30–35 cm width) with hands high near the temples/cheeks so they can check low kicks and fire both legs symmetrically. A 53°–73° sideways karate/taekwondo stance leaves the lead leg uncheckable and prevents rear kicks from turning the hip over while twisting lead kicks past 120°.
- **Likely cause:**
  - `src/mocap.js` — `GSTANCE` (lines 55–61) derives `kick` from Mixamo karate/TKD windup clips (`Kicking_1`, `Kicking_3`, `Roundhouse_Kick` frame 0), `mma` from `Fighting_Idle` (a 73° bladed, 6.8 cm-wide idle), and `boxing` from raw chest-level Mixamo hand heights without clamping guard height or blading angle.
  - `src/fighter.js` — `Fighter.buildStand()` (line 876) computes `qYaw(yaw - ls * gpy + pivot, P.pq)` instead of blending `gpy` back toward a neutral kick baseline when `kick` is active, and lines 921–922 still hardcode fixed foot/knee angles regardless of `GS`.
- **Suggested fix:**
  - Clamp/re-author mocap stance parameters in `GSTANCE`: keep `kick` squarer (`py ≈ 0.25–0.38`, `footWidth ≥ 0.28 m`, hands `gy ≥ 0.10`), lift `boxing` hands to cheek/chin height (`gy ≈ 0.10–0.14`), and widen `mma` (`footWidth ≥ 0.26 m`, `py ≤ 0.50`, `ph ≤ 0.97`).
  - In `Fighter.buildStand()` (line 876), lerp `gpy` toward `0.4` by `Math.min(1, kick.kr)` during kicks so every stance turns the hips to the proper target angle on both lead and rear kicks.

#### 2. [OPEN] Kickboxing Specials & Knees: Flying Knee Double-Lifts Takeoff Foot, Back Spin Kick Inverts Knee/Toe Poles, and Spinning Strikes Skate Flat on the Mat

- **What you saw:**
  - **Flying Knee (`fknee`)**: the lead/takeoff leg's foot gets lifted twice (`+0.34 m` and then `+0.44 m` again = `+0.78 m` total on top of `0.105 m`), jamming the takeoff foot straight up under the hip (`0.885 m`).
  - **Standing Knees (`rknee`) & Flying Knees (`fknee`)**: both arms unconditionally reach forward `0.34 m` and pull down as if holding a Thai clinch collar-tie in empty air (even though Kickboxing mode has no clinch). In the live browser test, triggering knees (`ArrowDown + L`) and oblique kicks (`ArrowDown + K`) also visibly makes P1 duck/hunch down first because `ArrowDown` is simultaneously RS head-duck.
  - **Back Spin Kick (`bsk`) & Spinning Back Fist (`sbf`)**: `bsk` bends the kicking knee and points toes upward/forward rather than driving the heel back with knee and toes pointing down; both `sbf` and `bsk` skate both feet rigidly flat on the floor (`y = 0.07 m`) through the full spin without lifting or stepping.
- **Why it is wrong:**
  - On a real flying knee, the takeoff leg trails cleanly behind/underneath rather than collapsing into the pelvis, and an open-space kickboxing knee keeps one hand guarding the chin while the other swings back for hip drive (not grabbing invisible air). On a spinning back kick, the kicking knee and toes must point down so the heel drives straight into the solar plexus. On a spinning backfist, the rear foot lifts and steps around rather than skating 360° flat across the canvas.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.buildStand()` (line 920): `if (st && st.hj && st.d.fly)` was written for Superman Punch (`sman`), omits `st.d.limb === 'h'`, and therefore also runs on `fknee`, stacking on top of line 960 (`if (kick.hj)`) for the lead/takeoff leg.
  - `src/fighter.js` — `Fighter.strikePose()` (lines 1136–1140) always pulls both hands forward (`fw * .34`) on `d.path === 'knee'` regardless of range or mode.
  - `src/fighter.js` — `Fighter.strikePose()` (lines 1282 and 1299) uses `yaw` instead of `ky` (`yaw + PI`) for `P.kp[i]` and `P.td[i]` on `d.path === 'back'`, and `updateStand()` (lines 253–254) orbits both `L.p` and `R.p` flat on `y = .07` with `t = 1`.
- **Suggested fix:**
  - Guard line 920 with `st.d.limb === 'h'` so only Superman Punch runs that block.
  - For `d.path === 'knee'` in open space (`dist > 0.95` or `this.g.cfg.kb`), keep the opposite hand on a high facial guard and swing the kicking-side arm back/down for balance rather than grabbing empty air; also decay `this.lean.y` immediately when an `obliq`/`rknee` starts so the torso stays tall.
  - In `strikePose()` (lines 1282, 1299), split `'back'` from `'front'` so `bsk` sets `P.kp[i]` downward (`flDir(ky, s * .15, -1, .2)`) and `P.td[i]` downward (`flDir(ky, 0, -1, -.25)`). Lift the rear foot in a step arc during `sbf`.

#### 3. [OPEN] K-1 Knockdown Count & Stand-Up: Attacker Moonwalks Backward With Zero Velocity While Downed Fighter Levitates & Can Flip Torso

- **What you saw:**
  - During the K-1 knockdown count (observed across 3 knockdowns in the live Kickboxing match), the standing attacker backs away to 2 m with feet dragging/crossing behind like a moonwalk rather than taking clean backsteps.
  - When recovering before the 8-count, the downed fighter rises straight off the canvas into a floating standing guard without ever posting a hand on the mat while both feet slide straight across the floor. If the ragdoll landed facing away or sideways (~150°–180° yaw difference), linear joint blending collapses shoulder width from `38.0 cm` to `3.4 cm` and hip width from `19.0 cm` to `3.7 cm`, flipping the torso mesh 180° inside-out. (Live test also showed a bent shin briefly clipping into the canvas on knockdown #2.)
- **Why it is wrong:**
  - In real K-1 kickboxing, the standing fighter backpedals cleanly with normal footwork to a neutral corner, and the downed fighter rolls onto a hip/knee, plants a hand and foot on the canvas to push up, and steps under their hips before resetting their guard.
- **Likely cause:**
  - `src/game.js` — `Game.kbTick()` (line 168) translates `a.pos` directly (`a.pos.x += dx/d * 1.4 * dt`) while `canAct()` is `false` (so `a.vel` decays to `0` in `updateStand()`). With `spd < 0.3`, `Fighter.updateFeet()` (`src/fighter.js`, lines 756–765) uses zero velocity lead, raises the step threshold from `0.13` to `0.20`, and disables directional foot selection.
  - `src/fighter.js` — `Fighter.finalize()` (lines 1469–1486) linearly interpolates all 18 world joint positions during `jb.rise` (`const st = !rise ? ... : null` disables foot stepping; `refit()` only repairs limbs, never torso/shoulder/hip rigid frames).
- **Suggested fix:**
  - In `Game.kbTick()` (line 168), drive the backing-away fighter via `a.vel` (e.g., smoothly setting `a.vel.set(dx / d * 1.4, 0, dz / d * 1.4)` before `updateStand` integrates `pos` and `updateFeet`), so real walking steps and bobbing play while backing to a neutral spot.
  - In `Fighter.finalize()` (`jb`), blend pelvis/chest/head via quaternion `slerp` + rigid `DIM` offsets so shoulder/hip widths never collapse, and add a mat-posting hand + stepped foot waypoint to `jb.rise`.

#### 4. [OPEN] Ring Ropes Feel Rigid, Fading Corner Pads Write Depth Over Fighters, and Shoulder Camera Pinches Against the Ropes

- **What you saw:**
  - In the live Kickboxing ring fight, fighters backed into the ropes visibly grazed/overlapped the ropes with little visible localized rope give.
  - When the camera swings near a ring corner, the large colored turnbuckle pad fades semi-transparently while still writing to the depth buffer, clipping/erasing transparent geometry and sorting artifacts behind it until opacity drops below `0.04`.
  - In the default 1P `shoulder` camera, backing up near the ring ropes pins the camera only ~`1.55 m` behind P1's back at `y = 2.2 m` without elevating or tilting down, letting P1's own torso/head block the opponent.
- **Why it is wrong:**
  - Real boxing/kickboxing ring ropes flex per-strand at the exact contact height (e.g., upper 2 ropes bulge when a fighter's shoulders hit them while the bottom rope stays straight, and vertical rope spacers sag with the ropes). And the 1P camera should elevate when constrained by the ring edge just as Broadcast mode already does.
- **Likely cause:**
  - `src/arena.js` — `Octagon.ropeTick()` / `ropeSet()` (lines 100–120) drive all 4 ropes from one single `P.sx` scalar and `P.ties` (line 107) moves spacer ties in Z without matching the `-Math.abs(s) * .25` vertical sag (line 103).
  - `src/arena.js` — `Octagon.update()` (line 237) sets `q.m.depthWrite = q.o > .98` on the post cylinder, **omitting `q.extra.depthWrite = q.o > .98`** on the corner turnbuckle pad material (`pm`, line 86).
  - `src/camera.js` — `CamRig.update()` (lines 74–78) clamps `tp` to `arenaClamp(_c4, -1.2)`, but only applies the wall-clamp camera elevation/tilt adjustment when `mode === 'broadcast' || !f`, skipping `shoulder` mode.
- **Suggested fix:**
  - Add `q.extra.depthWrite = q.o > .98` on `src/arena.js` line 237.
  - Track per-rope deflection `sx[k]` by joint height band in `ropeTick()` and adjust `P.ties` vertical position with rope sag.
  - Apply a proportional elevation + slight lateral offset in `CamRig.update()` (lines 77–78) when `mode === 'shoulder'` is compressed by `arenaClamp`, keeping the opponent clear of P1's silhouette.

#### 5. [OPEN] Kickboxing HUD Displays `LT 레슬링`, Hides All 7 Kickboxing Specials, and Uppercut Combos Still Snap

- **What you saw:**
  - Observed directly in the live Kickboxing match: the bottom-left context HUD (`#ctx0`) still displays **`LT 레슬링`** even though wrestling does not exist in Kickboxing, and holding `Shift` (`LT`) never updates `#ctx0` to display the 7 Kickboxing specials (`슈퍼맨 펀치`, `오버핸드`, `스피닝 백 피스트`, `스위치 킥`, `백 스핀 킥`, `뒷발 팁킥`, `플라잉 니`).
  - In punch combos (`J → I → U+J` / `O+J`), uppercuts still show a noticeable hand/elbow snap (`0.140` on lead uppercut in `v0.12.265`, up from `0.134` after adding hip/foot pivot) as the arm transitions from tight guard/retraction into the steep upward arc.
- **Why it is wrong:**
  - Kickboxing players cannot discover or verify their 7 mode-exclusive specials from the live HUD and are misled by a dead `LT 레슬링` hint; combo transitions into uppercuts should flow smoothly from the shoulder/hip drop rather than snapping at the elbow.
- **Likely cause:**
  - `src/game.js` — `Game.ctxFor()` (lines 552 and 562): line 552 checks `if (lt && !this.cfg.kb)` with no `else if (lt && this.cfg.kb)` branch, and line 562 unconditionally pushes `['LT', '레슬링']` instead of `['LT', '특수기']` when `this.cfg.kb` is true.
  - `src/fighter.js` — `Fighter.strikePose()` (lines 1029, 1037) combines a steep low control point `C` (`y = 1.0`) with an `AL * 0.85..1.0` radial clamp and `wl = Infinity`, producing high wrist/elbow acceleration on uppercuts when chained with hip `pivot`.
- **Suggested fix:**
  - In `Game.ctxFor()` (lines 552–562), add an `if (lt && this.cfg.kb)` branch showing `X: 슈퍼맨 펀치`, `Y: 오버핸드 / RS↓ 스피닝 백 피스트`, `A: 스위치 킥 / RS↓ 백 스핀 킥`, `B: 뒷발 팁킥 / RS↓ 플라잉 니`, and change the `LT` mod label to `'특수기'` when `this.cfg.kb` is true.
  - Smooth uppercut onset by lowering `C` slightly forward (`z = 0.35`, `y = 1.08`) and ramping the elbow pole smoothly over `e / 0.55` (or extending `inD` slightly when chaining into `upp`).

---

### MMA

#### 1. [OPEN] Ground-and-Pound: Elbows Strike With the Fist (Elbow 33–36 cm Away), Zero Wind-Up/Torque, and Back GnP Punches the Back of the Skull

- **What you saw:**
  - Ground-and-pound punches and elbows in `GUARD`, `HALF`, `SIDE`, `MOUNT`, and `BACK` have no cocking/wind-up and no torso rotation; the arm moves straight out from its resting grip to `o.J[J.HEAD]` and straight back, looking like gentle forehead pokes.
  - Measured on `MOUNT` and `SIDE` **ground elbows** (`gs.n === 'elbow'`): at peak impact (`ext = 1`), the **elbow joint stays `36.4 cm` (`MOUNT`) and `33.0 cm` (`SIDE`) away from the opponent's head**, while the **hand/fist lands `2.5–7.3 cm` from the head**—so elbows visibly strike with the glove, not the elbow.
  - In `BACK` control (confirmed in the live MMA fight and code), Top's punches travel straight forward (`dot = 0.82` with Bottom's facing direction) directly into the **back of Bottom's skull**, while Top's head clips into the back of Bottom's head.
- **Why it is wrong:**
  - Real MMA ground-and-pound relies on posturing up / cocking the shoulder back and rotating the hips/torso into downward strikes. Real ground elbows fold the forearm tightly across the chest/ear and drop the **point of the elbow** onto the opponent's brow/cheek. Strikes to the back of the head from back control are illegal in UFC/MMA—fighters hook punches around the side into the temple/jaw.
- **Likely cause:**
  - `src/grapple.js` — `Grapple.buildPoses()` (lines 543–563): `ext` ramps monotonically `0 → 1 → 0` with no negative wind-up phase, `P.sp` only adds forward pitch (`QX(.2 * ext)`) with zero Y-axis torso twist, and line 557 moves the **hand** (`P.h[gs.li].lerp(tgt, ext * .8)`) rather than positioning the hand past/beside the head so the elbow joint (`EL`) reaches `tgt`.
  - For `BACK`, line 556 aims directly at `o.J[J.HEAD]` from behind Bottom's head with no lateral arc around the ear/jaw.
- **Suggested fix:**
  - Split `gs.t < st` into a brief **wind-up** (first 40%: draw shoulder/hand back and twist `P.sp` away) followed by an explosive **downward strike** (40%→100%: whip torso and strike through).
  - For `gs.n === 'elbow'`, tuck the hand toward the opposite chest/neck and set `P.ep` toward `o.J[J.HEAD]` while dropping the shoulder/chest so the actual elbow joint (`EL_IDX[li]`) lands on the target.
  - In `BACK`, route GnP punches through a lateral control point outside Bottom's ear (`±0.25 m` in X) to hook into the side of the jaw rather than punching the back of the skull, and offset Top's head slightly to one side of Bottom's neck/ear.

#### 2. [OPEN] Submissions Clip Severely Through Torsos and Thighs (Up to 19.3 cm Penetration)

- **What you saw:**
  - Kinematic checks of `subPose()` across all 14 submissions show extreme interpenetration:
    - `MOUNT` Arm Triangle: top's left thigh penetrates **`19.3 cm`** straight through bottom's torso (`dist = 3.2 cm`).
    - `GUARD` Armbar: bottom's left thigh penetrates **`19.2 cm`** through top's torso (`dist = 3.3 cm`).
    - `SIDE` Arm Triangle: both torsos bury **`18.8 cm`** inside each other (`dist = 11.2 cm`).
    - `HALF` bottom Kimura (`13.3 cm` torso-torso), `HALF` top D'Arce (`13.2 cm` thigh-thigh), `BACK` RNC / Body Triangle Armbar (`11.5 cm` shin-thigh), and `MOUNT` Armbar (`9.9 cm` thigh-torso).
- **Why it is wrong:**
  - Real BJJ submissions work specifically by cutting an angle to clear the opponent's torso: a guard armbar rotates the hips ~90° so one calf crosses *in front of* the face/neck and the other clamps the upper back; a mount arm triangle dismounts completely off the chest into side control with both legs clear to the opposite side; a side-control arm triangle puts chest pressure on the far shoulder/tricep rather than sinking torso-through-torso.
- **Likely cause:**
  - `src/grapple.js` — `subPose()` (lines 108–207):
    - `GUARD` Armbar (lines 123–128) only rotates `ap.pq` by `0.5 rad` (29°) while sending `ap.f[0]` across to `(-0.34, 0.74, 0.02)`, dragging the thigh straight through `dp`'s tilted chest.
    - `MOUNT` / `SIDE` Arm Triangle (lines 162–177) pushes `ap.pel` out by only `0.30 m` (leaving `MOUNT` legs still straddling `df`'s torso and `SIDE` chests overlapping 18.8 cm) without relocating `ap.f[0]`/`ap.f[1]` to the dismounted side.
- **Suggested fix:**
  - On `MOUNT` Arm Triangle, move both of `ap.f[0]` and `ap.f[1]` off to the dismounted side (like `SIDE` control) and enforce a minimum `0.36 m` lateral pelvis separation from `df`'s spine axis.
  - On `GUARD` Armbar, rotate `ap.pq` ~`1.2 rad` (70°), shift `ap.pel` slightly away (`z = 0.25`), and route `ap.f[0]` high over `dp.J[J.HEAD]` (`y ≈ 0.85`, knee pole up-out) so the leg clears the chest.
  - On `SIDE` Arm Triangle / `HALF` Kimura, keep `ap.pel.y` and lateral offset outside the `0.30 m` torso-torso capsule radius.

#### 3. [OPEN] Takedowns & Sprawl: Single-Leg and Double-Leg Shoots Look Identical, Cage Takedowns Warp Inward, and `stuffed` Fighters Can Take Illegal Grounded Head Knees

- **What you saw:**
  - Shooting a **Single Leg (`LT + X`)** and a **Double Leg (`LT + A`)** produce the exact same animation—both hands always reach for both of the opponent's knees.
  - Landing a takedown near the octagon cage warps/slides both fighters up to **`0.65 m`** back toward the center of the octagon instead of pinning the defender against the fence.
  - After a sprawl (`sprawledBy`), the defender's `sprawl` ends at `0.55 s` while the shooter remains `stuffed` on hands and knees (`ph = 0.34`, hands at `y = 0.06 m`) for another `0.35 s`. During that window, the standing defender's knee strike (`rknee`) automatically aims at and lands on the downed shooter's **head**—violating the UFC rule stated in `HELP_HTML` (*"쓰러진 상대 머리에 니킥 금지"*).
- **Why it is wrong:**
  - In real MMA, a single-leg shoot angles the head inside/outside on **one** leg and wraps both hands around that single thigh/knee; a double-leg drives straight through both legs with head to one hip. Cage takedowns drive the defender's back/hips directly into the fence (wall-wrestling / cage takedown) rather than teleporting away from it. And knees to the head of a grounded (hands-and-knees) opponent are illegal under unified MMA rules.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.buildStand()` (lines 970–971) ignores `this.sh.kind` during `S === 'shoot'` and always sets `P.h[i]` to `o.J[KN_IDX[1 - i]]`.
  - `src/game.js` — `Game.takedown()` (line 92) and `pounce()` (line 107) clamp ground anchor `A` with `arenaClamp(c, 1.0)` (vs. standing `0.35 m`), pulling cage-side takedowns `0.65 m` inward.
  - `src/fighter.js` (line 385, `startStrike()`) auto-targets `head` on `d.path === 'knee'` whenever `this.opp.J[J.HEAD].y < 1.3`, and `src/game.js` (line 440, `checkHits()`) allows hits against `o.state === 'stuffed'` (while `sprawledBy()` on `src/fighter.js:538` sets `stuffT = .9` vs. `sprT = .55`).
- **Suggested fix:**
  - In `Fighter.buildStand()` (`S === 'shoot'`, lines 970–971), when `this.sh.kind === 'single'`, target both hands onto the opponent's lead knee (`o.J[KN_IDX[o.stance > 0 ? 0 : 1]]` with slight ±side offset) and shift the shooter's torso slightly to the inside/outside of that thigh.
  - Reduce the `arenaClamp` margin on takedowns (`0.65–0.75 m` along the grapple spine axis, or orient `A.yaw` parallel to the nearest octagon panel when near the fence) so cage takedowns stay against the fence without clipping limbs outside.
  - Exclude `o.state === 'stuffed'` from head-knee auto-targeting in `startStrike()` (line 385) and disallow `kn && best.zn === 'head'` when `o.state === 'stuffed'` in `checkHits()` (line 440), redirecting to body knees or front-headlock/sprawl follow-ups.

#### 4. [OPEN] Ground Transitions, Half/Back Control & Clinch Still Clip Severely (10–15 cm) + Back-Control Stalling Loop

- **What you saw:**
  - Confirmed live in the full MMA playtest (including `final_step_192.png` in Half Guard and extended Back Control/Clinch sequences) and in code:
    - Ground transitions (`GUARD → SIDE` **15.1 cm**, `SIDE ↔ MOUNT` **14.6 cm**, `HALF → SIDE` **13.2 cm**, `HALF → MOUNT` **13.1 cm**, `GUARD → HALF` **12.8 cm**) still drag legs and torsos straight through the opponent at floor level (still open from Pass 1).
    - In `HALF` guard (`final_step_192.png`), bottom's left glove embeds directly inside top's right shoulder/chest and bottom's left leg intersects top's right thigh/shorts.
    - In `BACK`, top's feet/hooks clip **`11.5 cm`** straight through bottom's upper thighs/shorts.
    - In `CLINCH` (`src/grapple.js`, lines 92–95, 209–223), fighters stand only `0.54 m` apart (`±0.27 m`), causing **`9.7 cm` chest-into-chest overlap** (`24.3 cm` vs `34 cm` radii) and forehead-into-forehead clipping (`20.5 cm` vs `22 cm`, seen in live playtest).
  - **Gameplay/stalling bug observed in live MMA match:** In `BACK`, CPU threw occasional light punches that reset `this.idle = 0` (`src/grapple.js`, line 303) while aggressively defending the transition minigame, preventing the 15-second referee stand-up and stalling the fight in Back Control for nearly an entire round.
- **Why it is wrong:**
  - Real grapplers clear hips/legs over the midsection during mount transitions, wrap hooks cleanly inside the thighs from back control, and angle head-to-temple (ear-to-ear) rather than forehead-into-forehead in the clinch. Referees also stand up or break stalemates when the top fighter only taps with pitter-patter punches without advancing or threatening submissions.
- **Likely cause:**
  - `src/grapple.js` — `complete()` / `buildPoses()` (lines 436–440, 512–540) still lack clearance arcs for `SIDE ↔ MOUNT`, `GUARD → HALF/SIDE`, and `HALF → SIDE/MOUNT`; `buildPos()` `case 'BACK'` (lines 76–91) places hooks behind straight knees; `case 'CLINCH'` (lines 93–94, 212–214) spaces fighters at `±0.27 m` with `pitch = 0.38` and zero lateral head offset.
  - `src/grapple.js` — `startGS()` (line 303) unconditionally resets `this.idle = 0` on every light ground punch (even blocked/low-damage taps from `BACK`).
- **Suggested fix:**
  - Add mid-transition leg-clearance arcs for `SIDE ↔ MOUNT` / `HALF → MOUNT` and guard-opening arcs for `GUARD → HALF/SIDE`; bend knees and tuck hooks inside the hips in `BACK`; widen `CLINCH` spacing to `±0.32 m` with slight opposing lateral head offsets (`±0.07 m`) so fighters fight ear-to-ear instead of forehead-into-forehead.
  - Only reset `this.idle` fully on significant unblocked damage or transition/submission attempts (or reduce `this.idle` by a capped amount on light punches) so Back Control cannot stall indefinitely.

#### 5. [OPEN] Octagon Fence Foreground Occlusion in Grappling Camera & Ground Stand-Up Levitation / Torso Collapse

- **What you saw:**
  - Observed live in the MMA fight: when grappling near the octagon fence in Broadcast (and near-fence) view, the near-side chain-link mesh, top rail, and corner post remain visible in front of the camera and partially obscure the fighters.
  - Ground stand-ups (`separate`) and knockdown get-ups (`getUp`) still float straight up off the canvas without posting a hand, slide both feet linearly without stepping, and collapse shoulder/hip width to `3.4 cm / 3.7 cm` (flipping the torso 180°) when the fallen orientation opposes the target standing yaw (still open from Pass 1).
- **Why it is wrong:**
  - Broadcast MMA cameras shoot unobstructed views of cage-side grappling (foreground fence elements between the camera and fighters should fade cleanly away). And real fighters stand up from the mat via a technical stand-up (posting hand + base foot) while preserving rigid torso anatomy.
- **Likely cause:**
  - `src/arena.js` — `Octagon.update()` (lines 229–232) fades octagon panels only to `0.15` opacity (`1 - .85 * ...`, vs. `0.0` for ring ropes) and restricts the camera-proximity fade (`if (p.apo)`) exclusively to the Kickboxing ring—leaving octagon fence panels, top rails, and posts opaque whenever the camera is just inside the fence plane.
  - `src/fighter.js` — `Fighter.finalize()` (lines 1469–1486) still uses linear world-space joint interpolation for `jb.rise` with `st = !rise ? ... : null` and no torso rigid-frame slerp.
- **Suggested fix:**
  - In `Octagon.update()` (lines 229–232), fade foreground octagon panels/posts down to `0.0` (or `<= 0.05`) and enable the camera-proximity / camera-to-look-target segment fade for octagon panels too, not only `p.apo` ring ropes.
  - Replace world-space torso `lerp` in `jb` with quaternion-slerped pelvis/chest/head frames + a hand-posting technical stand-up waypoint and stepped feet during `jb.rise`.

---

## 2026-12-26 — v0.12.261 (`7d2f18e`)

> **Review method:** Code and kinematic evaluation of `src/fighter.js`, `src/grapple.js`, `src/body.js`, `src/moves.js`, and `src/game.js` (browser session was unavailable/canceled).
> **Status updated as of v0.12.265 (`c28a569`):** 1 fixed, 2 partially fixed (still open), 2 still open.

---

### 1. [STILL OPEN] Ground Transitions & Static Back Control Clip Limbs Straight Through the Opponent (11–15 cm Penetration)

> *v0.12.265 check:* Still open (`src/grapple.js` unchanged; confirmed visually in live MMA playtest and `final_step_192.png`). Tracked in Pass 2 MMA #4.

- **What you saw:**
  - Transitioning between `SIDE` and `MOUNT` (`SIDE → MOUNT` and `MOUNT → SIDE`) drags the top fighter's right foot linearly across the canvas at floor height (`y = 0.07 m`, lifted at most 5 cm by `footPlant`) from `x = -1.00 m` to `x = +0.30 m`. Mid-transition (`t = 0.6`), the top fighter's right thigh passes within **0.4 cm** of the bottom fighter's left thigh centerline (**14.6 cm interpenetration**).
  - The same straight-line interpenetration occurs on `GUARD → SIDE` (**15.1 cm** top torso through bottom right thigh), `HALF → SIDE` (**13.2 cm** thigh-through-thigh), `HALF → MOUNT` (**13.1 cm** thigh-through-thigh), and `GUARD → HALF` (**12.8 cm** thigh-through-thigh).
  - Even in static `BACK` control, both of the top fighter's shins cut **11.5 cm** straight through the middle of both of the bottom fighter's thighs while both fighters sit nearly upright with almost straight legs.
- **Why it is wrong:**
  - In real MMA/BJJ, mounting from side control or half guard requires lifting the knee/shin clearly **over** the opponent's abdomen/hips (high-step or knee-slide mount) before planting on the far side—a leg can never travel horizontally at mat level through the opponent's hips and thighs. Passing guard moves around or pins the bottom fighter's legs aside rather than phasing through them. In back control, hooks tuck snugly inside the opponent's hips/inner thighs with flexed knees rather than intersecting the femurs.
- **Likely cause:**
  - `src/grapple.js` — `Grapple.complete()` (lines 436–440) and `Grapple.buildPoses()` (lines 512–540) only add clearance arcs for `BACK → MOUNT` (`bmT`), `MOUNT/SIDE → BACK` (`bkT`), and sweeps (`swT`). Every other transition (`SIDE ↔ MOUNT`, `GUARD → HALF/SIDE`, `HALF → SIDE/MOUNT`) blends linearly via `Pose.toward()` (`src/body.js`, lines 276–284) during the struggle and directly into the destination pose via spring interpolation (`blendK = 4`) afterward.
  - `src/fighter.js` — `Fighter.footPlant()` (lines 1738–1746) lifts a transitioning ground foot by only `Math.sin(PI * k) * .05` (5 cm), far below a supine opponent's torso/thigh height (~0.25–0.28 m).
  - `src/grapple.js` — `buildPos()` `case 'BACK'` (lines 76–91) places `tp.f[0]`/`tp.f[1]` just behind/inside `bj[J.KNL]`/`bj[J.KNR]` while `tp.kp` pushes top's knees outward (`D(±1, .3, .5)`), forcing top's shins diagonally across bottom's straight thighs (`bp.f` at `z = 0.95`).
- **Suggested fix:**
  - Add timed leg-clearance arcs in `Grapple.complete()` / `Grapple.buildPoses()` for `SIDE ↔ MOUNT` and `HALF → MOUNT` (similar to `bmT`/`bkT`) that raise the crossing foot and knee pole to `y >= 0.42 m` over the opponent's midsection at mid-transition before dropping to the mat on the far side. For `GUARD → HALF/SIDE`, drop and open the bottom fighter's guard feet early in the transition so the top torso passes around them.
  - In `buildPos()` `case 'BACK'`, bend the bottom fighter's knees (`bp.f` closer, `z ≈ 0.55–0.65`) and place top's hooks on the inner thigh/hip crease (`lerp(bj[HIP], bj[KN], 0.55)` slightly inward) with knee poles routed outside bottom's hips.

---

### 2. [STILL OPEN — PARTIALLY FIXED] Roundhouse Kicks Never Pivot the Standing Knee (83° Knee/Ankle Twist) & Back Spin Kick Uses Inverted Knee/Toe Poles

> *v0.12.265 check:* Standing knee pivot was **improved** in `v0.12.263` (`15fc5fc`: rotates `P.kp[i]` by 75% of `d.turn`, cutting `rhead` knee–foot twist from 70° to ~31°, though `lhead` still retains ~58° twist and live playtest noted minimal visible standing-foot pivot on high kicks). **Still open:** Back Spin Kick (`bsk`) in `src/fighter.js` (lines 1282, 1299) still uses `yaw` instead of `ky` (`yaw + PI`). Tracked in Pass 2 Kickboxing #2.

- **What you saw:**
  - On all roundhouse kicks (`rhead`, `rbody`, `rkick`, `lhead`, `swk`), the pelvis turns strongly sideways (`+68.8°` on `rhead`) and the standing foot rotates to `+91.8°` (target `+100.3°`), **yet the standing knee remains bent `45°–51°` pointing straight forward (`+8.7°`) toward the opponent**. That creates an ~83° twist between the standing knee plane and foot, and a ~60° twist between the pelvis and standing thigh.
  - On the kickboxing Back Spin Kick (`bsk`), once the fighter spins 180° so their back faces the opponent (`yaw = PI`, kicking direction `ky = yaw + PI`), the kicking leg's knee pole and toe direction still use `yaw` instead of `ky`, pulling the knee pole toward the belly/upward and pointing the toes upward instead of pointing the knee and toes downward for a heel-first thrust.
- **Why it is wrong:**
  - In real Muay Thai and MMA roundhouse kicks, pivoting on the ball of the standing foot turns the **standing knee, shin, ankle, and toes together as a single hinge plane** (pointing 90°–135° away from the target), while the standing leg extends taller (~10°–20° knee bend) so the kicking hip can roll over cleanly. Pointing the knee forward while the foot points 90° sideways is anatomically impossible and looks twisted.
  - In a real spinning back kick (horse kick / ushiro geri), the torso faces away while the kicking knee and toes point **downward** toward the mat so the heel drives straight back into the opponent's midsection.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.buildStand()` (line 890) sets `P.kp[i]` from the fixed stance direction `flDir(yaw, s * (lead ? .05 : .5), 0, 1, P.kp[i])`. Inside `if (kick)` for the standing leg (lines 918–930), line 920 rotates `P.td[i]` by `-kick.s * (d.turn || 0) * k` and line 921 raises `P.f[i].y`, but **`P.kp[i]` is never rotated**. In addition, `Fighter.balance()` (line 993) drives weight transfer onto the standing foot with `st.e` (`easeIn`) rather than `st.kc`/`st.kr`, delaying hip rise/shift while the kicking foot is already chambering.
  - `src/fighter.js` — `Fighter.strikePose()` (lines 1245 and 1262) uses `yaw` instead of `ky` (`d.path === 'back' ? yaw + PI : yaw`, defined on line 1107) when setting `P.kp[i]` and `P.td[i]` for `front` (`'front'` and `'back'`) kicks.
- **Suggested fix:**
  - In `Fighter.buildStand()` (lines 918–922), rotate the standing leg's knee pole `P.kp[i]` in lockstep with `P.td[i]` (`fwdV(yaw - ls * (lead ? .1 : .5) - kick.s * (d.turn || 0) * k, P.kp[i])`), and drive `balance()` kick weight shift from `Math.max(st.kc, st.kr)` so the fighter posts tall over the standing leg before lifting the kicking foot.
  - In `Fighter.strikePose()` (lines 1245 and 1262), separate `d.path === 'back'` from `'front'`: for `'back'`, orient `P.kp[i]` downward/outward (`flDir(ky, s * .15, -1, .2, P.kp[i])`) and point `P.td[i]` downward (`flDir(ky, 0, -1, -.25)`) so the heel leads straight into the target.

---

### 3. [STILL OPEN — PARTIALLY FIXED] Walking, Lunging Punches & Spinning Strikes Pull Planted Feet Off the Mat and Slide Them Across the Canvas

> *v0.12.265 check:* Lunging-punch rear-foot lift was **largely fixed** in `v0.12.263` (`15fc5fc`: dynamic pelvis drop up to 7 cm when a planted foot exceeds `0.87 m`, cutting jab rear-foot miss from `4.0 cm` to `1.2 cm`). **Still open:** `s360` spinning strikes (`sbf`, `bsk`) still skate both feet flat on `y = 0.07 m`, and `Game.kbTick()` causes zero-velocity backward foot sliding during knockdown counts. Tracked in Pass 2 Kickboxing #2 & #3.

- **What you saw:**
  - During normal forward walking (`2.2 m/s`), the planted trailing foot is repeatedly yanked up to **6.9 cm off the mat** (`8.3 cm` IK reach miss) and **drags forward at 0.59 m/s** while the other foot is mid-step.
  - On lunging punches (`jab` `lunge: 0.27`, `cross` `0.22`, `lhook` `0.20`, `rhook` `0.24`), the pelvis shifts 20–27 cm forward with zero hip drop and no foot step; on a standing jab alone, the planted rear foot is lifted **4.4 cm off its target** (`5.1 cm` IK miss) and dragged 2.6 cm forward through the air.
  - On kickboxing spinning strikes (`sbf`, `bsk`), both feet stay locked at `y = 0.07 m` (`t = 1`) and skate flat in circular arcs across the mat without ever lifting or stepping.
- **Why it is wrong:**
  - Real MMA fighters and kickboxers maintain a lower, springy athletic base with enough knee flex reserve so the planted push-off foot stays glued to the canvas throughout a step or punch. On a lunging jab or cross, the lead foot steps forward slightly as weight transfers while the rear ball of the foot stays grounded to generate force. On a spinning backfist, the rear foot lifts and steps around rather than skating flat in a 360° circle like a compass needle.
- **Likely cause:**
  - `src/fighter.js` (line 3) sets `STAND_H = .99` (hips at `0.91 m` since `DIM.hipY = -.08`), which equals full leg length `DIM.th + DIM.sh = 0.91 m` (`src/body.js`, line 5). Combined with `LEG_SOFT = .04` (`src/body.js`, line 46), the leg starts pulling the ankle off its target as soon as horizontal hip-to-foot distance exceeds ~`0.23 m`.
  - During walking, `Fighter.buildStand()` (line 823) raises `ph` by `+BOB_H` (`+0.016 m`, pushing hips to `0.926 m`) while `Fighter.updateFeet()` (lines 748–766) steps only one foot at a time with `0.2 s` velocity lead—letting the planted trailing foot fall >0.50 m behind the pelvis, where `twoBone()` (`src/body.js`, line 40) pulls `end` off the floor.
  - `src/moves.js` (lines 16–19) gives `jab`, `cross`, `lhook`, and `rhook` `0.20–0.27 m` of `lunge` with no `drop` and no lead-foot step.
  - `src/fighter.js` — `Fighter.updateStand()` (lines 250–253) rotates both `L.p` and `R.p` rigidly at `y = .07` with `F.t = 1` during `s360` moves, and `updateFeet()` (line 740) skips stepping.
- **Suggested fix:**
  - Lower `STAND_H` slightly (e.g. `0.94–0.95 m`) or dynamically clamp `ph` against the distance to planted feet (`hipY_max = footY + sqrt(max(0.25, (L_leg - 0.03)^2 - horizDist^2))`), ensuring planted feet never lift off the canvas during walking, dashes, or lunges.
  - Add a modest hip drop (`drop: 0.03–0.05`) and optional short lead-foot step on lunging punches (`jab`, `cross`, hooks).
  - For `sbf`, animate a brief step arc (`y` lift via `sin(PI * u)`) for the rear foot as it orbits around the pivot foot instead of dragging it flat on the floor.

---

### 4. [STILL OPEN] Knockdown Get-Ups & Ground Stand-Ups Levitate Without Posting Hands and Can Collapse/Flip the Torso Inside-Out

> *v0.12.265 check:* Still open (`jb.rise` linear blending unchanged; queued in `DEVLOG.md`). Tracked in Pass 2 Kickboxing #3 & MMA #5.

- **What you saw:**
  - During knockdown recovery (`getUp`) and bottom ground stand-ups (`separate`), the fighter rises straight off their back into a floating crouch and then into standing guard without ever planting a hand on the mat, while both feet slide linearly across the floor without stepping.
  - Worse, whenever the ragdoll or supine pose differs from the target standing yaw by ~150°–180° (e.g., landed face-down, sideways, or spun on knockdown), linear world-space joint blending moves `SHL`/`SHR` and `HIPL`/`HIPR` straight through each other—**collapsing shoulder width from 38.0 cm down to 3.4 cm and hip width from 19.0 cm down to 3.7 cm** at `w = 0.3`, causing `Mannequin.update()` (`frameXY`) to flip the torso and pelvis meshes 180° inside-out mid-rise.
- **Why it is wrong:**
  - Real MMA fighters and kickboxers recover from the canvas via a technical stand-up or by rolling to a hip/knee, posting at least one hand and base foot on the mat to push their torso upright while maintaining rigid shoulder/pelvis anatomy, then stepping their feet under their hips before raising their hands to guard.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.finalize()` (lines 1432–1449) blends `jb` (`rise` and non-`fall` transitions) by directly interpolating all 18 world-space joint coordinates (`bez` / `lerpVectors`). `refit()` (lines 1482–1513) only enforces arm and leg bone lengths (`LIMB_J`), leaving `PEL`, `CHE`, `SHL`, `SHR`, `HIPL`, `HIPR`, and `HEAD` free to shrink and invert when `jb.from` and target `this.J` face opposite directions (`src/body.js`, `Mannequin.update()`, lines 455–459).
  - `src/fighter.js` (line 1446) explicitly disables foot stepping during `rise` (`const st = !rise ? ... : null`), and line 1437 sets the leg bezier control point to the midpoint `(S + jb.from) / 2`, turning both feet into pure linear floor drags. Meanwhile, lines 1434–1438 construct `_FF` from the upright standing pose tilted forward 26°, so both hands hover in mid-air guard instead of posting on the canvas.
- **Suggested fix:**
  - Blend the torso/pelvis/head in `jb` using **rigid frame interpolation** (interpolate `PEL` position and `slerp` reconstructed pelvis, chest, and head quaternions from `jb.from` to target `this.J`, then regenerate `CHE`, `SHL`, `SHR`, `HIPL`, `HIPR`, `HEAD`, `NOSE` from `DIM`), preventing shoulder/hip collapse and 180° flips at any landing angle.
  - For `rise`, replace `_FF` with a technical stand-up waypoint: post the rear hand on the mat (`y = 0.06`), plant one foot under the hip first, enable `st` foot stepping for the trailing foot, and raise both hands to guard only in the second half of the rise.

---

### 5. [FIXED] Hooks & Uppercuts Lack Lower-Body Kinetic Chain (Frozen Hips/Feet, Dropped Guard) & Head Hit Roll Tilts Into Strikes

> *v0.12.265 check:* **Fixed.** Head hit roll sign was flipped in `v0.12.263` (`15fc5fc`), and hip `pivot`, striking-foot pivot, and opposite-hand facial guard were added to `lhook`/`rhook`/`lupp`/`rupp` in `v0.12.265` (`c28a569`, verified live in Kickboxing hooks). Remaining uppercut hand snap (`0.140`) is tracked in Pass 2 Kickboxing #5.

- **What you saw:**
  - Unlike the `cross` (which drives foot pivot → hip rotation → shoulder twist → chin tuck → opposite-hand cheek guard via `chain: 1`), all four hooks and uppercuts (`lhook`, `rhook`, `lupp`, `rupp`) have **zero pelvis rotation (`pivot = 0`) and zero foot pivot**. Up to `0.7 rad` (40° on `rhook`) is dumped solely into thoracic spine twist while the lower body stands frozen, and the non-striking hand stays dropped at chest height (`gy = 0.04–0.07`, 15–18 cm below head center) instead of snapping up to protect the chin.
  - When throwing a **body hook** (`tgt === 'body'`), the bezier control point stays at `y = 1.36 - duck * 0.2` (head/shoulder height), causing the punch to arc up near the head before chopping downward into the ribs.
  - Additionally, when a fighter takes a hook or head kick to the side of the head, the head turns away (`fk.hy`) as expected, **but rolls (`fk.hr`) in the opposite direction—tilting the top of the head *into* the oncoming fist/shin** (e.g., on a right hook hitting the defender's left jaw pushing toward `+X`, the nose turns toward `+X` (`+0.39`) while the top of the head tilts toward `-X` (`-0.18`)).
- **Why it is wrong:**
  - Real hooks and uppercuts generate their power from the ground up: pivoting the lead foot (lead hook) or rear foot (rear hook/uppercut) to whip the hips before the shoulders follow, while tucking the chin and pinning the non-striking glove tightly to the opposite cheekbone. Body hooks travel low and horizontally/slightly upward into the liver or ribs, never over shoulder height. And when struck on the left side of the jaw, both head yaw and head roll must snap *away* from impact (to the defender's right).
- **Likely cause:**
  - `src/moves.js` (lines 18–21) defines `lhook`, `rhook`, `lupp`, and `rupp` without `pivot` or `chain: 1`. Because `chn` (`src/fighter.js`, line 809) is `null`, `buildStand()` skips both foot pivoting and opposite-hand facial guard (lines 898–904) as well as chin tuck (line 865).
  - `src/fighter.js` — `Fighter.strikePose()` (line 1028) sets `C = fl(px, pz, yaw, st.s * .5, 1.36 - duck * .2, .36, _fc)` for all hooks without lowering `C.y` when `st.tgt === 'body'`.
  - `src/fighter.js` — `Fighter.takeHit()` (line 589) sets `fk.vhr += dir.dot(mlf) * pw * .8` with an inverted sign: in `buildStand()` (line 866), positive Z-roll in `qEul(..., 0, ... + fk.hr)` tilts `+Y` toward local `-X` (right, matching `+lat * .2`), whereas `dir.dot(mlf)` is positive when pushed toward local `+X` (left).
- **Suggested fix:**
  - Add `pivot` and `chain: 1` (or an explicit hook/uppercut chain) to `lhook`, `rhook`, `lupp`, and `rupp` in `src/moves.js` (e.g., `lhook: pivot .45`, `rhook: pivot .55`, `lupp: pivot .3`, `rupp: pivot .45`, reducing pure spine `twist` proportionally), and keep the opposite-hand cheek guard active on all standing punches (`d.limb === 'h'`).
  - In `Fighter.strikePose()` (line 1028), scale hook control-point height to match `st.aim.y` (e.g., `st.tgt === 'body' ? st.aim.y - .04 : 1.36 - duck * .2`).
  - In `Fighter.takeHit()` (line 589), flip the roll impulse sign to `fk.vhr -= dir.dot(mlf) * pw * .8`.
