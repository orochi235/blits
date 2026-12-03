set -e
ab=$(mktemp -d)
npx tsc -b
mkdir -p $ab/b && cp -R dist bench package.json $ab/b/
git stash push -q -- src
npx tsc -b
mkdir -p $ab/a && cp -R dist bench package.json $ab/a/
git stash pop -q
out=bench/runs/2026-12-03-vec-foldat
mkdir -p $out
echo "onto: plan 10"
for r in 1 2 3 4 5; do
  for side in a b; do
    label=$([ $side = a ] && echo base || echo foldat)
    node $ab/$side/bench/axis-vec.mjs --rounds 1 --modes plain,quat --sizes 10000 --label $label --out $out/runs.jsonl | grep -v "^ *[0-9]*/"
  done
done
rm -rf $ab
