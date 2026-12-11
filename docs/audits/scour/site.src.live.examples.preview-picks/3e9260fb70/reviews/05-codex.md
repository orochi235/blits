## Rewound previews retain abandoned mixes on the transport
- where: site/src/live/examples/blend-modes.ts:351 (previewPicks display callback)
- scenario: Select a thumbnail, rewind to an earlier frame before the selection, then click a different thumbnail to start a new branch. The rewind parks the later mix's cues while leaving the mix joined. The display callback closes that mix, which releases its GPU side and debug registration but does not drop it from the transport. The new click drops only the restored current mix, and keep discards the later pick record. Repeat the sequence and the transport accumulates invisible mixes that it continues to visit on sync. Number Rules follows the same path.
- evidence: read
- severity: medium
- fix: site/src/live/examples/number-rules.ts, site/src/live/examples/preview-picks.ts
- size: design
- cause: discarded pick records do not retire transport membership
- confidence: sure

## Restored previews disappear from the debug panel and lose GPU rendering
- where: site/src/live/examples/blend-modes.ts:351 (previewPicks display callback)
- scenario: On WebGPU, switch from Overlay to another mode, then seek back to a frame where Overlay was selected. The earlier mix is restored and displayed, but its debug registration and GPU side were permanently closed when it stopped being selected. The preview now probes all 16,128 large-view cells on the CPU and its mix is absent from the panel. Number Rules likewise closes and then restores its large preview.
- evidence: read
- severity: medium
- fix: site/src/live/examples/number-rules.ts, site/src/live/examples/preview-picks.ts
- size: design
- cause: replayable previews are closed on deselection
- confidence: sure

## Color Burn has order-dependent edge pixels without the ordered label
- where: site/src/live/examples/blend-modes.ts:90 (ORDERED)
- scenario: Scrub until the blue disc straddles both orange bands on the pale end of the ramp and select Color Burn. At mirrored disc-edge pixels the disc has partial coverage and the bands can be fully opaque. Applying partial blue burn before full orange burn gives a different result from applying it after orange, even though the fully covered burn layers can commute. The page treats this mode as one whose crossings look alike.
- evidence: read
- severity: low
- fix: site/src/live/examples/blend-modes.ts
- size: line
- cause: classification omits partial coverage
- confidence: sure

## The sequence lap restores the historical rate instead of preserving playback speed
- where: site/src/live/examples/sequence.ts:168 (frame callback)
- scenario: Start at the default rate, then change the playback speed in the debug panel partway through the sequence and let the demo loop. The backward seek restores the recorded opening rate. Since the loop does not write back the rate it was playing at, the next lap runs at the historical speed instead of keeping the current playback speed. CLAUDE.md requires a rate write after a whole-score rewind.
- evidence: read
- severity: medium
- fix: site/src/live/examples/sequence.ts
- size: line
- cause: lap seek omits the playback rate write
- confidence: sure

## Changes made while paused outlive their seekable preview frames
- where: site/src/live/examples/preview-picks.ts:17 (follow)
- scenario: Pause either picker and keep clicking different thumbnails, allowing frames between clicks. The transport advances its frame numbers while mix time stands still, and its frame history expires old paused frames by host time. Each pick has the same mix time, however, so none of those pick entries expires against horizon. The array continues retaining expensive per-preview mixes even after their selection frames are unreachable.
- evidence: read
- severity: low
- fix: site/src/live/examples/preview-picks.ts, src/types/transport.ts, src/engine/time/transport/transport.ts
- size: design
- cause: preview retention ignores expiration of frames at equal mix time
- confidence: sure

## Files read

site/src/live/examples/blend-modes.ts
site/src/live/examples/number-rules.ts
site/src/live/examples/preview-picks.ts
site/src/live/examples/sequence.ts

<!-- done: 5 findings, files read: 4 -->
