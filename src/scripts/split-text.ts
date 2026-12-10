/*
  GSAP's SplitText, without the 6 to 7 ms it takes from the main thread just by being loaded.

  When its module is evaluated, SplitText builds an Intl.Segmenter, and the first one a page builds is that slow
  (the browser sets up its text segmentation). SplitText only uses it to split text into characters; this site
  splits into lines only. So Intl.Segmenter is taken away for the instant the module is evaluated
  (split-text-before.ts) and put back right after (split-text-after.ts). SplitText then keeps the fallback it has
  for browsers without Intl.Segmenter (a regular expression), which is what a split into characters would use.

  Every script takes SplitText from here, never from 'gsap/SplitText': one direct import would evaluate the
  module with the segmenter in place. The order of the three imports below is the whole trick.
*/
import './split-text-before';
import { SplitText } from 'gsap/SplitText';
import './split-text-after';

export { SplitText };
