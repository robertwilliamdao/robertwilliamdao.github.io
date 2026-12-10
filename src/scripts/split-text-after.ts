/* Puts Intl.Segmenter back: see split-text.ts. */
import { hold } from './split-text-hold';

if (hold.segmenter) {
  Object.defineProperty(Intl, 'Segmenter', hold.segmenter);
  hold.segmenter = undefined;
}
