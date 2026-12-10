/* Takes Intl.Segmenter away until split-text-after.ts puts it back: see split-text.ts. */
import { hold } from './split-text-hold';

if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
  hold.segmenter = Object.getOwnPropertyDescriptor(Intl, 'Segmenter');
  if (hold.segmenter?.configurable) delete (Intl as { Segmenter?: unknown }).Segmenter;
  else hold.segmenter = undefined;
}
