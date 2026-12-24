## Registry entries accept subjects of the wrong type
- where: src/types/watch.ts:15 (Registry.entries)
- scenario: Open the debugging guide's lamp demo, whose mix labels an HTMLElement using el.dataset.name. A debugger selecting that entry by name can call entry.label("lamp") using a string from its search field, and TypeScript accepts it because Watched defaults its subject to unknown. The call reaches the label callback and throws when it dereferences dataset. RegistryChange's add entry exposes the same type. The registry view should require a subject obtained from the entry or a narrowing that establishes the mix's subject type.
- evidence: read
- severity: medium
- size: design
- cause: subject type erasure exposes unrestricted inputs
- confidence: sure

## Cloned pose types promise inherited class getters that snapshots omit
- where: src/types/watch.ts:213 (Cloned)
- scenario: Use the documented class-instance channel value with an own cents field and a stable prototype getter dollars that returns cents divided by 100. A watch callback can call frame.probed[0]?.pose.price.dollars.toFixed(2) because Cloned retains every non-function key, including the numeric dollars property. The snapshot has only the own cents field, so the call throws. The snapshot type should avoid promising inherited data accessors.
- evidence: read
- severity: low
- size: design
- cause: mapped type cannot distinguish own data from inherited accessors
- confidence: sure

## Files read

src/types/watch.ts

<!-- done: 2 findings, files read: 1 -->
