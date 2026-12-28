# Movement & Animation Review

## 2026-12-28 (Pass 6) — v0.12.308.2 (`63ab69e`)

> **Review method:** Code-only and Node.js kinematic audit of `origin/main` (`v0.12.308.2`, `63ab69e`) across `src/body.js`, `src/fighter.js`, `src/grapple.js`, `src/mocap.js`, `src/moves.js`, `src/arena.js`, `src/game.js`, `src/touch.js`, `src/input.js`, and `index.html` (browser playtest skipped). Only two targeted commits landed since Pass 5 (`v0.12.308.1` enlarged Kickboxing touch buttons; `v0.12.308.2` fixed Pass 5 MMA #1's commented-out `Game.pounce()` clamp).

---

### Kickboxing

#### 1. [OPEN] Bouncy Moving Step (`v0.12.297`) Still Sends Both Feet Airborne for ~50% of Walking, With `5.3 cm` Planted-Foot Lift and `14–16 mm` Landing Slide

- **What you saw:**
  - Unchanged since `v0.12.302` (`src/fighter.js` untouched in `v0.12.308.1–308.2`):
    - **Forward walk (`2.2 m/s`):** both feet are simultaneously off the floor (`ft[0].t < 1 && ft[1].t < 1`) for **`50.7%`** of frames (`71/140`), both ankles stay simultaneously `> 11.5 cm` above the mat for **`32.1%`** of frames, pelvis height swings `7.1 cm`, planted-foot IK reach miss reaches **`5.1 cm`**, and forward landing slide is **`13.7 mm`**.
    - **Sideways / backpedal walk:** **`48.6%`** double-air (`27.9%` both ankles `> 11.5 cm`), **`5.3 cm`** planted-foot IK miss, **`15.3 mm`** sideways slide, and **`16.2 mm`** backpedal landing slide (worsened from `9.3 mm` by dividing `F.d` by `HFE = .85`).
- **Why it is wrong:**
  - Real kickboxers bounce lightly on the balls of their feet in place, but when moving across the ring they use a grounded **push-step**—driving off the trailing foot while the lead foot glides low, planting the lead foot before bringing the trailing foot up. Spending half of every stride with both feet airborne looks like continuous hopping rather than ring footwork.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.updateFeet()` (line 1002) sets `lap = ld ? 0 : .65 * pu + MVL * hbs` (`0.80` overlap), releasing the trailing foot when the lead foot is only 20% through its arc.
  - `src/fighter.js` — `Fighter.buildStand()` (line 1213) computes `q = fv[i] * .0388 * 6 * ht * (1 - ht) / (F.d * HFE)` with `HFE = .85`, amplifying horizontal foot velocity by 18% earlier in the step and leaving `13.7–16.2 mm` touchdown slide.
- **Suggested fix:**
  - Cap moving overlap `lap` at `<= 0.30` (keeping at least one foot planted through >=70% of each stride and expressing bounce via grounded knee/ankle flexion + heel lift), and taper `ffv` lead (`line 1213`) to `0` across the final 25% of the step without boosting peak horizontal velocity by `1 / HFE`.

#### 2. [OPEN] Mocap Kicks Still Show `39.2°` Standing-Knee Twist During `rhead` Retraction and `9.8 cm` Post-Contact Retraction Clip Into the Torso on `fkick`

- **What you saw:**
  - Unchanged in `v0.12.308.2`:
    - **Rear High Kick (`rhead`) standing-knee twist:** During retraction (`f = 42–44`), the standing leg's actual knee-to-toe horizontal twist still spikes to **`35.3°–39.2°`** even though the pose target `tp` only asks for `19.8°`, while **`teep`** stays at **`32.0°`**.
    - **Post-contact retraction clipping:** `clipLimb()` (`src/fighter.js`, line 1324) still runs **after** `strikePose()`, pulling Jumping Front Kick (`fkick`) **`9.8 cm` inside the opponent's chest** during retraction (`ph = 2, f = 31`), while `teep` (`5.2 cm`) and `rteep` (`6.9 cm`) still penetrate on `ph = 1` (`0.95 m`).
- **Why it is wrong:**
  - The standing knee and toes form a single hinge plane and must stay within `~15°–20°` throughout kick recovery; a retracting jumping front kick should clear around or drop away from the opponent's chest rather than cutting 10 cm through their ribcage.
- **Likely cause:**
  - `src/fighter.js` — During `rhead` retraction, the standing foot toe vector (`P.td`) snaps back toward stance yaw via `TDA` faster than `limitSwivel` allows the standing knee pole to un-rotate, creating a `39.2°` transient divergence even though `clipArms()` (`line 1378`) clamps the target to `KTA = 0.35 rad`.
  - `src/fighter.js` — `Fighter.buildStand()` (lines 1323–1324) calls `this.clipLimb(P, st)` after `this.strikePose(P, duck)`, overwriting `softContact()`/`shinContact()`.
- **Suggested fix:**
  - Apply the `KTA` (`<= 20°`) standing knee-to-toe horizontal clamp on the *rate-limited* standing knee/toe outputs (or match `td` yaw un-pivot speed to standing knee swivel rate during recovery), and run a final `softContact()` clamp on `P.f[st.li]` after `clipLimb()` (`line 1324`).

#### 3. [OPEN] Back Spin Kick Kicking-Knee Pop (`72 mm`) & Spinning Pivot Ankle IK Miss (`5.4–6.4 cm`)

- **What you saw:**
  - Unchanged in `v0.12.308.2`:
    - **Back Spin Kick (`bsk`) kicking-leg knee pop:** The kicking knee still spikes to **`72 mm/frame²`** (remaining the #1 non-hit joint pop in Kickboxing).
    - **Spinning pivot-foot IK stretch:** Mid-spin during `sbf` / `bsk`, the pivot ankle sits **`5.4–6.4 cm`** off its ball-of-foot anchor (`bsk` `6.4 cm`, `sbf` `5.4 cm` IK miss) as pelvis height stretches the standing leg past `DIM.th + DIM.sh`, and `sbf`'s striking elbow still pops `61 mm/frame²` at `ph = 0`.
- **Why it is wrong:**
  - A real spinning back kick drives the kicking heel straight back like a piston with a stable tucked knee, and the spinning pivot leg bends slightly at the knee to stay firmly grounded on the ball of the foot rather than lifting 6 cm off its anchor.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.strikePose()` (`lines 1573–1623`) routes `bsk`'s foot tightly past the rear hip plane as the torso finishes its `180°` spin, flipping the kicking knee pole rapidly; `updateStand()` (`lines 309–310`) lifts `L.p.y` by `+PVL` (`+3.5 cm`) while keeping `pel.y` near full stance height, saturating IK leg length.
- **Suggested fix:**
  - Widen/lower `bsk`'s chamber control point `P1` slightly behind the kicking hip to prevent the `72 mm` pole flip, and drop `P.pel.y` by `~3–4 cm` during `s360` spins so the pivot ankle stays within IK reach (`< 1 cm` miss).

#### 4. [OPEN] Straight-Arm Locking Still Persists During Hit Stagger (`src/fighter.js:1846–1848` Clamps Against Stale Previous-Frame Shoulder)

- **What you saw:**
  - Unchanged in `v0.12.308.2`: Kickboxing straight-arm locks (`arm >= 0.62 m`) still occur ~36 times per test set during hit stagger (`state === 'hit'`). Reproducing an interrupted jab into hit stagger shows `|pose.h - J[SH]|` spiking to **`662 mm`** (`+36 mm` past full arm length `626 mm`) immediately on the stagger frame (`f = 5`).
- **Why it is wrong:**
  - When a kickboxer absorbs a heavy punch or body shot, their elbows stay bent as the guard recoils together with the shoulders—arms should never lock ramrod-straight for multiple frames and snap back into a bend.
- **Likely cause:**
  - `src/fighter.js` — Lines 1846–1848 clamp `this.pose.h[i]` to `0.60 m` relative to **`this.J[SH_IDX[i]]`** (the *previous* frame's shoulder) **before** `solvePose()` shifts the current frame's `Jn[SH_IDX[i]]` backward under hit recoil, and the `0.57 m` inertia arm cap (`line 2074`) only runs during inertia/blend windows rather than every `hit` frame.
- **Suggested fix:**
  - Apply the `0.58–0.60 m` shoulder-to-hand distance cap using the **current-frame solved/predicted shoulder `Jn[SH_IDX[i]]`** (right alongside `lines 2072–2074`) for all `state === 'hit'` and non-punching `stand` frames so backward shoulder recoil pulls the glove back with the torso.

#### 5. [OPEN] Keyboard `ArrowDown + K/L` Pre-Ducks Frame 0 of Knees & Oblique Kicks (`lean.y = -0.92`), Close Counter-Jab/Uppercut Pop (`95–98 mm`), and Enlarged `v0.12.308.1` Touch Panel Obscures ~65% of Small Landscape Screens

- **What you saw:**
  - **Pre-duck & pocket pops (unchanged):** Holding `ArrowDown` (`ry = -1`) for `0.15 s` before `K/L` (`obliq`/`rknee`) still launches frame 0 from full duck (`lean.y = -0.92`, `pelY = 83.6 cm`), while close `@0.60 m` counter-jabs hit `98 mm/frame²` and `lupp` stays at `95 mm` hand / `91 mm` elbow.
  - **New `v0.12.308.1` touch layout trade-off (`index.html:175–177`, `src/game.js:664–666`):** Enlarging Kickboxing buttons with `#touch.kb { --u: clamp(56px, 10.2vmin, 92px) }` and setting `sh.big = sf.big = sb.big = 1` makes the 3-row right-hand grid ~`235 px` tall even on small landscape phones (`740×360`), covering **~65% (two-thirds) of the viewport height** directly over the fighters (also noted in `DEVLOG.md`).
- **Why it is wrong:**
  - Knees and oblique kicks should launch tall through the hips from frame 0 rather than crouching 15 cm deep first; and on phone-sized landscape viewports, oversized touch buttons should scale down gracefully so the user can still see the ring and opponent's stance/kicks clearly.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.updateStand()` (`lines 319–321`) only zeroes `ry` after `startStrike()` runs; `strikePose()` (`lines 1468–1492`) uses `wl[i] = Infinity` on punches.
  - `index.html` — Line 175 sets a `56px` hard minimum on `--u` for `#touch.kb` with no `@media(max-height:420px)` / `@media(max-height:500px)` override for short landscape phone screens.
- **Suggested fix:**
  - Immediately damp `this.lean.y *= 0.35` in `startStrike()` for `d.limb === 'f' || d.s360`, tighten `PGC` (`0.04 → 0.032 m`) at `< 0.70 m` pocket range, and add a `@media(max-height:420px) { #touch.kb { --u: clamp(42px, 11vmin, 56px); } }` rule in `index.html` so tablets keep large buttons while small landscape phones stay playable.

---

### MMA

#### 1. [OPEN] All 19 Ground Transitions Still Clip `15.3–29.8 cm` at Runtime (`MOUNT → BACK` `29.8 cm`, `HALF` Sweep `28.6 cm`), and `MOUNT.top.SIDE` / `SIDE.top.HALF` Still Lack `ARCP`

- **What you saw:**
  - Unchanged in `v0.12.308.2` (`src/grapple.js` untouched): full runtime `Grapple.update()` simulation across all 19 non-standup transitions shows **every transition still exceeds `15 cm` peak capsule penetration**:
    - **`MOUNT → BACK`:** **`29.8 cm`**, **`HALF` bot sweep:** **`28.6 cm`**, **`BACK → MOUNT`:** **`25.9 cm`**, **`GUARD` bot sweep:** **`22.7 cm`**, **`MOUNT` bridge sweep:** **`22.6 cm`**, **`SIDE → BACK`:** **`22.5 cm`**, **`GUARD → BACK`:** **`21.7 cm`**, **`BACK` escape:** **`20.2 cm`**, **`GUARD → HALF/SIDE`:** **`16.8–16.9 cm`**.
    - **`MOUNT → SIDE` (`16.3 cm`)** and **`SIDE → HALF`** are still missing from **`ARCP`** (`src/grapple.js`, lines 171–189), and `ARC['SIDE.top.MOUNT']` (`line 157`) still applies **`-0.15 m` downward** on Top's right foot instead of stepping over Bottom's waist (`15.3 cm`).
- **Why it is wrong:**
  - Real MMA/BJJ transitions clear the opponent's torso and hips physically—high-stepping cleanly over the waist on `SIDE ↔ MOUNT` and rolling *around* the opponent on sweeps and back-takes rather than merging torsos 20–30 cm through each other.
- **Likely cause:**
  - `src/grapple.js` — `ARC`/`ARCP` (lines 141–189) omit `MOUNT.top.SIDE` and `SIDE.top.HALF` from `ARCP`, retain `-0.15` downward foot offset on `SIDE.top.MOUNT` (`line 157`), and lack a mid-transition torso-capsule separation push during `swT`, `bkT`, and `bmT`.
- **Suggested fix:**
  - Add `MOUNT.top.SIDE` and `SIDE.top.HALF` to `ARCP` (`lines 171–189`), replace `-0.15` on `SIDE.top.MOUNT` (`line 157`) with a high-step arc (`+0.38..0.45 m` foot lift), and add a lightweight torso-capsule repulsion pass (`minDist = 0.28 m`) during `swT`, `bkT`, and `bmT`.

#### 2. [OPEN] Takedown Sprawl Pops Knees/Elbows `97–107 mm` on Impact and Drives the Standing Defender's Thigh `16.6 cm` Through the Stuffed Shooter's Torso on Recovery

- **What you saw:**
  - Auditing `startShoot('double' / 'single')` → `trySprawl()` (`sprawledBy()`) in `v0.12.308.2` reveals two distinct kinematic defects:
    - **Sprawl impact pops (`f = 12–15`):** Immediately after `sprawledBy()` triggers (`f = 10`), the stuffed shooter's knees snap at **`98 mm` (`KNR`, `f = 12`)** and **`102 mm` (`KNL`, `f = 15`)** (`97 mm` on single-leg), while the sprawling defender's elbows snap at **`103–107 mm` (`ELL`, `f = 13`)**.
    - **Recovery torso-through-thigh clip (`f = 59`):** `sprawledBy()` holds the stuffed shooter flat/all-fours (`stuffT = 0.90 s`) while pulling them forward to `dist = 0.82 m` (`src/fighter.js`, lines 361–364), **but ends the defender's sprawl `0.35 s` earlier (`sprT = 0.55 s`)**. When `sprT` expires (`f = 45`), the defender stands straight up *in place* at `dist = 0.82 m` (`F1.pel = (0.68, 0.82)`), swinging their lead thigh/knee (`F1.knL = (0.34, 0.43)`) **`16.6 cm` straight through the stuffed shooter's horizontal chest (`F0.che = (0.28, 0.40)`)** on both double-leg and single-leg sprawls.
- **Why it is wrong:**
  - In a real MMA sprawl, the defender drops hips smoothly onto the shooter's upper back (arms framing the shoulders/ribs without 10 cm elbow snaps), and when disengaging back to standing they **push off the shooter's shoulders and step back out of range**—they never stand up through the middle of the shooter's ribcage while the shooter is still stuck on hands and knees.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.sprawledBy()` (`lines 656–660`) sets `o.sprT = .55` vs. `this.stuffT = .9` (`0.35 s` mismatch) without smoothing the sudden `state` switch into `P.h[i] = o.J[J.CHE]` (`line 1305`) and `stuffed` foot targets (`line 1298`), causing `97–107 mm` knee/elbow snaps.
  - `src/fighter.js` — `Fighter.updateStand()` (`lines 361–366`) drags the stuffed shooter into `dist = 0.82 m` and then lets the defender enter `state = 'stand'` (`startJB(.4)`) on `line 366` with zero backward push-off while the shooter's horizontal torso still occupies `0.55 m` of that `0.82 m` gap.
- **Suggested fix:**
  - Give both fighters a brief `0.14–0.18 s` `startJB` (or target blend) upon `sprawledBy()` to eliminate the `97–107 mm` knee/elbow snaps, and on sprawl exit (`line 366`, when `o.state === 'stuffed'`) apply a short backward disengagement impulse (`-fwdV(yaw) * 1.8 m/s` or push `dist` out to `>= 1.15 m`) so the defender steps cleanly clear of the shooter's head and torso before standing upright.

#### 3. [OPEN] Six Submissions With `SUBP` Still Interpenetrate `5.2–8.5 cm` — Including `BACK` Body Triangle Armbar at `8.2 cm`

- **What you saw:**
  - Unchanged in `v0.12.308.2` (`src/grapple.js`, lines 191–204): 6 of the 17 submission slots still clip `5.2–8.5 cm`:
    - **`SIDE` Arm Triangle:** **`8.5 cm`** torso-torso overlap.
    - **`BACK` Body Triangle Armbar:** **`8.2 cm`** shin-through-thigh overlap (worsened from `7.0 cm` after `BACK`'s `bp.f` narrowed to `±.20` in `v0.12.303`).
    - **`HALF` bot Kimura:** **`7.1 cm`** thigh-thigh overlap.
    - **`SIDE` Americana:** **`6.4 cm`** torso-torso overlap.
    - **`GUARD` bot Kimura:** **`5.3 cm`**.
    - **`MOUNT` Armbar:** **`5.2 cm`**.
- **Why it is wrong:**
  - Side-control locks and chokes pressure the far shoulder/ribcage from the outside rather than sinking 6–8.5 cm inside the opponent's chest; a back-control armbar swings the top leg across the neck/chest instead of bisecting the defender's thigh by 8.2 cm.
- **Likely cause:**
  - `src/grapple.js` — `SUBP` (lines 191–204) was not re-tuned after `v0.12.303` narrowed `BACK`'s `bp.f` (`line 90`), and `SIDE` Arm Triangle (`line 202`), `SIDE` Americana (`line 203`), and `HALF` bot Kimura (`line 198`) still leave torso/thigh capsules overlapping by `6.4–8.5 cm`.
- **Suggested fix:**
  - Re-tune `SUBP` entries on lines 193, 198–199, 202–203 (and add `GUARD.bot.키무라`) with `+0.06–0.09 m` pelvis/leg clearance so all 17 submissions settle under `< 3 cm` overlap.

#### 4. [OPEN] Clinch Elbows Still Whiff `19.6–23.1 cm` Short (Hand Closer Than Elbow) & `HALF` Top Elbow / `MOUNT` Bot Punch Stay `18.3–18.5 cm` Short at Impact

- **What you saw:**
  - Unchanged in `v0.12.308.2` (`src/grapple.js`, lines 110–138, 420):
    - **`CLINCH` top / bot elbow:** Stops **`19.6 cm` (top) / `23.1 cm` (bot)** from head center at the hit frame—with the **hand (`17.5 / 20.7 cm`) still closer to the head than the elbow** after `CLINCH` spacing widened to `±0.30 m` (`lines 94–95`).
    - **`HALF` top elbow:** Stops **`18.3 cm`** from head center at hit (`min 16.0 cm`).
    - **`MOUNT` bot punch:** Stops **`18.5 cm`** short at hit while dealing unconditional damage.
- **Why it is wrong:**
  - Real clinch elbows step the striking hip and shoulder forward into the opponent's jaw so the point of the elbow arrives ahead of the tucked fist; top Half-Guard elbows drop chest-heavy onto the brow rather than swinging 18 cm short in air.
- **Likely cause:**
  - `src/grapple.js` — `gsArm()` (`lines 120–125`) caps clinch pelvis step-in at `0.03 m` (`cl ? .03 : ...`) even at `0.60 m` clinch spacing, leaving the shoulder too far back for `DIM.up` (`0.31 m`) to reach; `updateGS()` (`line 420`) still triggers `gsHit()` purely on a timer (`gs.t >= st`) without accounting for `blendK` lag.
- **Suggested fix:**
  - Increase clinch elbow pelvis step-in on `line 124` (`cl ? (el ? .12 : .06) : ...`) with a slight collar pull on the opponent's head, deepen `HALF` top elbow pelvis drop by `+0.04 m`, and sync `gsHit()` (~`+0.03 s`) to peak elbow reach.

#### 5. [OPEN] MMA `LB + RB` 4-Key Special-Move Chord Still Conflicts With Hook/Uppercut Modifiers & Keyboard Ghosting (Plus Cage-Side Grapple Limbs Still Poke Outside the Fence)

- **What you saw:**
  - **MMA `LB + RB` chord (unchanged):** Triggering MMA specials requires holding **`LB + RB`** (keyboard **`U + O`**) + **`RS↓`/`RS↑`** (`ArrowDown`/`ArrowUp`) + a face button (`J/I/K/L`) simultaneously (`src/fighter.js`, line 410; `src/input.js`, line 51). Pressing or releasing `LB`/`RB` 1 frame apart silently fires a Hook or Uppercut, and standard keyboards ghost 4-key same-hand chords.
  - **Residual cage-side limb protrusion:** While `v0.12.308.2` (`src/game.js:119`) fixed `Game.pounce()`'s torso/head fence clip (`-70.0 cm` to `-46.1 cm` inside for `MOUNT`/`SIDE`), `GUARD` (`top.FTR` `+9.1 cm`), `BACK` (`bot.TOEL` `+3.4 cm`), and dynamic sweeps/ground strikes (up to `24–37 cm`, per `DEVLOG.md`) still allow feet/hands to poke outside the `4.4 m` octagon wall because `arenaClamp` only clamps the anchor `A`, not individual limb targets `P.f` / `P.h`.
- **Why it is wrong:**
  - Special strikes in fast MMA exchanges should trigger reliably without mis-firing hooks/uppercuts or ghosting on keyboard; and feet/hands during cage-side grappling should press against the octagon fence instead of protruding through the chain-link mesh.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.readStrike()` (`line 410`) checks exact same-frame `lb && rb` with no chord-release grace window; `src/input.js` (`line 51`) puts `LB`/`RB` (`U`/`O`) on the same right-hand cluster as `J/I/K/L`.
  - `src/fighter.js` / `src/grapple.js` — `arenaClamp` clamps the grapple anchor `A` (`0.7 m` margin) at start (`src/game.js:119`), but never clamps individual `P.f[i]` / `P.h[i]` targets against `ARENA_N` / `ARENA_A`.
- **Suggested fix:**
  - Add an ~`80 ms` `LB+RB` chord-release grace window in `readStrike()` (`line 410`) and bind a dedicated single keyboard modifier (e.g., `KeyH` or `AltLeft`) for MMA specials.
  - Apply a lightweight `arenaClamp(P.f[i], .06)` / `arenaClamp(P.h[i], .06)` pass on grapple pose limb targets so feet and hands bend against the octagon cage wall instead of poking outside.

---

## 2026-12-27 (Pass 5) — v0.12.308 (`321d646`)

> **Review method:** Code-only and Node.js kinematic audit of `origin/main` (`v0.12.308`, `321d646`) across `src/body.js`, `src/fighter.js`, `src/grapple.js`, `src/mocap.js`, `src/moves.js`, `src/arena.js`, `src/game.js`, and `src/input.js` (browser playtest skipped).
> **Status updated as of v0.12.308.2 (`63ab69e`):** Kickboxing — 0 fixed, 5 still open; MMA — 1 fixed (`Game.pounce()` clamp), 4 still open.

---

### Kickboxing

#### 1. [STILL OPEN] Bouncy Moving Step (`v0.12.297`) Still Sends Both Feet Airborne for ~50% of Walking, With `5.3 cm` Planted-Foot Lift and `14–16 mm` Landing Slide

> *v0.12.308.2 check:* **Still open** (`src/fighter.js` unchanged). Tracked in Pass 6 Kickboxing #1.

- **What you saw:**
  - `v0.12.302`'s `HFE = .85` (`src/fighter.js`, lines 981, 1213) reduced forward landing slide (`20.1 → 13.7 mm`) and sideways landing slide (`18.9 → 15.3 mm`), **but increased backpedal landing slide (`9.3 → 16.2 mm`)** because dividing `F.d` by `HFE` accelerates horizontal foot velocity by 18% during the first 85% of the step.
  - Meanwhile the root moving-step cadence is unchanged at `2.2 m/s`:
    - **Forward walk:** both feet are simultaneously scheduled off the floor (`ft[0].t < 1 && ft[1].t < 1`) for **`50.7%`** of frames (`71/140`), with both ankles simultaneously `> 11.5 cm` above the mat for **`32.1%`** of frames, pelvis height oscillating `7.1 cm`, and planted-foot IK reach miss up to **`5.1 cm`**.
    - **Sideways walk:** **`48.6%`** double-air (`27.9%` both ankles `> 11.5 cm`) and **`5.3 cm`** planted-foot IK miss.
- **Why it is wrong:**
  - Real kickboxers bounce lightly on the balls of their feet in place, but when moving forward, backward, or laterally across the ring they use a grounded **push-step** (driving off the trailing foot while the lead foot glides low, planting the lead foot before bringing the trailing foot up). Spending half of every stride with both feet airborne reads like continuous hopping and detaches the fighter from the canvas whenever a strike initiates mid-step.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.updateFeet()` (line 1002) still sets `lap = ld ? 0 : .65 * pu + MVL * hbs` (`0.80` overlap), lifting the trailing foot when the lead foot is only 20% through its arc.
  - `src/fighter.js` — `Fighter.buildStand()` (line 1213) computes `q = fv[i] * .0388 * 6 * ht * (1 - ht) / (F.d * HFE)` with `HFE = .85`, amplifying horizontal velocity earlier in the step while still leaving `13.7–16.2 mm` touchdown slide when `F.t` passes `0.85`.
- **Suggested fix:**
  - Cap moving overlap `lap` at `<= 0.30` (keeping at least one foot grounded through >=70% of each stride and expressing the rhythm through grounded knee/ankle spring + heel lift rather than double-air flight), and gently taper `ffv` lead (`line 1213`) toward `0` over the last 25% of the step without boosting peak horizontal speed by `1 / HFE`.

#### 2. [STILL OPEN] Mocap Kicks Still Show `39.2°` Standing-Knee Twist During `rhead` Retraction and `9.8 cm` Post-Contact Retraction Clip Into the Torso on `fkick`

> *v0.12.308.2 check:* **Still open** (`src/fighter.js` unchanged). Tracked in Pass 6 Kickboxing #2.

- **What you saw:**
  - `v0.12.303`'s `KTW = 2.5` (`src/fighter.js`, line 1378) and `s360` knee-memory rotation (`line 313`) improved `rteep` (`37.7° → 29.3°`), `fkick` (`33.8° → 26.8°`), and `bsk` (`43.2° → 21.9°`), and `v0.12.305`'s rounded low-kick corner (`line 1622`) brought `rkick` pop down (`143 → 99–108 mm`).
  - **Still open on mocap kicks:**
    - **Rear High Kick (`rhead`) standing-knee twist:** During retraction (`f = 42–44`), the standing leg's actual knee-to-toe horizontal twist still spikes to **`35.3°–39.2°`** even though the pose target `tp` only asks for `19.8°`, while **`teep`** remains **`32.0°`**.
    - **Post-contact retraction clipping:** `clipLimb()` (`src/fighter.js`, line 1324) still runs **after** `strikePose()`, pulling Jumping Front Kick (`fkick`) **`9.8 cm` inside the opponent's chest** during retraction (`ph = 2, f = 31`), while `teep` (`5.2 cm`) and `rteep` (`6.9 cm`) still penetrate on `ph = 1` (`0.95 m`).
- **Why it is wrong:**
  - The standing knee and toes form a single hinge plane and should stay within `~15°–20°` throughout kick recovery; a retracting jumping front kick should clear around or drop away from the opponent's chest rather than cutting 10 cm through their ribcage.
- **Likely cause:**
  - `src/fighter.js` — During `rhead` retraction, the standing foot toe vector (`P.td`) snaps back toward stance yaw via `TDA` while the standing knee pole lags behind in `limitSwivel`, creating a `39.2°` transient knee-vs-toe divergence even when `clipArms()` (`line 1378`) clamps the target to `KTA = 0.35 rad` (`20°`).
  - `src/fighter.js` — `Fighter.buildStand()` (lines 1323–1324) still calls `this.clipLimb(P, st)` after `this.strikePose(P, duck)`, allowing mocap retraction blending to overwrite `softContact()`/`shinContact()`.
- **Suggested fix:**
  - Apply the `KTA` (`<= 20°`) standing knee-to-toe horizontal clamp on the *solved/rate-limited* standing knee & toe directions (or couple `td` yaw un-pivot rate to the standing knee swivel rate during kick recovery) so `rhead` and `teep` never twist past `20°`.
  - Run a final `softContact()` guard on `P.f[st.li]` after `clipLimb()` (`line 1324`) so mocap retraction cannot pull `fkick`'s foot back inside the opponent's torso.

#### 3. [STILL OPEN] Back Spin Kick Kicking-Knee Pop (`72 mm`) & Spinning Pivot Ankle IK Miss (`5.4–6.4 cm`)

> *v0.12.308.2 check:* **Still open** (`src/fighter.js` unchanged). Tracked in Pass 6 Kickboxing #3.

- **What you saw:**
  - `v0.12.302`'s ball-of-foot pivot (`sp.pb`, `PVB = .12`, `PVL = .035`, `src/fighter.js`, lines 309–310) fixed the `54.7 cm` flat pivot skate cleanly (`sbf` toe drift down to `1.4 cm`, `bsk` `4.1 cm`, heel lift `10.5–11.5 cm`).
  - **Remaining spinning-strike artifacts:**
    - **Back Spin Kick (`bsk`) kicking-leg knee pop:** The kicking knee still spikes to **`72 mm/frame²`** (matching `DEVLOG.md` `v0.12.308`'s `74 mm` average, where `bsk` remains the #1 non-hit joint pop in Kickboxing).
    - **Spinning pivot-foot IK stretch:** During mid-spin (`sbf` / `bsk`), the pivot foot sits `5.4–6.4 cm` off its planned ball-of-foot anchor (`bsk` `6.4 cm`, `sbf` `5.4 cm` ankle IK miss) as pelvis height/lean stretches the standing leg past `DIM.th + DIM.sh`, and `sbf`'s striking elbow still spikes `61 mm/frame²` at `ph = 0`.
- **Why it is wrong:**
  - In a real spinning back kick, the kicking knee stays tucked behind the hip and drives straight backward like a piston without snapping sideways mid-chamber, and the spinning pivot leg bends slightly at the knee to stay firmly rooted on the ball of the foot rather than lifting off its anchor by 6 cm.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.strikePose()` (`lines 1573–1623`) drives `bsk`'s foot path tightly past the rear hip/pelvis line as the torso completes its `180°` turn, flipping the kicking knee pole rapidly across the hip plane; meanwhile `updateStand()` (`lines 309–310`) raises `L.p.y` by `+PVL` (`+3.5 cm`) while `pel.y` stays near full stance height during the spin, causing IK leg-length saturation (`5.4–6.4 cm` miss).
- **Suggested fix:**
  - Route `bsk`'s chamber control point `P1` slightly wider/lower behind the kicking hip (matching the hip-turn azimuth) so the kicking knee tracks continuously without a `72 mm` pole snap, and drop `P.pel.y` by `~3–4 cm` during `s360` spins so the pivot leg stays within IK reach (`< 1 cm` ankle miss).

#### 4. [STILL OPEN] Straight-Arm Locking Still Persists During Hit Stagger in Kickboxing (`src/fighter.js:1846–1848` Clamps Against Stale Previous-Frame Shoulder)

> *v0.12.308.2 check:* **Still open** (`src/fighter.js` unchanged). Tracked in Pass 6 Kickboxing #4.

- **What you saw:**
  - `v0.12.308` added a `0.60 m` post-whiff straight-arm pull (`src/fighter.js`, lines 1846–1848) and a `0.57 m` inertia arm cap (`line 2074`), yet as `DEVLOG.md` (`v0.12.308`) notes, **Kickboxing straight-arm locks (`arm >= 0.62 m`) barely changed (`38 → 36`)**, occurring predominantly when a fighter is **staggered by incoming hits (`state === 'hit'`)**.
- **Why it is wrong:**
  - When a real kickboxer eats a heavy jab, cross, or body shot, their elbows stay bent as the guard absorbs or recoils with the shoulders—their arms do not lock out ramrod-straight like a mannequin for multiple frames and then suddenly snap back into a bend.
- **Likely cause:**
  - `src/fighter.js` — Lines 1846–1848 clamp `this.pose.h[i]` to `0.60 m` relative to **`this.J[SH_IDX[i]]`** (the *previous* frame's shoulder position) **before** `solvePose()` computes the *current* frame's `Jn[SH_IDX[i]]`. When a fighter is knocked backward on hit stagger (`state === 'hit'`), `Jn[SH_IDX[i]]` snaps several centimeters backward while `this.pose.h[i]` (smoothed by the hand spring) stays forward—stretching `|Jn[SH] - pose.h|` past `0.626 m` (`DIM.up + DIM.fo`) *after* line 1847 already ran! Furthermore, line 1846 skips frames where `this.strike && this.strike.d.limb === 'h'`, so an interrupted punch entering hit recoil or whiff retraction can still hit full extension.
- **Suggested fix:**
  - Move (or repeat) the `0.58–0.60 m` shoulder-to-hand distance clamp **using the solved/predicted current-frame shoulder `Jn[SH_IDX[i]]`** (right alongside or before the inertia arm cap at `line 2072–2074`, and applying to `this.pose.h[i]` for `state === 'hit'` / post-stagger frames as well), so backward shoulder recoil during hit stun pulls the glove with it instead of locking the elbow straight.

#### 5. [STILL OPEN] Keyboard `ArrowDown + K/L` Still Launches Frame 0 of Knees & Oblique Kicks From Full Duck (`lean.y = -0.92`), and Close Counter-Jab/Uppercut Still Near `95–98 mm`

> *v0.12.308.2 check:* **Still open** (`src/fighter.js` unchanged). Tracked in Pass 6 Kickboxing #5.

- **What you saw:**
  - `v0.12.302` added `|| this.strike.d.s360` to the fast `LKF = 30` duck-recovery check (`src/fighter.js`, line 320), **but** holding `ArrowDown` (`ry = -1`) for `0.15 s` before pressing `K` or `L` (`obliq` / `rknee`) still launches **frame 0 of the strike from full duck (`lean.y = -0.92`, `pelY = 83.6 cm`, `15 cm` below stance height)** before snapping upright over the next `~0.08 s`.
  - While `PGC = .04` (`line 1484`) cut the worst ducking-jab pop from `120 → 51 mm` and halved overall KB big pops (`25.3 → 11.9` per 100k), close-range counter-jabs (`@0.60 m`) still spike to **`98 mm/frame²`** and lead uppercuts (`lupp`) remain at **`95 mm/frame²` hand / `91 mm/frame²` elbow**.
- **Why it is wrong:**
  - Real knees and oblique kicks drive tall through the hips from the instant the knee chambers—never starting crouched 15 cm deep and popping up mid-chamber; and tight inside uppercuts/counter-jabs should arc smoothly without near-100 mm single-frame snaps.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.updateStand()` (lines 319–321) only zeroes `ry` and ramps `this.lean.y` out *after* `startStrike()` has already run, leaving frame 0's `duck` at full `-0.92`.
  - `src/fighter.js` — `Fighter.strikePose()` (`lines 1468–1492`) runs punches with `wl[i] = Infinity` (zero spring smoothing on the punching hand) and sharp `e` acceleration into `upp` / close-range `PGC` deflection.
- **Suggested fix:**
  - In `startStrike()`, immediately damp `this.lean.y *= 0.35` when starting any `d.limb === 'f' || d.s360` strike (or map `obliq`/`rknee` on keyboard so holding the modifier doesn't drive `p.ry = -1` into `lean.y`).
  - Smooth the `upp` elbow/hand ramp over the first `30%` of `st` and slightly tighten `PGC` (`0.04 → 0.032 m`) at `< 0.70 m` pocket range.

---

### MMA

#### 1. [FIXED] `Game.pounce()` (`src/game.js:119`) Accidentally Commented Out `A.x = c.x; A.z = c.z;`, Spawning Cage-Side Knockdowns `50 cm` Outside the Octagon Fence

> *v0.12.308.2 check:* **Fixed.** Commit `63ab69e` (`v0.12.308.2`) moved `A.x = c.x; A.z = c.z;` out of the `//` inline comment on `src/game.js:119`. Verified against `ARENA_A = 4.4 m`: `pounce()` against the fence now clamps the anchor `-70.0 cm` inside the wall, keeping `MOUNT` and `SIDE` torsos/heads `46–70 cm` inside the cage (note: individual feet/hands can still poke outside during active grappling; noted in Pass 6 MMA #5).

- **What you saw:**
  - In `v0.12.302` (`e600c82`), an attempt to fix Pass 4 MMA #5 (`Game.pounce()` cage-side warp) introduced a **syntax/comment bug** on `src/game.js`, line 119:
    ```js
    const c = _c2.set(A.x, 0, A.z); arenaClamp(c, .7); // 1m로 안쪽에 묶어 철망 앞에서 쓰러진 상대가 가운데로 끌려왔다 A.x = c.x; A.z = c.z;
    ```
  - Because `A.x = c.x; A.z = c.z;` was placed **inside the `//` inline comment**, `arenaClamp(c, .7)` computes `c` and immediately discards it!
  - Simulating a knockdown near the octagon wall (`r = 3.85 m`) followed by `Game.pounce()` spawns `MOUNT`/`SIDE` right on top of the fence line, pushing the downed fighter's head/torso **`49.9 cm` OUTSIDE the octagon wall** (`r = 4.50 m` vs. octagon apothem `4.0 m`).
- **Why it is wrong:**
  - A fighter knocked down against the cage must remain physically contained inside the octagon wall—never passing half a meter through the chain-link fence into the outside apron when the attacker pounces to finish.
- **Likely cause:**
  - `src/game.js` — `Game.pounce()` (line 119) accidentally appended `A.x = c.x; A.z = c.z;` onto the end of the `// ...` comment line instead of placing it before the comment or on a new line.
- **Suggested fix:**
  - Move `A.x = c.x; A.z = c.z;` out of the `//` comment on `src/game.js:119` (e.g., `const c = _c2.set(A.x, 0, A.z); arenaClamp(c, .7); A.x = c.x; A.z = c.z; // ...`) so `pounce()` actually applies the `0.7 m` cage margin.

#### 2. [STILL OPEN] All 19 Ground Transitions Still Clip `15.3–29.8 cm` at Runtime (`MOUNT → BACK` `29.8 cm`, `HALF` Sweep `28.6 cm`), and `MOUNT.top.SIDE` / `SIDE.top.HALF` Still Lack `ARCP`

> *v0.12.308.2 check:* **Still open** (`src/grapple.js` unchanged). Tracked in Pass 6 MMA #1.

- **What you saw:**
  - `v0.12.303` added `MOUNT.top.SIDE` to `ARC` (`src/grapple.js`, line 168) and `SIDE.bot.HALF` to `ARCP` (`line 188`), and `v0.12.307` retuned `BACK → MOUNT` (`BMD = .50`, `BMX = .68`, `BMB = 1.16`, `BMR = .22`).
  - However, running full runtime `Grapple.update()` simulations (including `bmT`, `bkT`, `swT`, and `ARC`) across all 19 non-standup transitions in `v0.12.308` shows **every single transition still exceeds `15 cm` peak capsule penetration**:
    - **`MOUNT → BACK`:** **`29.8 cm`**
    - **`HALF` bot sweep (`HALF → HALF`):** **`28.6 cm`**
    - **`BACK → MOUNT`:** **`25.9 cm`** (still clips torso/hip during `bmT` roll-over)
    - **`GUARD` bot sweep (`GUARD → MOUNT`):** **`22.7 cm`**
    - **`MOUNT` bridge sweep (`MOUNT → GUARD`):** **`22.6 cm`**
    - **`SIDE → BACK`:** **`22.5 cm`**
    - **`GUARD → BACK`:** **`21.7 cm`**
    - **`BACK` escape (`BACK → GUARD`):** **`20.2 cm`**
    - **`GUARD → HALF` / `GUARD → SIDE`:** **`16.8–16.9 cm`**
    - **`MOUNT → SIDE`:** **`16.3 cm`** — and **`MOUNT.top.SIDE` is still missing from `ARCP`**, along with **`SIDE.top.HALF`** (`lines 171–189`).
    - **`SIDE → MOUNT`:** **`15.3 cm`** — `ARC['SIDE.top.MOUNT']` (`line 157`) still applies **`-0.15 m` downward** on Top's right foot instead of stepping over Bottom's waist.
- **Why it is wrong:**
  - Real MMA/BJJ scrambles and passes clear the opponent's torso and hips physically—high-stepping cleanly over the midsection on `SIDE ↔ MOUNT`, posting/rolling *around* the opponent on sweeps and back-takes rather than merging torsos 20–30 cm through each other.
- **Likely cause:**
  - `src/grapple.js` — `ARC`/`ARCP` (lines 141–189) still omit `MOUNT.top.SIDE` and `SIDE.top.HALF` from `ARCP`, keep `-0.15` downward foot offset on `SIDE.top.MOUNT` (`line 157`), and rely on fixed mid-transition offsets without a capsule-repulsion pass during `swT`, `bkT`, and `bmT`.
- **Suggested fix:**
  - Add `MOUNT.top.SIDE` and `SIDE.top.HALF` to `ARCP` (`lines 171–189`), replace `-0.15` on `SIDE.top.MOUNT` (`line 157`) with a true high-step arc (`+0.38..0.45 m` foot lift), and add a lightweight torso-capsule separation push (`minDist = 0.28 m`) during `swT`, `bkT`, and `bmT` transitions so bodies roll around each other instead of passing through `22–30 cm`.

#### 3. [STILL OPEN] Six Submissions With `SUBP` Still Interpenetrate `5.2–8.5 cm` — Including `BACK` Body Triangle Armbar Worsening to `8.2 cm`

> *v0.12.308.2 check:* **Still open** (`src/grapple.js` unchanged). Tracked in Pass 6 MMA #3.

- **What you saw:**
  - `v0.12.303` **completely fixed all three static position clips** (`BACK` `11.4 → 0.0 cm`, `MOUNT` `6.9 → 1.9 cm`, `CLINCH` chest `5.7 → 0.0 cm` and head distance `20.5 → 26.5 cm`, `src/grapple.js`, lines 70, 90, 94–95).
  - **Still open on submissions:** Evaluating all 17 submission slots with `SUBP` (`src/grapple.js`, lines 191–204) shows **6 submissions still clip `5.2–8.5 cm`**, and narrowing `BACK`'s `bp.f` (`±.24 → ±.20`, `line 90`) worsened `BACK` Body Triangle Armbar from `7.0 → 8.2 cm`:
    - **`SIDE` Arm Triangle:** **`8.5 cm`** torso-torso overlap.
    - **`BACK` Body Triangle Armbar:** **`8.2 cm`** shin-through-thigh overlap (worsened from `7.0 cm`).
    - **`HALF` bot Kimura:** **`7.1 cm`** thigh-thigh overlap.
    - **`SIDE` Americana:** **`6.4 cm`** torso-torso overlap.
    - **`GUARD` bot Kimura:** **`5.3 cm`**.
    - **`MOUNT` Armbar:** **`5.2 cm`**.
- **Why it is wrong:**
  - Side-control arm triangles and americanas pin the far shoulder/ribcage from the outside rather than sinking 6–8.5 cm into the opponent's chest; a back-control armbar swings the top leg across the neck/chest instead of bisecting the defender's thigh by 8.2 cm.
- **Likely cause:**
  - `src/grapple.js` — `SUBP` (lines 191–204) was not re-solved after `v0.12.303` changed `BACK`'s `bp.f` (`line 90`), and `SIDE` Arm Triangle (`line 202`), `SIDE` Americana (`line 203`), and `HALF` bot Kimura (`line 198`) still leave torso/thigh capsules overlapping by `6.4–8.5 cm`.
- **Suggested fix:**
  - Re-tune `SUBP` entries on lines 193, 198–199, 202–203 (and add `GUARD.bot.키무라` to `SUBP`) with `+0.06–0.09 m` pelvis/leg clearance—especially widening the defender's knee or lifting the attacker's top shin in `BACK` Body Triangle Armbar (`line 193`) so all 17 submissions settle under `< 3 cm` overlap.

#### 4. [STILL OPEN] Clinch Elbows Still Whiff `19.6–23.1 cm` Short (Hand Closer Than Elbow) & `HALF` Top Elbow / `MOUNT` Bot Punch Stay `18.3–18.5 cm` Short at Impact

> *v0.12.308.2 check:* **Still open** (`src/grapple.js` unchanged). Tracked in Pass 6 MMA #4.

- **What you saw:**
  - `v0.12.303–307` delivered major GnP improvements: **`GUARD` top elbow** (`24.1 → 15.4 cm`, `min 12.9 cm`), **`SIDE` top elbow** (`25.0 → 14.8 cm`, `min 10.2 cm`), and **`GUARD` bot elbow** (now pulls Top's head down with a real collar tie via `gs.far` on `src/grapple.js:113–117`, connecting as a true elbow at **`13.3 cm`** instead of morphing into a punch!).
  - **Still open in `v0.12.308`:**
    - **`CLINCH` top / bot elbow:** Even with `v0.12.305`'s `0.8 rad` torso twist (`line 123`), the elbow still stops **`19.6 cm` (top) / `23.1 cm` (bot)** from head center at the hit frame—and the **hand (`17.5 / 20.7 cm`) is still closer to the head than the elbow** because `CLINCH` spacing widened from `±0.27 → ±0.30 m` (`+6 cm` apart, `lines 94–95`).
    - **`HALF` top elbow:** Still stops **`18.3 cm`** from head center at hit (`min 16.0 cm`).
    - **`MOUNT` bot punch:** Still stops **`18.5 cm`** short at hit while dealing unconditional damage.
- **Why it is wrong:**
  - Real Muay Thai / MMA clinch elbows step the striking hip and shoulder forward into the opponent's jaw so the **point of the elbow** arrives ahead of the tucked fist; and top Half-Guard elbows settle chest-heavy enough to slice the brow rather than swinging `18 cm` short in empty air.
- **Likely cause:**
  - `src/grapple.js` — `gsArm()` (lines 120–125) caps clinch pelvis step-in at just `0.03 m` (`cl ? .03 : ...`) and clinch lean at `.04 + gs.sf * 2.4` even after `CLINCH` distance increased to `0.60 m` (`±0.30 m`), leaving the shoulder too far back for `DIM.up` (`0.31 m`) to reach the head; `updateGS()` (`line 420`) still fires `gsHit()` purely on a timer (`gs.t >= st`) without accounting for `blendK` lag.
- **Suggested fix:**
  - Increase clinch elbow pelvis step-in on `line 124` (`cl ? (el ? .12 : .06) : ...`) and slightly pull the opponent's head/collar in during clinch elbows (similar to `GUARD` bot `gs.far`), deepen `HALF` top elbow pelvis drop by `+0.04 m`, and sync `gsHit()` (~`+0.03 s`) to peak elbow reach.

#### 5. [STILL OPEN] MMA `LB + RB` 4-Key Special-Move Chord Still Conflicts With Hook/Uppercut Modifiers & Keyboard Ghosting

> *v0.12.308.2 check:* **Still open** (`src/fighter.js` and `src/input.js` unchanged). Tracked in Pass 6 MMA #5.

- **What you saw:**
  - Unchanged in `v0.12.308`: triggering MMA specials (`sman`, `ovh`, `sbf`, `swk`, `bsk`, `rteep`, `fknee`, `fkick`) requires holding **`LB + RB`** (keyboard **`U + O`**) + **`RS↓`/`RS↑`** (`ArrowDown`/`ArrowUp`) + a face button (`J/I/K/L`) simultaneously (`src/fighter.js`, line 410; `src/input.js`, line 51).
  - Releasing or pressing `LB` or `RB` even 1 frame apart silently fires an unintended Hook (`LB`) or Uppercut (`RB`), while keyboard players must press 4 simultaneous right-hand keys (`U + O + ArrowDown + L`), causing frequent 3-key rollover ghosting on standard laptop keyboards.
- **Why it is wrong:**
  - Special strikes in fast MMA exchanges should trigger reliably without accidentally throwing wild hooks/uppercuts or failing to register due to hardware keyboard ghosting.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.readStrike()` (line 410) requires exact same-frame `lb && rb` with zero chord-release grace window, and `src/input.js` (line 51) binds `LB`/`RB` to `KeyU`/`KeyO` on the same right-hand cluster as `J/I/K/L`.
- **Suggested fix:**
  - Add an ~`80 ms` `LB+RB` chord-release grace window in `readStrike()` (`line 410`) and bind a single dedicated keyboard modifier (e.g., `KeyH` or `AltLeft`) for MMA specials alongside `LB + RB`.

---

## 2026-12-27 (Pass 4) — v0.12.301 (`1131237`)

> **Review method:** Code-only and Node.js kinematic audit of `origin/main` (`v0.12.301`, `1131237`) across `src/body.js`, `src/fighter.js`, `src/grapple.js`, `src/mocap.js`, `src/moves.js`, `src/arena.js`, `src/game.js`, `src/net.js`, and `src/input.js` (browser playtest skipped; continuing code-audit workflow from Pass 3).
> **Status updated as of v0.12.308 (`321d646`):** Kickboxing — 2 fixed, 3 partially fixed (still open); MMA — 1 fixed, 3 partially fixed (still open), 1 regressed (broken `pounce()` clamp).

---

### Kickboxing

#### 1. [STILL OPEN — PARTIALLY FIXED] Bouncy Moving Step (`v0.12.297`) Sends Both Feet Airborne for ~50% of Walking, With `5.3 cm` Planted-Foot Lift and `20 mm` Landing Slide

> *v0.12.308 check:* **Partially improved, still open.** `HFE = .85` (`src/fighter.js`, lines 981, 1213) reduced forward slide (`20.1 → 13.7 mm`) and sideways slide (`18.9 → 15.3 mm`), **but** raised backpedal slide (`9.3 → 16.2 mm`) and left `lap = .65 * pu + MVL * hbs` (`line 1002`) unchanged (`50.7% / 48.6%` double-air, `5.1–5.3 cm` planted IK miss). Tracked in Pass 5 Kickboxing #1.

- **What you saw:**
  - Still unchanged in `v0.12.301`: simulating steady-state movement (`hopTick` + `updateFeet`) at `2.2 m/s`:
    - **Forward walk:** both feet are simultaneously scheduled off the floor (`ft[0].t < 1 && ft[1].t < 1`) for **`50.7%`** of frames (`71/140`), with both ankles simultaneously `> 11.5 cm` above the mat for **`30.7%`** of frames, pelvis bobbing `7.1 cm` (`91.9–98.9 cm`), planted-foot IK reach miss up to **`5.0 cm`**, and landing-frame slide up to **`20.1 mm`**.
    - **Sideways walk:** **`48.6%`** double-air (`27.9%` both ankles `> 11.5 cm`), **`5.3 cm`** planted-foot IK miss, and **`18.9 mm`** landing slide.
- **Why it is wrong:**
  - Real kickboxers bounce rhythmically in place on the balls of their feet, but when translating forward or laterally they use a grounded **push-step** (push off the rear foot while the lead foot glides low, plant the lead foot, then draw the trailing foot up). Spending half of every stride with both feet airborne reads like continuous kangaroo hopping rather than grounded ring footwork.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.updateFeet()` (lines 981–986) sets `lap = ld ? 0 : .65 * pu + MVL * hbs` (`0.80` overlap!), releasing the trailing foot when the lead foot is only 20% through its step so both feet float together for `~0.14 s` every cycle.
  - `src/fighter.js` — `Fighter.buildStand()` (lines 1082–1085, 1194–1195) adds `BOB_H * sin²` on top of `hmv * MVU` (`7.1 cm` swing, pulling planted feet `5.0–5.3 cm` off target) and keeps `ffv` lead active right into touchdown (`20 mm` landing slide).
- **Suggested fix:**
  - Cap moving overlap `lap` at `<= 0.30` (preserving the bouncy feel through grounded knee/ankle flexion `MVD` + heel spring on the planted foot rather than double-air flight), and taper `ffv` lead (`line 1195`) to `0` across `F.t > 0.8` to cut landing slide below `10 mm`.

#### 2. [FIXED] Jab & Punch `softContact()` Has No Pre-Hit Growth Clamp, Causing `120 mm` Mid-Air Glove Pops (Root Cause of 25% of All Kickboxing Big Pops)

> *v0.12.308 check:* **Fixed.** `v0.12.302` added `PGC = .04` pre-hit clamping in `Fighter.strikePose()` (`src/fighter.js`, line 1484), dropping the ducking-opponent jab pop from **`120 → 51 mm`** and more than halving total Kickboxing big pops (`25.3 → 11.9` per 100k frames).

- **What you saw:**
  - `DEVLOG.md` (`v0.12.301`) notes that the single largest source of big pops (`> 110 mm`) in Kickboxing (~25% of all occurrences) is the **jab hand**.
  - Tracing a `jab` against a ducking/closing opponent at `0.80 m` frame-by-frame exposes the exact mechanism:
    - `f = 3` (`ph = 0`, `t = 0.067 s`): `cD = 55 mm`, hand at `(0.121, 1.503)`.
    - `f = 4` (`ph = 0`, `t = 0.083 s`, `!st.hit`): `softContact()` spikes `cD` from **`55 mm → 145 mm` (`+90 mm` in a single frame)**, yanking the glove **backward** (`x: 0.121 → 0.109`) and **`+11.0 cm` straight up in 16 ms** (`103 mm/frame²` pop).
    - `f = 5` (`ph = 1`, `t = 0.100 s`): `cD` drops back to `110 mm` while `e` jumps to `0.92`, snapping the glove forward again at **`120 mm/frame²`**.
- **Why it is wrong:**
  - When a real boxer's jab grazes a slipping/ducking opponent's head or high guard, the forearm deflects smoothly along the glancing path—it never teleports 11 cm upward in one frame and whips back 8 cm horizontally the next frame.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.strikePose()` (lines 1460–1467): unlike kicks (where `v0.12.300` added `GRW = .8` growth damping on line 1649), punch `softContact()` has **no growth clamp** (`line 1462` only lerps when `cD.lengthSq() > D.lengthSq()`, i.e. shrinking) and **no pre-hit step cap** (`line 1466` only clamps `dd` when `st.ph === 2 || st.hit`). Because punching hands use `wl[i] = Infinity` (zero spring smoothing), the full single-frame `softContact()` jump lands directly on `J[HAL]` / `J[HAR]`.
- **Suggested fix:**
  - In `Fighter.strikePose()` (lines 1461–1467), apply a per-frame `dd` step cap (`<= 0.04–0.05 m`) and/or growth blend (`D.lerp(cD, 1 - GRW_H)`) during `st.ph < 2 && !st.hit` as well, so fast jabs and crosses deflect smoothly off a moving head or guard without `100–120 mm` glove pops.

#### 3. [STILL OPEN — PARTIALLY FIXED] Mocap Kicks & `v0.12.300–301`: `KTA` Still Leaves `34°–43°` Standing Knee Twist, `clipLimb` Pulls `fkick` `9.1 cm` Into Chest, and `rkick` Still Pops `143 mm`

> *v0.12.308 check:* **Improved, partially open.** `v0.12.303` (`KTW = 2.5`, `src/fighter.js:1378` + `s360` knee rotation, `line 313`) cut `rteep` (`37.7° → 29.3°`), `fkick` (`33.8° → 26.8°`), and `bsk` (`43.2° → 21.9°`), and `v0.12.305` (`line 1622`) cut `rkick` pop (`143 → 99–108 mm`). **Still open:** `rhead` retraction standing-knee twist still hits `39.2°` (`teep 32.0°`) and `clipLimb()` (`line 1324`) still pulls `fkick` `9.8 cm` into the chest on retraction. Tracked in Pass 5 Kickboxing #2.

- **What you saw:**
  - **Residual standing knee twist (`v0.12.301` `KTA = .35`):** While `rteep` dropped from `73.3° → 37.7°`, standing knee-to-foot horizontal twist still exceeds the intended `20°` ceiling on **`rteep` (`37.7°`)**, **`rhead` (`39.4°`)**, **`fkick` (`33.8°`)**, and non-mocap **`bsk` (`43.2°`)**.
  - **Post-contact clipping:** `clipLimb()` (`src/fighter.js`, lines 1305–1306) still runs *after* `strikePose()`, pulling `fkick`'s foot **`9.1 cm` inside the opponent's chest** during retraction (`ph = 2, f = 31`), while `teep` (`7.7 cm`) and `rteep` (`6.9 cm`) still penetrate at `ph = 1` (`0.95 m`).
  - **Low-kick impact pop:** `rkick` (`KFL = [1.8, .88, .5]`) still spikes to **`143 mm/frame²`** foot acceleration on `ph = 1, f = 15`.
- **Why it is wrong:**
  - The standing knee and toes form a single hinge plane and should stay within ~`15°–20°` on every kick; a retracting jumping front kick shouldn't clip 9 cm through the opponent's ribcage; and a low kick should follow through smoothly rather than braking at `143 mm/frame²` in one frame.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.clipArms()` (line 1361) scales the excess knee-angle correction by `* w` (`m = Math.max(0, Math.abs(a) - KTA) * Math.sign(a) * w`), where `w = 0.54–0.72`, leaving `28%–46%` of the excess twist uncorrected! Meanwhile non-mocap `bsk` never runs `KTA` at all.
  - `src/fighter.js` — `Fighter.buildStand()` (lines 1305–1306) still invokes `clipLimb()` after `strikePose()`'s `softContact()`/`shinContact()`, and `kickPhase()` (lines 577–580) retains `KFL = [1.8, .88, .5]` with the `8` braking exponent cap.
- **Suggested fix:**
  - Remove `* w` from the `KTA` clamp on line 1361 (or apply the `KTA = 0.35` standing knee-to-toe clamp unconditionally to all kicks in `buildStand()` after `clipArms()`, covering `bsk` as well).
  - Run a lightweight `softContact()` clamp on `P.f[st.li]` after `clipLimb()` on line 1306, and soften `KFL` (`[1.35, .82, .5]`) + cap the `ph = 1` exponent around `4`.

#### 4. [FIXED] New `headUp()` (`v0.12.301`) Twists the Head `40°–74°` Sideways/Upside-Down During Knockdown Stand-Ups (`jb.rise`)

> *v0.12.308 check:* **Fixed.** `v0.12.302` added `|| !!this.jb` to `rg` in `Fighter.headUp()` (`src/fighter.js`, line 2114), dropping `jb.rise` head-roll twist from `39.9°–74.1°` down to **`0.0°–0.8°`**.

- **What you saw:**
  - `v0.12.301`'s `Fighter.headUp()` (`src/fighter.js`, lines 2070–2078) completely fixed standing hit/slip/kick head roll (`0.0°` error on `fk.hr`, slips, and `kickHead`).
  - **New regression on knockdown get-ups (`jb.rise`):** When a fighter recovers from supine on the canvas, the rendered head twists dramatically sideways/upside-down relative to the chest/shoulders during the first ~`0.25 s` of rising:
    - Backward KD facing away (`supine head-toward`): **`74.1°` head-roll twist** (`f = 7, u = 0.17`).
    - Sideways KD (`+90°`): **`61.4°` head-roll twist** (`f = 9, u = 0.21`).
    - Supine head-away: **`39.9°` head-roll twist** (`f = 2, u = 0.06`).
- **Why it is wrong:**
  - As a real fighter pushes off the canvas after a knockdown, their head stays aligned with their neck/shoulders (tilted up slightly to track the opponent)—it never rolls `60°–74°` sideways out of alignment with the torso while lying on their back.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.headUp()` (lines 2071–2073) only uses the chest-axis fallback (`else`) when `rg = (this.state === 'down' || this.state === 'ko')`, **omitting `this.jb`**. As soon as `getUp()` switches `this.state = 'stand'` and resets `this.pose` to the final upright stance, `headUp()` computes `t = (0, 1, 0) * pose.nk * pose.sp * pose.pq ≈ (0, 1, 0)` (vertical world UP) while `this.J` is still supine on the mat (`NOSE - HEAD` pointing nearly straight UP!). Projecting upright `(0, 1, 0)` onto near-vertical `NOSE - HEAD` points `t` sideways or backward relative to the supine shoulders.
- **Suggested fix:**
  - Change line 2071 to `rg = this.state === 'down' || this.state === 'ko' || !!this.jb` (or interpolate `t` from `J[SHL] - J[SHR]` whenever `this.jb` is active). The existing `HUW = 14 rad/s` slew limiter on line 2077 will smoothly hand off to `this.pose` once `jb` finishes.

#### 5. [STILL OPEN — PARTIALLY FIXED] Spinning Strikes (`sbf`, `bsk`) Still Skate the Pivot Foot `54.7 cm` Flat on the Mat, and `ArrowDown` Still Pre-Ducks Frame 0 (Plus `LKF` Omits `sbf`)

> *v0.12.308 check:* **Mostly fixed, partially open.** `v0.12.302` fixed the flat pivot skate with a ball-of-foot pivot (`sp.pb`, `PVB = .12`, `PVL = .035`, `src/fighter.js:309–310`, cutting toe drift to `1.4 / 4.1 cm` with `10.5–11.5 cm` heel lift) and added `|| this.strike.d.s360` to `LKF` (`line 320`). **Still open:** `ArrowDown` still launches frame 0 of `obliq`/`rknee` from full duck (`lean.y = -0.92`, `pelY = 83.6 cm`), and `bsk`/`sbf` pivot ankle IK miss reaches `5.4–6.4 cm`. Tracked in Pass 5 Kickboxing #3 & #5.

- **What you saw:**
  - Both `sbf` and `bsk` still orbit the pivot foot (`L.p`) **`54.7 cm` flat at `y = 0.07 m`** without lifting (`src/fighter.js`, lines 293–298).
  - Although `LKF = 30` (`v0.12.301`, `src/fighter.js`, line 302) doubled duck-recovery speed on `d.limb === 'f'` (`+5f` `lean.y` `-0.26 → -0.08`), frame 0 of `obliq`/`rknee` still launches from full duck (`lean.y = -0.92`, `pelY = 83.6 cm`), and `line 302` omits `this.strike.d.s360`—leaving Spinning Back Fist (`LT + RS↓ + Y`, `d.limb === 'h'`) on the slower `15` recovery rate.
- **Why it is wrong:**
  - A real kickboxer pivots on the ball of the lead foot in place (or takes a small lifted step) rather than skating 55 cm flat across the canvas; and knees, oblique kicks, and spinning backfists should launch upright rather than starting crouched at `83.6 cm` pelvis height.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.updateStand()` (lines 293–298) shifts the spin center 30% off `L.p` and drags `L.p` flat on `y = 0.07`; line 302 checks `this.strike.d.limb === 'f'` without `|| this.strike.d.s360`, and `startStrike()` leaves `this.lean.y` undamped on frame 0.
- **Suggested fix:**
  - Pivot `s360` directly on `L.p` (or add a small `+4–6 cm` pivot-hop arc on `L.p.y`), add `|| this.strike.d.s360` to the `LKF` check on line 302, and damp `this.lean.y *= 0.35` on `startStrike()` for `d.limb === 'f' || d.s360`.

---

### MMA

#### 1. [STILL OPEN — PARTIALLY FIXED] Ground Transitions Still Clip `14.5–28.1 cm` Through Torsos & Thighs — `MOUNT → SIDE` Still Missing From `ARC`/`ARCP`

> *v0.12.308 check:* **Partially improved, still open.** `v0.12.303` added `MOUNT.top.SIDE` to `ARC` (`src/grapple.js:168`) and `SIDE.bot.HALF` to `ARCP` (`line 188`), and `v0.12.307` retuned `BACK → MOUNT`. **Still open:** full runtime simulation shows all 19 non-standup transitions still exceed `15 cm` peak clip (`MOUNT → BACK` `29.8 cm`, `HALF` sweep `28.6 cm`, `BACK → MOUNT` `25.9 cm`), `MOUNT.top.SIDE` and `SIDE.top.HALF` are still missing from `ARCP`, and `SIDE.top.MOUNT` (`line 157`) still applies `-0.15 m` downward on the right foot. Tracked in Pass 5 MMA #2.

- **What you saw:**
  - Unchanged in `v0.12.301` (`src/grapple.js` untouched):
    - **`MOUNT → SIDE` (`사이드로`)** has **no `ARC` or `ARCP` entry at all** (`16.6 cm` thigh-through-thigh penetration at `u = 0.40`).
    - **`SIDE → HALF`** (`16.0 cm`) and **`SIDE.bot → HALF`** (`16.4 cm`) lack `ARCP` entries during the struggle preview.
    - Existing `ARC` transitions still clip severely: **`MOUNT.bot → GUARD` sweep (`28.1 cm`)**, **`HALF.bot → HALF` sweep (`23.3 cm`)**, **`MOUNT → BACK` (`23.3 cm`)**, **`BACK → MOUNT` (`23.3 cm`)**, **`GUARD.bot → MOUNT` sweep (`23.0 cm`)**, **`SIDE.bot → GUARD` (`20.1 cm`)**, **`GUARD → SIDE` (`16.8 cm`)**, **`GUARD → HALF` (`16.4 cm`)**, **`HALF → MOUNT` (`15.9 cm`)**, and **`SIDE → MOUNT` (`14.8 cm`)** where `ARC['SIDE.top.MOUNT']` (`line 150`) still pushes Top's right foot `-0.15 m` downward into the mat instead of lifting it over Bottom's waist.
- **Why it is wrong:**
  - Real MMA/BJJ transitions clear the opponent's hips/torso physically—high-stepping over the midsection on `SIDE ↔ MOUNT` / `HALF → MOUNT`, opening the guard legs early on `GUARD → SIDE/HALF`, and rolling over the shoulder on sweeps.
- **Likely cause:**
  - `src/grapple.js` — `ARC`/`ARCP` (lines 141–180) omit `MOUNT.top.SIDE` (and `SIDE.*.HALF` in `ARCP`) and rely on small static offsets on top of straight-line `Pose.toward()` interpolation, with `-0.15` downward foot offset on `SIDE.top.MOUNT`.
- **Suggested fix:**
  - Add `MOUNT.top.SIDE` to `ARC`/`ARCP` (and `SIDE.top.HALF` / `SIDE.bot.HALF` to `ARCP`), replace the downward `-0.15` foot offset on `SIDE ↔ MOUNT` / `HALF → MOUNT` with a true high-step clearance arc (`Q.f[crossing].y += 0.38..0.45 m`, `Q.kp[crossing].y += 0.6`), and add a brief torso-capsule repulsion pass during sweeps (`swT`).

#### 2. [STILL OPEN — PARTIALLY FIXED] Static `BACK` (`11.4 cm` Shin-Through-Thigh), `CLINCH` (`5.7 cm` Chest + `20.5 cm` Forehead Clip), `MOUNT` (`6.9 cm`), and 6 Submissions (`5.2–8.5 cm`) Still Interpenetrate

> *v0.12.308 check:* **Static positions fixed; 6 submissions still open.** `v0.12.303` eliminated static `BACK` (`11.4 → 0.0 cm`), `MOUNT` (`6.9 → 1.9 cm`), and `CLINCH` (`5.7 → 0.0 cm` chest, head `20.5 → 26.5 cm`, `src/grapple.js:70, 90, 94–95`). **Still open:** 6 submissions with `SUBP` still clip `5.2–8.5 cm`, with `BACK` Body Triangle Armbar worsening `7.0 → 8.2 cm`. Tracked in Pass 5 MMA #3.

- **What you saw:**
  - Unchanged in `v0.12.301` (`src/grapple.js` untouched):
    - **Static `BACK`:** Top's shins cut **`11.4 cm`** through Bottom's thighs (`3.1 cm` bone-centerline distance).
    - **Static `CLINCH`:** `±0.27 m` spacing with zero lateral head offset yields **`5.7 cm` chest-into-chest overlap** (`24.3 cm`) and **`20.5 cm` head-center distance** (forehead-into-forehead clip).
    - **Static `MOUNT`:** `6.9 cm` torso-torso overlap (`23.1 cm`).
    - **Submissions with `SUBP`:** **`SIDE` Arm Triangle (`8.5 cm`)**, **`HALF` bot Kimura (`7.1 cm`)**, **`BACK` Body Triangle Armbar (`7.0 cm`)**, **`SIDE` Americana (`6.4 cm`)**, **`GUARD` bot Kimura (`5.3 cm`)**, and **`MOUNT` Armbar (`5.2 cm`)** still interpenetrate.
- **Why it is wrong:**
  - Real back-control hooks tuck cleanly inside the inner thighs/hip crease; clinch fighters angle ear-to-ear (~`0.64 m` apart) instead of colliding foreheads and chests; and side-control locks/chokes pressure the far shoulder rather than sinking `6–8.5 cm` through the ribcage.
- **Likely cause:**
  - `src/grapple.js` — `buildPos()` `case 'BACK'` (lines 80–91) routes Top's shins across Bottom's thighs; `case 'CLINCH'` / `clinchPose()` (lines 93–95, 314–316) keeps `±0.27 m` spacing and centered `hq`; `subPose()` / `SUBP` (lines 184–194, 265–305) leave `SIDE` Arm Triangle / Americana pelvices inside the torso capsule radius.
- **Suggested fix:**
  - Widen Bottom's knees in `BACK` (`bp.f` X = `±0.28`, Z = `0.62`) and tuck Top's hooks inside the inner thighs (`±0.10, y = 0.20, z = 0.42`); widen `CLINCH` to `±0.32 m` with `±0.06 m` opposing lateral head offsets (ear-to-ear); and add `+0.08–0.10 m` vertical/lateral pelvis clearance in `SUBP` for `SIDE` Arm Triangle / Americana and `HALF` bot Kimura.

#### 3. [STILL OPEN — PARTIALLY FIXED] Ground & Clinch Elbows Still Whiff `18–27 cm` Short at Impact, and `GUARD` Bot Elbow Silently Turns Into a Short Punch Dealing Full Damage

> *v0.12.308 check:* **Fixed for Guard & Side; Clinch & Half still open.** `v0.12.303` (`ed` deeper elbow lean) and `v0.12.307` (`GUARD` bot collar-tie pull, `src/grapple.js:112–125`) brought `GUARD` top elbow to `15.4 cm` (`min 12.9 cm`), `SIDE` top elbow to `14.8 cm` (`min 10.2 cm`), and `GUARD` bot elbow to a **`13.3 cm` true elbow**. **Still open:** `CLINCH` top/bot elbows stop `19.6 / 23.1 cm` short (hand closer at `17.5 / 20.7 cm`), `HALF` top elbow stays `18.3 cm` short, and `MOUNT` bot punch stays `18.5 cm` short. Tracked in Pass 5 MMA #4.

- **What you saw:**
  - Unchanged in `v0.12.301` (`src/grapple.js` untouched): multi-frame simulation of `Grapple.update()` + `gsArm()` shows ground/clinch elbows still miss in empty air at the hit frame (`gs.t >= st`):
    - **`GUARD` top elbow:** **`24.1 cm`** from head center (`min 19.3 cm`).
    - **`SIDE` top elbow:** **`25.0 cm`** at hit (`min 18.5 cm`).
    - **`HALF` top elbow:** **`20.8 cm`** at hit (`min 19.7 cm`).
    - **`CLINCH` top / bot elbow:** **`22.9 cm` / `27.1 cm`** at hit (hand is still closer at `15.2 / 18.3 cm`).
    - **`GUARD` bot elbow:** `gs.far = true` (`lines 111–112`) silently converts the elbow into a short punch (`20.9 cm` away at hit) while `gsHit()` deals full unconditional elbow damage.
- **Why it is wrong:**
  - Real MMA ground elbows drop the chest low enough to drive the point of the elbow onto the opponent's brow/cheek, clinch elbows step the shoulder into the jaw, and bottom Guard elbows break Top's posture down with a collar tie before slashing—never swinging 20–25 cm short in air while opening cuts.
- **Likely cause:**
  - `src/grapple.js` — `gsArm()` (lines 111–128) raises `tgt.y += .13` on top elbows, caps `lean` at `1.0` (`0.45` bottom), and computes `H` from `S + DIM.up * dir` while the shoulder remains `45–50 cm` away; `updateGS()` (line 412) triggers `gsHit()` purely on a timer (`gs.t >= st`) before spring lag (`blendK = 9`) finishes leaning in.
- **Suggested fix:**
  - Lower the top-elbow `tgt.y` offset (`+0.13 → +0.05 m`), drop Top's pelvis/chest closer during `GUARD`/`HALF`/`SIDE` elbows (and step the shoulder forward in `CLINCH`), have `GUARD` bot elbows pull Top's posture forward (`o.tp.sp`) with the non-striking hand instead of setting `gs.far = true`, and sync `gsHit()` to peak reach (~`+0.04 s`).

#### 4. [FIXED] New `headUp()` (`v0.12.301`) Twists the Head `40°–74°` During Ground Stand-Ups (`jb.rise`) and `46.8°` on `SIDE` Takedown Falls (`jb.fall`), and Ignores `grappleHitSnap()`

> *v0.12.308 check:* **Fixed.** `v0.12.302` added `|| !!this.jb` to `rg` in `Fighter.headUp()` (`src/fighter.js`, line 2114), eliminating both `jb.rise` (`39.9°–74.1° → 0.0°–0.8°`) and `jb.fall` (`46.8° → 0.0°`) head-roll twists.

- **What you saw:**
  - While `v0.12.301`'s `Fighter.headUp()` (`src/fighter.js`, lines 2070–2078) restored standing and static-grapple head roll, **it introduces severe head-roll twists during MMA transitions and falls**:
    - Ground stand-ups (`separate()` → `jb.rise`): bottom fighter's head twists **`39.9°–74.1°`** sideways/upside-down relative to the shoulders while pushing off the mat.
    - Takedown fall into `SIDE` control (`jb.fall`): attacker's head twists **`46.8°`** mid-fall (`f = 24`).
    - Ground-and-pound hit recoil (`grappleHitSnap()`, `lines 1828, 2081–2093`): rotates `J[HEAD]`/`J[NOSE]` directly around `J[CHE]` without updating `this.pose`, leaving `headUp()` reading the un-snapped `this.pose` up-vector.
- **Why it is wrong:**
  - A grappler's head should stay anatomically aligned with their neck/shoulders while falling from a takedown, rising via technical stand-up, or snapping back from ground-and-pound—never twisting `47°–74°` sideways out of sync with the torso.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.headUp()` (lines 2071–2073) checks only `rg = this.state === 'down' || this.state === 'ko'`, omitting `this.jb`. During `jb.rise` and `jb.fall`, `this.pose` is already at the final destination pose while `this.J` is mid-transition, so `pose.pq * pose.sp * pose.nk * (0,1,0)` projects at a `40°–74°` wrong angle onto the live `J[NOSE] - J[HEAD]`.
- **Suggested fix:**
  - Set `rg = this.state === 'down' || this.state === 'ko' || !!this.jb` in `Fighter.headUp()` (`line 2071`) so any `jb` fall/rise tracks the live chest shoulders (`J[SHL] - J[SHR]`), and apply `grappleHitSnap()`'s `_fq` rotation to `this.hup` (or compute `t` after `grappleHitSnap` rotates it).

#### 5. [REGRESSED — BROKEN CLAMP IN v0.12.302] MMA `LB + RB` Special-Move Chord Conflicts With Hook/Uppercut Modifiers, and `Game.pounce()` Still Warps Cage-Side Knockdowns `1.0 m` Inward

> *v0.12.308 check:* **Regressed on `Game.pounce()`, still open on `LB + RB` chord.** `v0.12.302` (`e600c82`) added `cageYaw` + `arenaClamp(c, .7)` in `src/game.js:119`, **but accidentally put `A.x = c.x; A.z = c.z;` inside the `//` inline comment**, leaving `Game.pounce()` completely unclamped and spawning cage-side knockdown chases **`49.9 cm` outside the octagon wall**! MMA `LB + RB` chord (`src/fighter.js:410`, `src/input.js:51`) is also unchanged. Tracked in Pass 5 MMA #1 & #5.

- **What you saw:**
  - Unchanged in `v0.12.301`:
    - Triggering MMA specials via **`LB + RB`** (keyboard **`U + O`**) + **`RS↓`/`RS↑`** (`ArrowDown`/`ArrowUp`) + face button (`J/I/K/L`) requires a 4-key simultaneous right-hand chord (`U + O + ArrowDown + L`) where pressing/releasing `LB` or `RB` 1 frame apart fires an unintended Hook/Uppercut and standard keyboards ghost 3+ simultaneous keys.
    - `Game.pounce()` (`src/game.js`, lines 112–115) still uses raw `yaw: a.yaw + PI` and `arenaClamp(c, 1.0)`, warping cage-side knockdown chases up to **`0.65 m` back toward center octagon** instead of pinning the downed fighter along the fence like `Game.takedown()` (`lines 92–98`).
- **Why it is wrong:**
  - Chasing a hurt opponent down against the cage should result in cage-side ground-and-pound against the fence, not teleporting 65 cm inward; and 4-key same-hand chords cause frequent mis-inputs in fast exchanges.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.readStrike()` (line 394) checks exact simultaneous `lb && rb` with no chord-grace window (`src/input.js`, line 51 maps `LB`/`RB` to `U`/`O` on the same hand as `J/I/K/L`).
  - `src/game.js` — `Game.pounce()` (lines 113–114) was not updated with `Game.takedown()`'s cage-parallel yaw search and `0.7 m` clamp.
- **Suggested fix:**
  - Reuse `Game.takedown()`'s cage-parallel yaw search and `0.7 m` clamp inside `Game.pounce()` (`src/game.js`, lines 112–115).
  - Add an ~`80 ms` `LB+RB` chord-release grace window in `readStrike()` and bind a single dedicated keyboard modifier (e.g., `KeyH` or `AltLeft`) for MMA specials.

---

## 2026-12-27 (Pass 3) — v0.12.299 (`4bba6a2`)

> **Review method:** Code-only and Node.js kinematic audit of `origin/main` (`v0.12.299`, `4bba6a2`) across `src/body.js`, `src/fighter.js`, `src/grapple.js`, `src/mocap.js`, `src/moves.js`, `src/arena.js`, `src/camera.js`, `src/game.js`, and `src/input.js` (browser playtest skipped per request).
> **Status updated as of v0.12.301 (`1131237`):** Kickboxing — 1 fixed, 3 partially fixed (still open), 1 still open; MMA — 1 partially fixed (still open), 4 still open.

---

### Kickboxing

#### 1. [STILL OPEN — PARTIALLY FIXED] New Human Rig (`src/body.js`) Discards All Independent Head Roll (`fk.hr`, Slips, Rocked Tilt, and `v0.12.288` `kickHead`)

> *v0.12.301 check:* **Fixed for standing/kicks, new regression on `jb.rise`.** `Fighter.headUp()` (`src/fighter.js`, lines 2070–2078) + `Mannequin.update(Jt, hu)` (`src/body.js`, line 469) + `Net` sync (`src/net.js`, line 193) completely restored standing hit roll (`0.0°` error), slip roll, rocked roll, and `kickHead` tilt. **However**, omitting `this.jb` from `rg` (`line 2071`) twists the head `39.9°–74.1°` during knockdown get-ups (`jb.rise`). Tracked in Pass 4 Kickboxing #4.

- **What you saw:**
  - Directly evaluating `solvePose()` (`src/body.js`, lines 329–332) into `Mannequin.update()` (`src/body.js`, line 469) on the new `v0.12.295` human mesh shows that **100% of head Z-roll relative to the chest is visually erased** on the rendered head, eyes, and hair shells:
    - Heavy hook / head-kick impact roll (`fk.hr = 0.45 rad` / `25.8°`): intended head roll `-25.4°` → **rendered `0.0°`** (`25.3°` error).
    - Lateral slip roll (`lat * 0.2`): intended `-11.0°` → **rendered `0.0°`**.
    - Rocked stagger roll (`rk * 1.6`): intended `-19.6°` → **rendered `0.0°`**.
    - Roundhouse kick torso lean (`39.7°` sideways chest tilt): `kickHead()` (`v0.12.288`, `HTL = 0.45`) intends `17.2°` head tilt, **yet `Mannequin.update()` renders `35.0°`** (`17.9°` roll discrepancy, locking the head's roll rigidly to the leaning shoulders).
- **Why it is wrong:**
  - When a real kickboxer takes a hook or high kick to the jaw, the skull rolls sharply sideways off the neck; when slipping or leaning into a roundhouse kick, the vestibulo-ocular reflex stabilizes the head ~40–50% flatter than the torso to keep the eyes level on the opponent. Locking the skull's X-axis rigidly to the ribcage makes the new realistic human head look bolted to the shoulders—and undoes both Pass 1 #5's hit-roll fix and `v0.12.288`'s `kickHead()` work—while approaching a `frameZX` flip singularity whenever the head yaws near `90°` relative to the chest.
- **Likely cause:**
  - `src/body.js` — `solvePose()` (lines 331–332) reduces the solved head quaternion `_hq` to only two points (`J.HEAD` and `J.NOSE = HEAD + _hq * (0, 0, 0.12)`). Rotating `(0, 0, 0.12)` around Z produces zero change to `NOSE - HEAD`.
  - `src/body.js` — `Mannequin.update()` (line 469) then reconstructs `b.head.quaternion` via `frameZX(Jt[J.NOSE] - Jt[J.HEAD], _bc, b.head.quaternion)` where `_bc` is the **chest's X-axis** (`qC * (1, 0, 0)`), forcing the skull's lateral axis to remain coplanar with the shoulders.
- **Suggested fix:**
  - Pass the full solved world head quaternion `_hq` (or store a third head-up vector / `headQ` on `Fighter` and propagate it through `solvePose()` / `jb` / `Ragdoll`) directly into `Mannequin.update()` instead of calling `frameZX(NOSE - HEAD, chestX)`, restoring full 3-DOF head pitch/yaw/roll with zero `90°` gimbal singularity.

#### 2. [STILL OPEN] Bouncy Moving Step (`v0.12.297`) Sends Both Feet Airborne for ~50% of Walking, With `5.3 cm` Planted-Foot Lift and `20 mm` Landing Slide

> *v0.12.301 check:* **Still open** (unchanged; queued in `DEVLOG.md`). Tracked in Pass 4 Kickboxing #1.

- **What you saw:**
  - Simulating steady-state `v0.12.297` movement (`hopTick` + `updateFeet`) at full walking speed (`2.2 m/s`):
    - **Forward walk:** both feet are simultaneously scheduled off the floor (`ft[0].t < 1 && ft[1].t < 1`) for **`50.7%`** of frames (`71/140`), both ankles stay simultaneously `> 11.5 cm` above the mat for **`30.7%`** of frames, pelvis height swings `7.1 cm` (`91.9–98.9 cm`), planted-foot IK reach miss reaches **`5.0 cm`**, and landing-frame horizontal slide reaches **`20.1 mm`**.
    - **Sideways walk:** **`48.6%`** double-air (`27.9%` both ankles `> 11.5 cm`), **`5.3 cm`** planted-foot IK miss, and **`18.9 mm`** landing slide (matching `DEVLOG.md`'s jump from `13 → 22 mm`).
- **Why it is wrong:**
  - Real kickboxers bounce lightly on the balls of their feet in place, but when moving forward or laterally across the ring they use a grounded **push-step**—driving off the trailing foot while the lead foot glides low, planting the lead foot before drawing the trailing foot up. Spending half of every stride with both feet airborne turns crisp ring footwork into continuous kangaroo hopping and leaves the fighter disconnected from the canvas whenever a strike starts mid-step.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.updateFeet()` (lines 981–986) sets `lap = ld ? 0 : .65 * pu + MVL * hbs` (`0.65 + 0.15 = 0.80` overlap!), releasing the trailing foot when the lead foot is only 20% through its arc so both feet spend ~`0.14 s` airborne together every step cycle.
  - `src/fighter.js` — `Fighter.buildStand()` (lines 1082–1085, 1194–1195) stacks `BOB_H * sin²` on top of `hmv * MVU` (`7.1 cm` vertical swing, pulling planted feet `5.0–5.3 cm` off target) and applies `ffv` lead right up to touchdown, driving the `20 mm` landing-frame slide.
- **Suggested fix:**
  - Reduce moving foot overlap `lap` to `<= 0.30` (keep at least one foot planted through >=70% of each stride), generate the moving bounce from grounded knee/ankle flexion (`MVD` dip + grounded heel lift) rather than double-air flight, and taper `ffv` lead (`line 1195`) to `0` across `F.t > 0.8` to eliminate landing-frame slide.

#### 3. [STILL OPEN — PARTIALLY FIXED] Mocap Kicks & `v0.12.299` Acceleration Curves: `clipLimb` Bypasses Contact on Retraction (`10.3 cm` Chest Clip on `fkick`), `rteep` Twists Standing Knee `73.3°`, and Low Kick Spikes to `143 mm` Pop

> *v0.12.301 check:* **Improved, partially open.** `v0.12.300` (`GRW = .8`, `XKD = .3`) cut KB big pops (`34 → 25` per 100k) and `v0.12.301` (`KTA = .35`, `src/fighter.js:1361`) cut `rteep` standing knee twist (`73.3° → 37.7°`). **Still open:** scaling `KTA` by `* w` leaves `34°–43°` twist (`rteep`, `rhead`, `fkick`, `bsk`), `clipLimb` still runs after `strikePose` (`fkick 9.1 cm` retraction clip), and `rkick` still pops `143 mm`. Tracked in Pass 4 Kickboxing #3.

- **What you saw:**
  - **Post-contact penetration (`fkick`, `teep`, `rteep`):** During Jumping Front Kick (`fkick`) retraction (`ph = 2`), the kicking foot cuts **`10.3 cm` straight inside the opponent's torso/chest** (`teep` `6.9 cm`, `rteep` `5.7 cm` at `ph = 1`).
  - **Standing knee inversion (`rteep`):** On Rear Teep (`Kicking_2`), the standing left knee points **42° inward** (`kp = (0.70, -0.64)`) while the standing toes point **43° outward** (`td = (0.52, +0.48)`), holding a **`73.3°` standing knee-to-foot twist** across 19 consecutive frames (and `rhead`/`rbody`/`swk`/`fkick` still twist `39.7°–44.3°`).
  - **Impact foot pop (`v0.12.299` `KFL`/`KFK`/`KFF`):** Low kick (`rkick`) spikes to **`143 mm/frame²`** foot acceleration at impact (`ph = 1, f = 15`), matching `DEVLOG.md`'s report that Kickboxing big pops (`>110 mm`) **nearly doubled from `16–18` to `34` per 100k frames** in `v0.12.299`.
- **Why it is wrong:**
  - A retracting kick must clear around or drop off the opponent's torso rather than passing 10 cm through their ribs; a standing leg's knee and toes must track in the same anatomical hinge plane (never cross-twisted 73°); and accelerating a low kick into a hard `ph = 1` braking curve produces a sharp robotic ankle jerk at impact instead of clean follow-through damping.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.buildStand()` (lines 1305–1306) calls `this.clipLimb(P, st)` **after** `this.strikePose(P, duck)`. Because `softContact()`/`shinContact()` run inside `strikePose()`, `clipLimb()`'s weight surging back up to `0.90` during retraction (`line 1362`) overwrites the contact-clamped `P.f[i]` back toward the raw Mixamo hip-relative trajectory, pulling `fkick`'s foot into the opponent's chest.
  - `src/fighter.js` — `Fighter.clipArms()` (line 1357) overwrites the standing leg's aligned `P.kp[i]` and `P.td[i]` with Mixamo `Kicking_2`'s raw `c.kp[i]` and `c.td[i]`, whose knee pole and toe vector diverge by `>70°`.
  - `src/fighter.js` — `Fighter.kickPhase()` (lines 577–580) uses `KFL = [1.8, .88, .5]`, pushing `st.fS * st.ac / (1 - st.fE)` up against the `8` exponent clamp in `Math.pow(1 - w, ...)`, causing abrupt deceleration within the first 1–2 frames of `ph = 1`.
- **Suggested fix:**
  - Run a final `softContact()`/`shinContact()` pass **after** `clipLimb()` (line 1306) so mocap blending never pulls a kicking foot back inside the opponent's body.
  - In `clipArms()` (line 1357), align standing `P.kp[i]` horizontally with `P.td[i]` (clamping horizontal divergence to `<= 20°`) instead of copying mismatched Mixamo standing knee/toe poles.
  - Soften `KFL[0]` (`1.8 → 1.35`) / `KFL[1]` (`0.88 → 0.82`) and cap the `ph = 1` braking exponent around `4` so kicks accelerate to impact without doubling `>110 mm` ankle/knee pops.

#### 4. [STILL OPEN — PARTIALLY FIXED] Spinning Strikes (`sbf`, `bsk`) Skate the Pivot Foot `54.7 cm` Flat on the Mat, and Keyboard `ArrowDown + K/L` Still Pre-Ducks Into Knees & Oblique Kicks

> *v0.12.301 check:* **Partially improved.** `LKF = 30` (`src/fighter.js`, line 302) doubled duck recovery speed on `d.limb === 'f'`, **but** `sbf`/`bsk` still skate `L.p` `54.7 cm` flat, frame 0 still starts ducked (`lean.y = -0.92`), and `LKF` omits `sbf` (`d.s360`). Tracked in Pass 4 Kickboxing #5.

- **What you saw:**
  - While `sbf` now lifts its rear foot (`9 cm / 5 cm`), **both `sbf` and `bsk` still drag their pivot foot (`L.p`) `54.7 cm` horizontally in a flat circle at `y = 0.07 m`** without ever lifting (`bsk`'s rear foot also sits flat at `7.0 cm` until chambering).
  - Holding `ArrowDown` (`ry = -1`) for `0.15 s` before pressing `K` or `L` (`obliq` / `rknee`) still drops `this.lean.y` to **`-0.92`** (`pelY = 83.6 cm`, full duck) on frame 0 of the strike before popping back upright over the next `~0.1 s`.
- **Why it is wrong:**
  - Real kickboxers throwing a spinning backfist or spinning back kick **pivot in place on the ball of the lead foot** (or take one deliberate lifted step across)—a grounded foot never skates half a meter sideways across the canvas. Likewise, knees and oblique kicks should launch tall through the hips rather than ducking down and snapping upright mid-chamber.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.updateStand()` (lines 293–298) shifts the spin center 30% off `L.p` (`px = L.p.x + (this.pos.x - L.p.x) * .3`) and rigidly orbits `L.p` at `y = 0.07` (`F.t = 1`), producing a `54.7 cm` flat circular drag across the floor.
  - `src/fighter.js` — `Fighter.updateStand()` (line 303) clamps `ry = Math.max(0, ry)` only *after* `this.strike` has already started, while `startStrike()` never damps pre-existing `this.lean.y < 0` on `obliq`/`rknee`/`bsk`/`fknee`.
- **Suggested fix:**
  - For `s360` moves, either pivot directly on `L.p` (managing distance via a brief pre-spin step-back rather than orbiting `L.p` flat on the canvas) or add a deliberate small pivot-hop (`+4–6 cm` arc on `L.p.y`) so the pivot foot breaks mat contact cleanly instead of skating `55 cm`.
  - In `startStrike()`, damp `this.lean.y` immediately (`this.lean.y *= 0.25`) whenever a `d.limb === 'f'` or `d.s360` strike begins so `ArrowDown` doesn't pre-duck knees and oblique kicks.

#### 5. [FIXED] Ring Corner Posts Vanish Completely While Adjacent 4-Strand Ropes Stay 100% Opaque Floating in Mid-Air (`src/arena.js`)

> *v0.12.301 check:* **Fixed.** `Octagon.update()` (`src/arena.js`, lines 239–243) now preserves corner post visibility (`q.po`) from `Math.max(p0.o, p1.o)` whenever an adjacent rope wall is opaque and the post is outside `1–2 m` camera proximity and the central `8°–16°` sightline cone (`Broadcast outside +Z`: `postO = 1.00`, `Shoulder near corner`: `postO = 0.78`).

- **What you saw:**
  - Evaluating `Octagon.update()` (`src/arena.js`, lines 228–238) at standard Broadcast (`x = 0.8, z = 3.3` or `x = 0.0, z = 3.55`) and corner-backed Shoulder (`x = 1.5, z = 3.35`) camera positions:
    - The near-side rope wall `+Z` fades completely (`panel(+Z).o = 0.00`), while the perpendicular wall `+X` remains **`panel(+X).o = 1.00`** (100% opaque).
    - Because the corner post computes `q.o = min(panel(+X).o, panel(+Z).o)² = 0.000` and hides itself (`q.p.visible = q.o > .04`), **the corner post and colored turnbuckle pad disappear completely while all 4 horizontal ropes on the `+X` wall remain 100% solid opaque ending abruptly as chopped-off rods in mid-air**.
- **Why it is wrong:**
  - Ring ropes are tensioned directly into the corner turnbuckles; hiding the corner post whenever *either* adjacent wall fades breaks spatial grounding in every near-rope camera angle.
- **Likely cause:**
  - `src/arena.js` — `Octagon.update()` (line 238) sets `o = Math.min(this.panels[q.a[0]].o, this.panels[q.a[1]].o)` and `q.o = o * o`. As soon as the camera backs behind `+Z` (even centered at `x = 0`, over 3 m away from the corner posts!), both `+Z` corner posts vanish while the `+X` and `-X` ropes stay 100% opaque.
- **Suggested fix:**
  - Compute each ring corner post's opacity from its **own** camera proximity / sightline obstruction (only fading a post when the camera is close to that corner or looking directly past it, or using `Math.max(p0.o, p1.o)` gated by post-to-camera distance) so side-wall ropes stay anchored to visible posts.

---

### MMA

#### 1. [STILL OPEN] Ground Transitions Still Clip `14.5–28.1 cm` Through Torsos & Thighs — Including `MOUNT → SIDE` Missing From `ARC`/`ARCP` Entirely

> *v0.12.301 check:* **Still open** (`src/grapple.js` unchanged; queued in `DEVLOG.md`). Tracked in Pass 4 MMA #1.

- **What you saw:**
  - Auditing all 18 non-standup ground transitions in `GT` (`src/moves.js`) with `ARC`/`ARCP` (`src/grapple.js`, lines 141–180) on `v0.12.299`:
    - **`MOUNT → SIDE` (`사이드로`)** has **no `ARC` or `ARCP` entry at all**, causing **`16.6 cm` thigh-through-thigh penetration** (`u = 0.40`).
    - **`SIDE → HALF`** (`16.0 cm`) and **`SIDE.bot → HALF`** (`16.4 cm`) are **missing from `ARCP`** during the struggle preview.
    - Even transitions *with* `ARC` entries still clip severely mid-transition: **`MOUNT.bot → GUARD` bridge sweep (`28.1 cm` torso-torso)**, **`HALF.bot → HALF` sweep (`23.3 cm`)**, **`MOUNT → BACK` (`23.3 cm`)**, **`BACK → MOUNT` (`23.3 cm`)**, **`GUARD.bot → MOUNT` sweep (`23.0 cm`)**, **`SIDE.bot → GUARD` (`20.1 cm`)**, **`GUARD → SIDE` (`16.8 cm`)**, **`GUARD → HALF` (`16.4 cm`)**, **`HALF → MOUNT` (`15.9 cm`)**, and **`SIDE → MOUNT` (`14.8 cm`)**—where `ARC['SIDE.top.MOUNT']` (line 150) actually applies **`-0.15 m` downward** to Top's right foot instead of lifting it over Bottom's abdomen!
- **Why it is wrong:**
  - Real MMA/BJJ transitions depend on physical clearance: lifting the crossing leg *high over* the opponent's hips/stomach on `SIDE ↔ MOUNT` and `HALF → MOUNT`, opening the guard legs early on `GUARD → SIDE/HALF`, and rolling an opponent *over* the shoulder rather than passing torso-through-torso on sweeps.
- **Likely cause:**
  - `src/grapple.js` — `ARC`/`ARCP` (lines 141–180) apply small static 19-float offsets (`±0.05–0.20 m`) onto linear `Pose.toward()` interpolation; `MOUNT.top.SIDE` is absent from both tables, `SIDE.top.HALF` and `SIDE.bot.HALF` are absent from `ARCP`, and `ARC['SIDE.top.MOUNT']` pushes Top's right foot downward (`-0.15 m`) into the mat rather than clearing Bottom's waist.
- **Suggested fix:**
  - Add `MOUNT.top.SIDE` to `ARC`/`ARCP` (and `SIDE.top.HALF` / `SIDE.bot.HALF` to `ARCP`), replace the downward `-0.15` foot offset on `SIDE ↔ MOUNT` and `HALF → MOUNT` with a true high-step clearance arc (`Q.f[crossing].y += 0.38..0.45 m`, `Q.kp[crossing].y += 0.6`), and add a brief torso-capsule repulsion pass during sweeps (`swT`) so bodies roll around rather than through each other.

#### 2. [STILL OPEN] Static `BACK` (`11.4 cm` Shin-Through-Thigh), `CLINCH` (`5.7 cm` Chest Overlap + Forehead Clip), `MOUNT` (`6.9 cm`), and Remaining Submissions (`5.2–8.5 cm`) Still Interpenetrate

> *v0.12.301 check:* **Still open** (`src/grapple.js` unchanged). Tracked in Pass 4 MMA #2.

- **What you saw:**
  - Measured on settled static positions and all 17 submission slots with `SUBP` (`src/grapple.js`) in `v0.12.299`:
    - **Static `BACK`:** Top's shins still cut **`11.4 cm`** straight through Bottom's thighs (`3.1 cm` centerline distance vs. `14.5 cm` combined shin+thigh radius).
    - **Static `CLINCH`:** Fighters still stand at `±0.27 m` (`0.54 m` apart) with `pitch = 0.38` and zero lateral head offset, producing **`5.7 cm` chest-into-chest overlap** (`24.3 cm`) and **`20.5 cm` head-center distance** (forehead-into-forehead clipping).
    - **Static `MOUNT`:** `6.9 cm` torso-torso overlap (`23.1 cm`).
    - **Submissions with `SUBP`:** While `GUARD` Armbar (`0.5 cm`), `MOUNT` Arm Triangle (`4.2 cm`), and `BACK` RNC (`0.0 cm`) are fixed, **`SIDE` Arm Triangle (`8.5 cm` torso-torso)**, **`HALF` bot Kimura (`7.1 cm` thigh-thigh)**, **`BACK` Body Triangle Armbar (`7.0 cm` shin-thigh)**, **`SIDE` Americana (`6.4 cm` torso-torso)**, **`GUARD` bot Kimura (`5.3 cm`)**, and **`MOUNT` Armbar (`5.2 cm`)** still visibly interpenetrate.
- **Why it is wrong:**
  - Real back-control hooks tuck inside the inner thighs/hip crease rather than bisecting the femurs; real clinch fighters work ear-to-ear (head-to-temple) at ~`0.62–0.66 m` spacing instead of fusing foreheads and chests; and side-control submissions apply chest pressure against the far shoulder/ribcage rather than sinking `6–8.5 cm` inside the opponent's torso.
- **Likely cause:**
  - `src/grapple.js` — `buildPos()` `case 'BACK'` (lines 80–91) sets `tp.f` at `y = +0.27` above `HIPL/R` while Bottom's knees sit at `y ≈ 0.36`, routing Top's shins straight across Bottom's thighs; `case 'CLINCH'` / `clinchPose()` (lines 93–95, 314–316) retains `±0.27 m` spacing and centered `hq`; `subPose()` / `SUBP` (lines 184–194, 265–305) leave `SIDE` Arm Triangle and Americana pelvices too close to `df`'s chest and inherit `BACK`'s shin-thigh clip in Body Triangle Armbar.
- **Suggested fix:**
  - In `BACK`, flex Bottom's knees wider (`bp.f` X = `±0.28`, Z = `0.62`) and tuck Top's hooks cleanly inside the inner thighs (`±0.10, y = 0.20, z = 0.42`) with knees outside Bottom's hips. In `CLINCH`, widen spacing to `±0.32 m` with `±0.06 m` opposing lateral head offsets (ear-to-ear). Add `+0.08–0.10 m` vertical/lateral pelvis clearance in `SUBP` for `SIDE` Arm Triangle / Americana and widen trapped-leg clearance on `HALF` bot Kimura.

#### 3. [STILL OPEN] Ground & Clinch Elbows Still Whiff `18–27 cm` Short of the Head at Impact, and Bottom Guard Elbows Silently Turn Into Short Punches While Dealing Full Damage

> *v0.12.301 check:* **Still open** (`src/grapple.js` unchanged; queued in `DEVLOG.md`). Tracked in Pass 4 MMA #3.

- **What you saw:**
  - Multi-frame runtime simulation of `Grapple.update()` + `gsArm()` (`src/grapple.js`, lines 102–134) shows that even after `gsArm()` added wind-up and folded-arm posture, ground/clinch elbows still stop well short in empty air at the exact impact frame (`gs.t >= st`):
    - **`GUARD` top elbow:** elbow joint is **`24.1 cm`** from Bottom's head center (`min 19.3 cm`, ~`9 cm` visible air gap).
    - **`SIDE` top elbow:** **`25.0 cm`** at hit (`min 18.5 cm`, ~`10 cm` air gap).
    - **`HALF` top elbow:** **`20.8 cm`** at hit (`min 19.7 cm`, ~`6 cm` air gap).
    - **`CLINCH` top / bot elbow:** **`22.9 cm` / `27.1 cm`** at hit—the **hand (`15.2 / 18.3 cm`) is still closer to the head than the elbow**.
    - **`GUARD` bot elbow:** triggers `gs.far = true` (lines 111–112), **silently replacing the elbow button (`LB + X/Y`) with a punch** that still stops **`20.9 cm`** short of Top's head (`min 17.6 cm`), while `gsHit()` (lines 415–434) deals full unconditional elbow damage (`GS_DMG.GUARD.bot.elbow = 4`).
    - Bottom punches in `GUARD` (`23.3 cm`) and `MOUNT` (`19.2 cm`) similarly land full damage while punching empty air.
- **Why it is wrong:**
  - Real MMA ground elbows from Guard, Half, and Side drop the torso low enough to drive the point of the elbow across the opponent's brow/cheek; clinch elbows step the shoulder into the jaw; and bottom Guard elbows break Top's posture down with a collar tie before slashing—never swinging 20–25 cm short in air while opening cuts.
- **Likely cause:**
  - `src/grapple.js` — `gsArm()` (lines 111–128) adds `tgt.y += .13` on top elbows (pushing the target `13 cm` above head center), caps `lean` at `1.0 rad` (`0.45 rad` for bottom), and places the elbow strictly along `S + DIM.up * dir` (`31 cm`) while the shoulder stays `45–50 cm` away; meanwhile `updateGS()` (line 412) fires `gsHit()` purely on a timer (`gs.t >= st`) without accounting for `blendK = 9` spring lag or verifying spatial reach.
- **Suggested fix:**
  - Reduce the `tgt.y` offset on top elbows (`+0.13 → +0.05 m`) and drop Top's pelvis/chest closer during `GUARD`/`HALF`/`SIDE` elbows (and step/rotate the shoulder forward in `CLINCH`) so `|S - tgt| <= 0.35 m` by impact. For `GUARD` bot elbows, pull Top's posture down (`o.tp.sp` pitch forward via Bottom's non-striking hand) instead of setting `gs.far = true` to downgrade into a punch, and delay `gsHit()` by ~`0.04 s` (or sync to peak pose reach) so visual contact matches audio/FX.

#### 4. [STILL OPEN — PARTIALLY FIXED] New Human Mesh (`src/body.js:469`) Also Erases All Grappling & Standing MMA Head Roll (Choke Defense, Clinch Head Position, Takedown/GnP Head Snaps)

> *v0.12.301 check:* **Fixed for static grappling/standing, new regression during `jb` transitions/falls & `grappleHitSnap`.** `headUp()` (`src/fighter.js`, lines 2070–2078) restored standing and static/submission head roll, **but** omitting `this.jb` twists the head `39.9°–74.1°` on ground stand-ups (`jb.rise`) and `46.8°` on `SIDE` takedown falls (`jb.fall`), and ignores `grappleHitSnap()`. Tracked in Pass 4 MMA #4.

- **What you saw:**
  - Because `Mannequin.update()` (`src/body.js`, line 469) reconstructs `b.head.quaternion` via `frameZX(Jt[J.NOSE] - Jt[J.HEAD], chestX)`, **all independent head roll is erased in MMA grappling and stand-up** just as in Kickboxing (Kickboxing #1):
    - Head-position battles in clinch/takedowns, slip/duck roll (`lat * 0.2`), GnP jaw impacts, and submission neck twists (RNC, Arm Triangle, D'Arce, Guillotine) lose their Z-roll relative to the chest.
    - Whenever a grappler's head turns strongly sideways (`75°–90°` relative to the chest, e.g., defending an arm triangle or looking over the shoulder during a scramble/sprawl), `NOSE - HEAD` approaches parallel to `chestX`, making `frameZX`'s cross product `_z × chestX` ill-conditioned and prone to sudden head-roll snaps.
- **Why it is wrong:**
  - Expressive 3-DOF neck pitch, yaw, and roll are essential to reading head pressure on takedowns, chin-tuck / ear-to-shoulder choke defense, and heavy ground-and-pound snaps on the new realistic human model.
- **Likely cause:**
  - `src/body.js` — `solvePose()` (lines 331–332) discards head roll when projecting `_hq` onto `J.HEAD` and `J.NOSE`, and `Mannequin.update()` (line 469) locks `b.head.quaternion`'s horizontal axis to `chestX`.
- **Suggested fix:**
  - Carry the full solved world head quaternion `_hq` (or a head-up marker joint) from `solvePose()` / `jb` / `Ragdoll` into `Mannequin.update()` so `b.head.quaternion` renders true 3-DOF orientation across standing, clinch, takedowns, and submissions.

#### 5. [STILL OPEN] MMA `LB + RB` Special-Move Chord Conflicts With Hook/Uppercut Modifiers, and `Game.pounce()` Still Warps Cage-Side Knockdowns `1.0 m` Inward

> *v0.12.301 check:* **Still open** (`src/fighter.js`, line 394 and `src/game.js`, lines 113–114 unchanged). Tracked in Pass 4 MMA #5.

- **What you saw:**
  - **MMA `LB + RB` specials (`v0.12.290`):** Exposing all 8 Kickboxing specials in MMA via **`LB + RB`** (keyboard **`U + O`**) + **`RS↓`/`RS↑`** (`ArrowDown`/`ArrowUp`) + face button (`J/I/K/L`) requires a 4-key simultaneous chord (`U + O + ArrowDown + L` for Flying Knee, `U + O + ArrowUp + L` for Jumping Front Kick). Pressing or releasing `LB` or `RB` even 1 frame early silently fires a normal **Hook** (`LB`) or **Uppercut** (`RB`), holding `ArrowDown` pre-ducks into `lean.y = -0.92`, and standard laptop keyboards suffer 3-key rollover ghosting on `U + O + Arrow + K/L`.
  - **Cage-side `pounce()` warp (`src/game.js`, lines 112–115):** While `Game.takedown()` (`lines 92–98`) was updated to search for a cage-parallel yaw and tighten margin to `0.7 m`, `Game.pounce()` (chasing a knocked-down opponent into `MOUNT`/`SIDE` GnP) still uses raw `yaw: a.yaw + PI` and **`arenaClamp(c, 1.0)`**, warping cage-side knockdowns up to **`0.65 m` back toward the center** of the octagon.
- **Why it is wrong:**
  - In real MMA, following a hurt opponent down against the cage leads to wall-side ground-and-pound right against the fence (not teleporting 65 cm toward center mat). And a 4-input right-hand modifier chord causes frequent mis-inputs into unintended hooks, uppercuts, or ducks during fast exchanges.
- **Likely cause:**
  - `src/fighter.js` — `Fighter.readStrike()` (line 394) checks exact simultaneous `lb && rb` with zero chord-grace window, and `src/input.js` (line 51) maps both `LB`/`RB` (`KeyU`/`KeyO`) and all four strike buttons (`J/I/K/L`) to the same right-hand cluster.
  - `src/game.js` — `Game.pounce()` (lines 113–114) was not updated alongside `Game.takedown()` (lines 92–98) with cage-parallel yaw search and `0.7 m` clamp.
- **Suggested fix:**
  - Extract `Game.takedown()`'s cage-parallel yaw search + `0.7 m` clamp into a shared helper and call it in `Game.pounce()` (`src/game.js`, lines 112–115) so knockdown chases stay pinned along the fence.
  - Add an ~`80 ms` `LB+RB` chord-release grace window in `readStrike()` and offer a single dedicated keyboard modifier key (e.g., `KeyH` or `AltLeft`) for MMA specials so keyboard players aren't forced into 4-key right-hand chords.

---

## 2026-12-26 (Pass 2) — v0.12.265 (`c28a569`)

> **Review method:** Live browser playtest of `https://01092420868a-lang.github.io/cage-mma/` — one full Kickboxing fight (3-round ring rules, completed 2R 0:34 via 3-knockdown TKO) and one full MMA fight (3-round octagon rules, completed 3R 1:30 via Unanimous Decision) — cross-checked with kinematic and code analysis of `origin/main` (`v0.12.265`, `c28a569`). Note: no version string is shown in the live UI.
> **Status updated as of v0.12.299 (`4bba6a2`):** Kickboxing — 4 fixed, 1 partially fixed (still open); MMA — 2 fixed, 3 partially fixed (still open).

---

### Kickboxing

#### 1. [FIXED] New Mocap Stances (`src/mocap.js`) Are Over-Bladed / Low-Guard and Break Kick Hip Rotation

> *v0.12.299 check:* **Fixed.** `GSTANCE.POSE` (`src/mocap.js`, lines 78–83) re-authored `boxing` (`ph .95`, `py .55`, cheek/chin guard), `kick` (`py .34`, `33 cm` width, temple guard), and `mma` (`py .62`, `30 cm` width), and `this.gsk` (`src/fighter.js`, line 1068) blends stance blading back to neutral during strikes.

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

#### 2. [STILL OPEN — PARTIALLY FIXED] Kickboxing Specials & Knees: Flying Knee Double-Lifts Takeoff Foot, Back Spin Kick Inverts Knee/Toe Poles, and Spinning Strikes Skate Flat on the Mat

> *v0.12.299 check:* **Mostly fixed, partially open.** `fknee` double-lift is fixed (`st.d.limb === 'h'`, `src/fighter.js:1199`), open-space knees now guard chin and swing the kicking arm back (`lines 1503–1513`), `bsk` knee/toe poles are fixed (`lines 1656, 1675`), and `sbf` now lifts its rear foot (`line 297`). **Still open:** `sbf` and `bsk` still skate their pivot foot `54.7 cm` flat at `y = 0.07 m` (`lines 293–298`), and `ArrowDown + K/L` still pre-ducks `lean.y = -0.92` on frame 0 (`line 303`). Tracked in Pass 3 Kickboxing #4.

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

#### 3. [FIXED] K-1 Knockdown Count & Stand-Up: Attacker Moonwalks Backward With Zero Velocity While Downed Fighter Levitates & Can Flip Torso

> *v0.12.299 check:* **Fixed.** `Game.kbTick()` (`src/game.js`, line 175) now drives the standing attacker back via velocity `a.bkV` (real backsteps), and `Fighter.risePose()` (`src/fighter.js`, lines 800–895) replaces linear world-space rise with quaternion-slerped pelvis/chest rigid frames, a mat-posting hand waypoint, and stepped feet.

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

#### 4. [FIXED] Ring Ropes Feel Rigid, Fading Corner Pads Write Depth Over Fighters, and Shoulder Camera Pinches Against the Ropes

> *v0.12.299 check:* **Fixed** (with a new corner-post fade regression). Per-strand rope deflection (`r.sx`/`r.pn`) and spacer tie sag were added (`src/arena.js`, lines 100–124), `q.extra.depthWrite = q.o > .98` was added (`line 238`), and shoulder camera wall-clamp elevation was added (`src/camera.js`, line 80). However, hiding posts via `min(p0.o, p1.o)^2` now leaves adjacent opaque ropes floating in mid-air without a post (tracked in Pass 3 Kickboxing #5).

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

#### 5. [FIXED] Kickboxing HUD Displays `LT 레슬링`, Hides All 7 Kickboxing Specials, and Uppercut Combos Still Snap

> *v0.12.299 check:* **Fixed.** `Game.ctxFor()` (`src/game.js`, lines 568–578) now shows `LT 특수기` and lists all 8 specials (including `점프 앞차기`), and `punchE` (`src/fighter.js`, lines 47–51) + radial clamp (`line 1436`) reduced lead uppercut snap from `140 mm` to `95 mm` (rear uppercut `61 mm`).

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

#### 1. [STILL OPEN — PARTIALLY FIXED] Ground-and-Pound: Elbows Strike With the Fist (Elbow 33–36 cm Away), Zero Wind-Up/Torque, and Back GnP Punches the Back of the Skull

> *v0.12.299 check:* **Largely improved, partially open.** `gsArm()` (`src/grapple.js`, lines 102–134) added wind-up, torso lean/twist, Back side-hook arc around the ear/jaw, and folded-arm elbow posture (`MOUNT` top elbow now reaches `9.1 cm` min / `13.5 cm` at hit). **Still open:** at hit time (`gs.t >= st`), ground/clinch elbows still stop well short in mid-air (`GUARD` `24.1 cm`, `SIDE` `25.0 cm`, `HALF` `20.8 cm`, `CLINCH` `22.9 / 27.1 cm`), and `GUARD` bot elbow (`gs.far = true`) silently downgrades into a short punch (`20.9 cm` away) while dealing full elbow damage. Tracked in Pass 3 MMA #3.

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

#### 2. [STILL OPEN — PARTIALLY FIXED] Submissions Clip Severely Through Torsos and Thighs (Up to 19.3 cm Penetration)

> *v0.12.299 check:* **Improved, partially open.** `SUBP` (`src/grapple.js`, lines 182–195) fixed the worst `19 cm` clips (`GUARD` Armbar `19.2 → 0.5 cm`, `MOUNT` Arm Triangle `19.3 → 4.2 cm`, `BACK` RNC `11.5 → 0.0 cm`). **Still open:** `SIDE` Arm Triangle (`8.5 cm`), `HALF` bot Kimura (`7.1 cm`), `BACK` Body Triangle Armbar (`7.0 cm`), `SIDE` Americana (`6.4 cm`), `GUARD` bot Kimura (`5.3 cm`), and `MOUNT` Armbar (`5.2 cm`) still visibly interpenetrate. Tracked in Pass 3 MMA #2.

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

#### 3. [FIXED] Takedowns & Sprawl: Single-Leg and Double-Leg Shoots Look Identical, Cage Takedowns Warp Inward, and `stuffed` Fighters Can Take Illegal Grounded Head Knees

> *v0.12.299 check:* **Fixed** (with `pounce()` follow-up tracked in Pass 3 MMA #5). Single-leg now wraps one knee (`src/fighter.js`, lines 1251–1252), `Game.takedown()` searches cage-parallel yaw with `0.7 m` margin (`src/game.js`, lines 92–98), and grounded head knees on `stuffed` are blocked in both `startStrike()` (`src/fighter.js`, line 457) and `checkHits()` (`src/game.js`, line 462). *(Note: `Game.pounce()` on `src/game.js`, line 114 still uses `arenaClamp(c, 1.0)` without cage-parallel yaw alignment.)*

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

#### 4. [STILL OPEN — PARTIALLY FIXED] Ground Transitions, Half/Back Control & Clinch Still Clip Severely (10–15 cm) + Back-Control Stalling Loop

> *v0.12.299 check:* **Stalling fixed, clipping still open.** Back-control stalling is fixed via damage-scaled `idle` reduction and `this.hold > 40` (`src/grapple.js`, lines 367–370, 420). **Still open:** `MOUNT → SIDE` is missing from `ARC`/`ARCP` (`16.6 cm`), other transitions still clip `14.5–28.1 cm` (`ARC['SIDE.top.MOUNT']` pushes right foot `-0.15 m` downward), static `BACK` hooks still cut `11.4 cm` through Bottom's thighs, static `MOUNT` overlaps `6.9 cm`, and `CLINCH` remains at `±0.27 m` with `5.7 cm` chest overlap + `20.5 cm` forehead clipping. Tracked in Pass 3 MMA #1 & #2.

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

#### 5. [FIXED] Octagon Fence Foreground Occlusion in Grappling Camera & Ground Stand-Up Levitation / Torso Collapse

> *v0.12.299 check:* **Fixed.** `Octagon.update()` (`src/arena.js`, lines 229–235) now fades foreground octagon panels down to `0.0` with camera-proximity fade, and `Fighter.risePose()` (`src/fighter.js`, lines 800–895) replaces linear rise with quaternion-slerped pelvis/chest frames, a mat-posting hand waypoint, and stepped feet.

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
> **Status updated as of v0.12.301 (`1131237`):** 2 fixed (#4, #5 re-fixed), 2 partially fixed (still open: #2, #3), 1 still open (#1).

---

### 1. [STILL OPEN] Ground Transitions & Static Back Control Clip Limbs Straight Through the Opponent (11–15 cm Penetration)

> *v0.12.265 check:* Still open (`src/grapple.js` unchanged; confirmed visually in live MMA playtest and `final_step_192.png`). Tracked in Pass 2 MMA #4.
> *v0.12.299–301 check:* **Still open.** Static `BACK` still clips `11.4 cm` (`shL-thL`), `MOUNT → SIDE` is missing from `ARC`/`ARCP` (`16.6 cm`), and transitions with `ARC` still clip `14.5–28.1 cm`. Tracked in Pass 4 MMA #1 & #2.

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
> *v0.12.299–301 check:* `bsk` knee/toe poles are **fixed** (`src/fighter.js`, lines 1656, 1675) and `v0.12.301` (`KTA = .35`) cut `rteep` standing twist from `73.3° → 37.7°`, **but** multiplying `KTA` by `* w` (`line 1361`) still leaves `34°–43°` standing knee twist on `rteep`, `rhead`, `fkick`, and `bsk`. Tracked in Pass 4 Kickboxing #3.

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
> *v0.12.299–301 check:* `kbTick()` moonwalk is **fixed** and `sbf` now lifts its rear foot, **but** `sbf`/`bsk` pivot feet still skate `54.7 cm` flat at `y = 0.07 m`, and `v0.12.297`'s moving bounce sends **both feet airborne for 49%–51% of forward/lateral walking** with `5.0–5.3 cm` planted-foot IK miss and `20.1 mm` landing slide. Tracked in Pass 4 Kickboxing #1 & #5.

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

### 4. [FIXED] Knockdown Get-Ups & Ground Stand-Ups Levitate Without Posting Hands and Can Collapse/Flip the Torso Inside-Out

> *v0.12.265 check:* Still open (`jb.rise` linear blending unchanged; queued in `DEVLOG.md`). Tracked in Pass 2 Kickboxing #3 & MMA #5.
> *v0.12.299–301 check:* **Fixed.** `Fighter.risePose()` (`src/fighter.js`, lines 800–895) replaces linear world-space blending with cubic quaternion-slerped pelvis/chest rigid frames, a mat-posting hand waypoint, and stepped feet. *(Note: `v0.12.301`'s new `headUp()` twists the head `40°–74°` during `jb.rise`; tracked separately in Pass 4 Kickboxing #4 & MMA #4.)*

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
> *v0.12.299 check:* Reopened after `v0.12.295`'s human rig (`src/body.js`, line 469) discarded head Z-roll via `frameZX(NOSE - HEAD, chestX)`.
> *v0.12.301 check:* **Re-fixed.** `Fighter.headUp()` (`src/fighter.js`, lines 2070–2078) + `Mannequin.update(Jt, hu)` (`src/body.js`, line 469) restored standing `fk.hr` head hit roll (`0.0°` error) and slip/kick roll. *(Separate `jb.rise`/`jb.fall` head-roll regression is tracked in Pass 4 Kickboxing #4 & MMA #4.)*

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
