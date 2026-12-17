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

/*
  Two things keep a split text on the same lines as the text at rest, so it does not take one line more while it
  plays and jump back when it is done. Both are undone by the time the split is made or reverted.
  - SplitText ends a line at every <br>, also at one that is switched off at this width (display: none): the
    headline of an industry page played as four lines on a tablet and was three. Those are taken out first and the
    markup is put back on revert. No split here uses autoSplit, which would need them taken out again.
  - To find the lines it wraps every word, which makes a line a fraction of a pixel wider. A line that only just
    fits then breaks early, so the text gets a hair more room while it is measured.
*/
const HAIR = 0.2;
const create = SplitText.create;
SplitText.create = (target, vars) => {
  const elements = (
    typeof target === 'string' ? [...document.querySelectorAll(target)] : target instanceof Element ? [target] : [...(target as ArrayLike<Element>)]
  ) as HTMLElement[];
  const saved = elements.flatMap((el) => {
    const off = [...el.querySelectorAll('br')].filter((br) => getComputedStyle(br).display === 'none');
    if (!off.length) return [];
    const html = el.innerHTML;
    off.forEach((br) => br.replaceWith(' '));
    return [{ el, html }];
  });
  // the widths are all read before any is set, so one element's new width cannot change what the next one reads
  const widths = elements.map((el) => parseFloat(getComputedStyle(el).width));
  const styles = elements.map((el) => ({ width: el.style.width, maxWidth: el.style.maxWidth }));
  elements.forEach((el, i) => {
    if (!widths[i]) return;
    el.style.width = `${widths[i] + HAIR}px`;
    el.style.maxWidth = 'none';
  });
  // a split into lines keeps every word in place, so a screen reader reads the text as it is. SplitText's default
  // (aria: 'auto') would copy the text into aria-label, which a <p> may not carry (Lighthouse: "Elements must only
  // use permitted ARIA attributes", 2026-12-17).
  if (vars && vars.aria === undefined && !/chars|words/.test(String(vars.type ?? ''))) vars = { ...vars, aria: 'none' };
  const split = create.call(SplitText, target, vars);
  elements.forEach((el, i) => Object.assign(el.style, styles[i]));
  if (saved.length) {
    const revert = split.revert.bind(split);
    split.revert = () => {
      revert();
      saved.forEach(({ el, html }) => (el.innerHTML = html));
      return split;
    };
  }
  return split;
};
