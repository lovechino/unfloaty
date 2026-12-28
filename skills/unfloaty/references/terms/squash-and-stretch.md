# Squash and stretch

id: `squash-and-stretch` · category: animation

## Definition

An animation principle: a shape flattens on impact and lengthens when it moves fast, which gives a feeling of weight and elasticity.

## Definition (vi)

Nguyên lý hoạt hình: đối tượng bị nén lại khi va chạm và kéo dài khi tăng tốc, tạo cảm giác trọng lượng và đàn hồi.

## What users say

Tiếng Việt:

- "nhân vật cứng như tượng"
- "đáp đất nhìn không có lực"
- "cho nhân vật nảy nảy"

English:

- "character looks stiff"
- "landing has no weight"

## How to implement

General guidance, not a reference implementation.

1. Stretch the picture (taller and thinner) on takeoff, and squash it (shorter and wider) on landing, then ease back to normal within 100 to 200 ms.
2. Keep the area roughly the same: when height goes down, width goes up.
3. Pivot at the feet so the character stays on the ground.
4. Change only the picture. The collision box keeps its size.
5. Scale the amount with the landing speed, and start small (10 to 25%).

## In your engine

Using another engine? Follow the steps above.

More for this term, under `squash-and-stretch`, if the skill is installed next to this one:

- 2D (Phaser 3, Godot 4): `../../../unfloaty-2d/references/engine-notes.md`

## Common pitfalls

- Scaling the object that carries the collision shape: the character can leave the floor or get stuck in it.
- Starting a new tween while the old one runs, so the character ends up the wrong size: stop the old one and start from the normal scale.
- Overwriting a negative horizontal scale used for facing left, which flips the character.
- Overdoing it, so a solid or heavy character looks like rubber.
- Reading the fall speed after landing: the engine has already set it to zero. Remember the speed from the frame before.

## When to ask the user

- "The character looks stiff" may mean missing animation frames rather than squash and stretch: ask whether the sprite has run and jump animations.

## Related terms

- `landing-dust` (references/terms/landing-dust.md)
- `variable-jump-height` (references/terms/variable-jump-height.md)

## Sources

- Squash and stretch: https://en.wikipedia.org/wiki/Squash_and_stretch (CC BY-SA 4.0)
- Twelve basic principles of animation: https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation (CC BY-SA 4.0)
- Q7582111: https://www.wikidata.org/w/index.php?title=Q7582111&oldid=1517436280 (CC0 1.0)
- 12 nguyên tắc hoạt hình cơ bản: https://vi.wikipedia.org/wiki/12_nguy%C3%AAn_t%E1%BA%AFc_ho%E1%BA%A1t_h%C3%ACnh_c%C6%A1_b%E1%BA%A3n (CC BY-SA 4.0)
