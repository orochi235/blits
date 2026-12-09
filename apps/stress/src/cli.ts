import { digest } from '@stress/digest';
import { main } from '@stress/run';

const argv = process.argv.slice(2);
if (argv[0] === 'digest') {
  if (argv.length > 2 || argv[1] === '') {
    console.error('usage: stress digest [run directory]');
    process.exitCode = 2;
  } else {
    const dir = argv[1] ?? '.';
    try {
      console.log(digest(dir));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(
        `stress digest: could not read the capture in ${JSON.stringify(dir)}: ${message}`,
      );
      process.exitCode = 1;
    }
  }
} else {
  try {
    process.exitCode = await main(argv);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`stress run: ${message}`);
    process.exitCode = 1;
  }
}
