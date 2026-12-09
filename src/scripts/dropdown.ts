/*
  A dropdown (the role list of the contact form, Contact.astro). A button with role="combobox" opens a
  listbox under it; a hidden input carries the chosen value into the form. The markup:

    <div data-dropdown>
      <input type="hidden" name="..." />
      <button role="combobox" aria-expanded aria-controls ...><span data-dd-value data-placeholder="...">...</span> mark</button>
      <ul role="listbox" hidden><li role="option" id data-value aria-selected>...</li> ...</ul>
    </div>

  The wrapper gets .is-open while the list is open and .is-empty while nothing is chosen; the open row
  carries .is-active. The mark is FoldMark.astro, which reads aria-expanded on the button, so it is a dot
  while the list is closed and an arrow once it opens, with no code here.
  Keys: Arrow Down, Arrow Up, Enter or Space open it; then Arrow Up and Down, Home and End move, Enter
  or Space choose, Escape closes and keeps the focus on the button, Tab closes, a letter jumps to the next
  row that starts with it. A click outside closes it.
*/
export function initDropdown(root: HTMLElement) {
  const trigger = root.querySelector<HTMLButtonElement>('[role="combobox"]');
  const list = root.querySelector<HTMLElement>('[role="listbox"]');
  const valueEl = root.querySelector<HTMLElement>('[data-dd-value]');
  const input = root.querySelector<HTMLInputElement>('input[type="hidden"]');
  if (!trigger || !list || !valueEl || !input) return;
  const options = [...list.querySelectorAll<HTMLElement>('[role="option"]')];
  let active = -1;

  const isOpen = () => !list.hidden;

  const setActive = (i: number) => {
    active = Math.max(0, Math.min(options.length - 1, i));
    options.forEach((o, k) => o.classList.toggle('is-active', k === active));
    trigger.setAttribute('aria-activedescendant', options[active].id);
    options[active].scrollIntoView({ block: 'nearest' });
  };

  const open = () => {
    if (isOpen()) return;
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    root.classList.add('is-open');
    const chosen = options.findIndex((o) => o.getAttribute('aria-selected') === 'true');
    setActive(chosen >= 0 ? chosen : 0);
  };

  const close = (keepFocus = false) => {
    if (!isOpen()) return;
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-activedescendant');
    root.classList.remove('is-open');
    options.forEach((o) => o.classList.remove('is-active'));
    if (keepFocus) trigger.focus();
  };

  const choose = (i: number) => {
    options.forEach((o, k) => o.setAttribute('aria-selected', String(k === i)));
    input.value = options[i].dataset.value ?? '';
    valueEl.textContent = options[i].textContent;
    root.classList.remove('is-empty');
  };

  trigger.addEventListener('click', () => (isOpen() ? close() : open()));

  trigger.addEventListener('keydown', (e) => {
    const key = e.key;
    if (!isOpen()) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        e.preventDefault();
        open();
      }
      return;
    }
    if (key === 'ArrowDown') setActive(active + 1);
    else if (key === 'ArrowUp') setActive(active - 1);
    else if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(options.length - 1);
    else if (key === 'Enter' || key === ' ') {
      choose(active);
      close(true);
    } else if (key === 'Escape') close(true);
    else if (key === 'Tab') close();
    else if (key.length === 1 && /\S/.test(key)) {
      // a letter: the next row that starts with it, after the one that is open
      const at = key.toLowerCase();
      const n = options.length;
      for (let step = 1; step <= n; step++) {
        const k = (active + step) % n;
        if ((options[k].textContent ?? '').trim().toLowerCase().startsWith(at)) {
          setActive(k);
          break;
        }
      }
      return;
    } else return;
    e.preventDefault();
  });
  // a space on a button clicks it when the key comes up; the key down has already handled it
  trigger.addEventListener('keyup', (e) => {
    if (e.key === ' ') e.preventDefault();
  });

  // rows: the pointer moves the open row, a click chooses; the button keeps the focus
  list.addEventListener('pointerdown', (e) => e.preventDefault());
  options.forEach((o, k) => {
    o.addEventListener('pointermove', () => {
      if (active !== k) setActive(k);
    });
    o.addEventListener('click', () => {
      choose(k);
      close(true);
    });
  });

  document.addEventListener('pointerdown', (e) => {
    if (isOpen() && !root.contains(e.target as Node)) close();
  });
  root.addEventListener('focusout', (e) => {
    if (isOpen() && !root.contains(e.relatedTarget as Node | null)) close();
  });
}
