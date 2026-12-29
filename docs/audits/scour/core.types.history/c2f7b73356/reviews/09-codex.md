## Trace rejects channels that alternate between numeric and nonnumeric values
- where: src/types/trace.ts:86 (NumberChannel)
- scenario: The strict-types tests accept `kit<{ v?: number | string }>({ v: last() })`. Use that kit for a channel that holds a number while a reading is available and a string while it is unavailable. `mix.trace(from, to).of(subject, 'v')` fails to typecheck, even though the trace reader can return the numeric samples and uses its documented NaN marker at the other samples.
- evidence: read
- severity: medium
- fix: test/strict-types.test.ts
- size: design
- cause: the whole channel union must extend number
- confidence: sure

## The forward seek option omits the jump when a ramp stops short
- where: src/types/transport.ts:14 (TransportOptions.seek)
- scenario: On a transport with a tape and a member mix, sync at 100, call `ramp(0, 100)`, sync at 120, then seek ahead to mix time 500 with the default `seek: 'play'`. The clock jumps to 500 with 80 ms of the ramp still pending, then the next sync runs the rest of the ramp from there. The option describes running out the ramp on the way, as syncing would, and only mentions a jump exception for a bare clock. The tested behavior also needs to be documented for a transport with a mix.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the option description omits the unreachable-target case
- confidence: sure

## Paged.mix does not document the empty key for marks announced by named mixes
- where: src/types/history.ts:111 (Paged.mix)
- scenario: Call `m.announce('start')` on a named mix with a history store and sync until that mark pages out. The row has `stream: 'mark'` and `mix: ''`, even though the named mix announced the mark. A store using the documented mix key to file or look up the named mix's archived marks finds none. The contract needs to tell store authors that the transport files all announcement rows under the empty key, including announcements made through a mix.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the documented ownership omits mix announcements on the transport stream
- confidence: sure

## Files read

src/types/history.ts
src/types/trace.ts
src/types/transport.ts
src/types/watch.ts

<!-- done: 3 findings, files read: 4 -->
