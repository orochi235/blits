## A nested circles command can leave viewers showing the opposite of the agent's state
- where: packages/panel/src/agent.ts:330 (circle)
- scenario: Turning circles on invokes the app's screen mapper synchronously. If that mapper turns circles off through Source.send, the nested command queues circles off and clears the overlay. The original command then queues circles on, although drawing is disabled. Existing viewers receive on last while a fresh subscriber receives off.
- evidence: read
- severity: low
- fix:
- size: function
- cause: state event queued after a reentrant draw
- confidence: sure

## A replacement registered during close can miss hold restoration
- where: packages/panel/src/agent.ts:769 (offRegistry)
- scenario: Hold a listed mix at rate 0.5, then close it. Have a transport onWake listener rebuild it by creating a new clock and a same-name mix as the old hold is freed. Engine unregister removes the old entry and frees the hold before emitting gone, so the new mix's add reaches the agent before remember installs the pending hold. The agent may select the replacement, but it expires the pending hold without restoring rate or clock ownership.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: restoration only observes registrations after the gone notification
- confidence: sure

## A label callback can make a mix switch publish a removed subject
- where: packages/panel/src/agent.ts:538 (pickMix)
- scenario: Select a mix whose only listed subject is a string on a pending voice. Its labelOf calls that voice's fade({ over: 0 }) while producing the label, ending the voice before it starts. pickMix reuses the list collected before the fade. sendSubjects prunes the string's ID from its lookup using the current subjects, then publishes the earlier ID in the list. A viewer sees a row that the agent cannot select until the next poll removes it.
- evidence: read
- severity: low
- fix:
- size: function
- cause: prepared labels and ID pruning use different subject snapshots
- confidence: sure

## Releasing a dropped mix's hold can attribute its last frame to another mix
- where: packages/panel/src/agent.ts:368 (onFrame)
- scenario: Hold a selected mix on a shared transport, have it probe a subject, then drop it before the pending watched frame is delivered. As onFrame releases the now-mismatched hold, let a surviving mix's onWake select another mix and select the same subject in it. onFrame reads current and saves the pick generation only after that callback, so sampleOf can take the dropped mix's probe and append it to the new selection's plot.
- evidence: read
- severity: low
- fix:
- size: function
- cause: frame's selection checked only after releasing the hold
- confidence: sure

## Files read

packages/panel/src/agent.ts
packages/panel/src/deliver.ts
packages/panel/src/step.ts
<!-- done: 4 findings, files read: 3 -->
