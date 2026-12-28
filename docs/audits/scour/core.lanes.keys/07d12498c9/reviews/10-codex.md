## Packed keys rows ease through exact interior stops
- where: src/engine/lanes/keys/keyrows.ts:199 (KeyRows.search)
- scenario: Cue one 100 ms numeric keys voice per subject with stops x=0, x=10, x=20 at phases 0, 0.5, and 1. Give the middle stop ease: { linear: [0, 0.5] }. Pull all subjects over successive frames so the crowd is busy. At 50 ms the packed path calls the easing at 1 and returns 5, while the regular path returns the authored 10.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: function
- cause: missing exact interior stop branch
- confidence: sure

## Projecting an unread motion subject installs its first live stretch
- where: src/engine/lanes/keys/moved.ts:40 (moved)
- scenario: Cue the documented tween with from: (node) => node.x and to: (node) => node.goal. With no recorded calls ahead, call project(50).probe(node) before the first live probe of node, then update node.x. The projection has already installed a stretch on the shared Motions instance, so the live probe uses the previous node.x. Without the projection that first live probe takes the updated node.x. The projection also leaves the subject numbered on the live patch.
- evidence: read
- severity: medium
- fix: src/values/motion/motion.ts, src/values/motion/motions.ts, src/engine/history/then.ts
- size: design
- cause: read-ahead sampling allocates a live run
- confidence: sure

## Files read

src/engine/lanes/keys/fill.ts
src/engine/lanes/keys/keyfill.ts
src/engine/lanes/keys/keyrows.ts
src/engine/lanes/keys/moved.ts

<!-- done: 2 findings, files read: 4 -->
