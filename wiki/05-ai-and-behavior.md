# AI & Behavior

## What survives

Nothing.

## AI (original, invented)

Enemy fighters in `game/js/sim.js`:

- **Seek/orbit**: steer toward the player; if beyond ~320 px
  close distance, if inside ~180 px back off — producing
  flyby attack passes rather than ramming.
- **Aim gate**: fire only when within ~0.25 rad of the player
  and inside 700 px, with per-ship cooldown jitter.
- **Strafe weave**: heading offset oscillates with time+position
  so enemies don't fly in straight lines.
- **Collision**: contact deals damage to both (ram penalty),
  discouraging spawn-camping.
- **Scaling**: spawn rate and HP scale with wave/kills; enemy
  pool mixes Velari/Aurelian/Korrin/Skarn hulls plus Shadow
  raiders.

Capital ship: strafes horizontally at the top of the arena and
fires aimed bolts every ~30 ticks until destroyed.
