## The scrubber keeps playing when the first keyboard seek is End
- where: site/src/snippets/guides/scrubbing/seek.ts:49 (input listener)
- scenario: Tab to the playing slider and press End as the first seek key. The frame has already put the thumb at its maximum, so End does not change the value or fire input. The loop keeps syncing and advancing the range even though the listing promises to hold it from keyboard scrubbing until focus leaves.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: keyboard scrub starts only on value change
- confidence: sure

## The scrubber skips the prescribed focus-loss settling
- where: site/src/snippets/guides/scrubbing/seek.ts:28 (frame)
- scenario: Use the listing with recorded card motion and switch tabs while a card is displaced. The frame stops syncing immediately and holds the displacement until focus returns. The repository's demo rules call for settling the mix gain to rest over 400 ms and restoring it on focus.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: direct focus gate bypasses loop settling
- confidence: sure

## The transport listing freezes both mixes at their current poses on blur
- where: site/src/snippets/guides/scrubbing/transport.ts:53 (frame)
- scenario: Switch away during the drop or flash. The frame stops syncing the transport immediately, so both mixes keep their current gain and the active pose stays displaced. The repository's demo rules require passing both mixes as settle targets so they fade to rest and recover on focus.
- evidence: read
- severity: low
- fix: same file
- size: function
- cause: direct focus gate bypasses transport settling
- confidence: sure

## Files read

site/src/snippets/guides/scrubbing/project.ts
site/src/snippets/guides/scrubbing/seek.ts
site/src/snippets/guides/scrubbing/transport.ts

<!-- done: 3 findings, files read: 3 -->
