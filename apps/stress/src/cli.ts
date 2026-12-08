import { digest } from '@stress/digest';
import { main } from '@stress/run';

const argv = process.argv.slice(2);
if (argv[0] === 'digest') {
  if (argv.length > 2 || argv[1]?.startsWith('-')) {
    console.error('usage: stress digest [run directory]');
    process.exitCode = 2;
  } else console.log(digest(argv[1] ?? '.'));
} else {
  process.exitCode = await main(argv);
}
