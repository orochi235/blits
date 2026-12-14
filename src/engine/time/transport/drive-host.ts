import { rampOf, rateWith } from '../clock.js';
import type { Drive } from './drive.js';

/**
 * Host time under `drive` where its clock holds at rate 0, NaN where it moves. Host time goes on
 * with the syncs that move `wall`, though the drive seeks `u` wherever its clock reads.
 */
export function heldHost(drive: Drive): number {
  if (rateWith(drive.clock, drive.wall) !== 0 || rampOf(drive.clock, drive.wall) !== null)
    return Number.NaN;
  return drive.u + drive.wall;
}
