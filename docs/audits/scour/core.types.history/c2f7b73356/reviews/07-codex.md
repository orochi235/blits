## Archived mix announcements are documented under the wrong archive key
- where: src/types/history.ts:114 (Paged.mix)
- scenario: Give a transport a store, join a mix named "score", announce a mark through the mix, and sync until the mark pages out. The field documentation points a store to "score" for the mix's records and reserves the empty string for transport records. The mix's announcement arrives as a mark row with mix: ''. A store that routes or reloads rows by the documented ownership can omit the mark, and restore only reads mark rows from the empty-string namespace.
- evidence: read
- severity: medium
- fix: src/types/history.ts
- size: line
- cause: the key description omits the shared namespace for announcements
- confidence: sure

## Trace excludes a replacement channel that can hold numbers
- where: src/types/trace.ts:89 (NumberChannel)
- scenario: A pose has value?: number | string on last(), a kit shape already accepted in test/strict-types.test.ts. A patch writes numbers while a measurement is available and a string status otherwise. trace.of(subject, 'value') is rejected because the whole non-null union does not extend number. Trace already reads each sample independently and represents nonnumeric samples as NaN, so the numeric intervals can be traced.
- evidence: read
- severity: medium
- fix: src/types/trace.ts
- size: design
- cause: whole-union test where numeric membership is sufficient
- confidence: sure

## Numbered transport projections omit their history prerequisite
- where: src/types/transport.ts:149 (Transport.project)
- scenario: Create a transport without history, add a mix, sync it, and ask t.project({ frame: t.seq }) for the frame that just played. The documentation offers a numbered frame as an alternate input and only calls out history for restoring dropped mixes. The call typechecks but projectAll throws that reading a frame back needs history, even for the current frame. The method needs to state the prerequisite for numbered reads.
- evidence: read
- severity: low
- fix: src/types/transport.ts
- size: line
- cause: the frame overload is documented without its history requirement
- confidence: sure

## Watched Error snapshots claim subclass fields that the copy drops
- where: src/types/watch.ts:304 (Cloned)
- scenario: Put an Error subclass instance with an own string code field in a last() channel, then inspect a recorded probe. The watcher can call pose.error.code.toLowerCase() without a type error. The debugger uses structuredClone for the Error instance, which returns a base Error without the custom code field, so the call throws. Cloned needs to describe the native Error copy as it does other native kinds.
- evidence: read
- severity: medium
- fix: src/types/watch.ts
- size: line
- cause: Error falls through to the mapped type for ordinary objects
- confidence: sure

## Files read

src/types/history.ts
src/types/trace.ts
src/types/transport.ts
src/types/watch.ts

<!-- done: 4 findings, files read: 4 -->
