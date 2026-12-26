# Movement & Animation Review

## 2026-12-26 — v0.12.261 (`7d2f18e`)

> **Review method:** Code and kinematic evaluation of `src/fighter.js`, `src/grapple.js`, `src/body.js`, `src/moves.js`, and `src/game.js` (browser session was unavailable/canceled).

---

### 1. [OPEN] Ground Transitions & Static Back Control Clip Limbs Straight Through the Opponent (11–15 cm Penetration)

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

### 2. [OPEN] Roundhouse Kicks Never Pivot the Standing Knee (83° Knee/Ankle Twist) & Back Spin Kick Uses Inverted Knee/Toe Poles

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

### 3. [OPEN] Walking, Lunging Punches & Spinning Strikes Pull Planted Feet Off the Mat and Slide Them Across the Canvas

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

### 4. [OPEN] Knockdown Get-Ups & Ground Stand-Ups Levitate Without Posting Hands and Can Collapse/Flip the Torso Inside-Out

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

### 5. [OPEN] Hooks & Uppercuts Lack Lower-Body Kinetic Chain (Frozen Hips/Feet, Dropped Guard) & Head Hit Roll Tilts Into Strikes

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
