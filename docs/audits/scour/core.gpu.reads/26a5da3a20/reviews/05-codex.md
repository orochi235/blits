## A second drop in the same tape frame keeps the first reuse stamp
- where: src/gpu/reads.ts:234 (Reads.drop)
- scenario: Drop a registered subject, fold it again, then drop it again before the transport advances to its next tape frame. The first fold sets the drop's `resumed` to that frame. The second drop clears the live clock but leaves `resumed` set. Fold the subject in a later frame and seek to a frame between the second drop and that fold. The seek takes the post-drop clock from the later life and can count from the seek time. The subject was still fresh at the seek target and should count from its origin.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: same-frame deduplication also skips invalidating the reuse stamp
- confidence: sure

## Files read

src/gpu/hosted.ts
src/gpu/lay.ts
src/gpu/reads.ts
src/gpu/weight.ts

<!-- done: 1 findings, files read: 4 -->
