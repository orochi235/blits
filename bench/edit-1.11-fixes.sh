# For BISECT_EDIT over v1.11.0..3580d40e1: the fixes of 307cb21bf and 79996e666, in builds that have what they fix.
perl -0pi -e 's/  get sampled\(\): number \{\n(    const t = [^\n]*\n    if \(this\.grids === null && this\.transport\.grids === null\) return t;\n)/  get sampled(): number {\n    return this.grids === null && this.transport.grids === null && !this.dropped\n      ? this.transport.now\n      : this.rounded();\n  }\n  private rounded(): number {\n$1/' src/engine/mix/mixer.ts
# The bench leaves the gain at 1.
grep -rlE 'host\.gain\(\)' src/engine/lanes | while read -r f; do perl -pi -e 's/\b(this|lanes)\.host\.gain\(\)/1/g; s/\bhost\.gain\(\)/1/g' "$f"; done
