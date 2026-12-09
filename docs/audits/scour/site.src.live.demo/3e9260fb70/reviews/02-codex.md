## Async setup rejection bypasses demo startup cleanup
- where: site/src/live/demo.ts:73 (demo)
- scenario: A demo passes an async setup that registers a window listener, awaits renderer initialization, and throws when initialization fails. TypeScript accepts the async function as a void-returning callback. The rejected promise bypasses the synchronous catch, leaving the listener registered and the stage without a startup error until the caller eventually stops the run.
- evidence: read
- severity: medium
- fix: site/src/live/demo.ts
- size: design
- cause: void callback accepts promises that startup never observes
- confidence: sure

## A deferred ready call can start a GPU demo after it has stopped
- where: site/src/live/gpu-demo.ts:30 (gpuDemo)
- scenario: Setup registers an asset load callback that calls ready once the image is available. The Live stage scrolls out of view before the image finishes. The late ready call creates a new mounted flag after the outer undo list was drained, then starts the renderer on the detached canvas and registers a frame loop that the completed stop never cancels.
- evidence: read
- severity: medium
- fix: site/src/live/gpu-demo.ts
- size: function
- cause: mount lifetime starts separately inside each ready call
- confidence: sure

## Reusing mix options can override the new mix's name
- where: site/src/live/demo.ts:44 (demo, options)
- scenario: A demo follows demo.test.ts's options-reuse pattern to build a pair, passing the options for the left mix to d.options('right', { ...leftOptions, transport: show }). The result retains the left mix's name. The panel lists both under the left name even though the caller supplied a new name for the right mix.
- evidence: read
- severity: low
- fix: site/src/live/demo.ts
- size: line
- cause: inherited name spread after the explicit name
- confidence: sure

## GPU recovery can leave the stage controls stuck in their failed state
- where: site/src/live/gpu-demo.ts:39 (gpuDemo)
- scenario: A GPU renderer's startup reports a canvas error while its device is being lost. The error stays visible long enough for Live's MutationObserver to set failedFile. The device-loss callback later stops that run and successfully mounts a replacement renderer on the same root. Its failure marker is removed, but Live only handles setting the marker, so Play and the spacebar remain unavailable until an explicit restart or visibility change.
- evidence: read
- severity: medium
- fix: site/src/components/Live.tsx
- size: line
- cause: successful in-place remount does not clear the host's latched failure
- confidence: sure

## A grid exceeding the device's fragment storage-binding limit appears to start
- where: site/src/live/gpu-grid.ts:166 (gpuGrid)
- scenario: A demo defines eight grid channels and runs on a device that exposes eight fragment storage-buffer bindings. The grid adds its own bases binding, bringing the total to nine. WebGPU reports a validation error and returns invalid GPU objects. gpuGrid still returns a renderer, so demo startup never reports the failure and draw keeps submitting invalid work.
- evidence: read
- severity: medium
- fix: site/src/live/gpu-grid.ts
- size: function
- cause: render layout ignores the device's storage-binding limit
- confidence: sure

## Stack shader generation can read the wrong channel after alias disambiguation
- where: site/src/live/gpu-grid.ts:281 (layStack)
- scenario: A demo draws stacks named key-light and key_light together and uses the documented as override to alias the latter to fill. Passing the actual channel name to layStack('key_light', 'shown') as documented generates c_key_light, which still exists but reads the key-light stack. The staged color uses the same stack twice instead of including the fill.
- evidence: read
- severity: low
- fix: site/src/live/gpu-grid.ts
- size: design
- cause: shader helpers resolve names independently of the grid's alias map
- confidence: sure

## Files read

site/src/live/demo.ts
site/src/live/failure.ts
site/src/live/gpu-demo.ts
site/src/live/gpu-grid.ts
site/src/live/play.ts

<!-- done: 6 findings, files read: 5 -->
