import { h } from './dom.ts';

interface Choice {
  id: string;
  label: string;
  /** Explains the choice after a while under the pointer. */
  tip: string;
  value: string;
  groups: { label?: string; options: [value: string, name: string][] }[];
  onpick(value: string): void;
}

/**
 * A selection whose list is drawn by the page. The system's own menu follows the system's colours instead of the
 * page's: over the dark chart, macOS shows grey on grey.
 */
export function picker({ id, label, tip, value, groups, onpick }: Choice): HTMLElement {
  const name = groups.flatMap(({ options }) => options).find(([x]) => x === value)?.[1] ?? '';
  const button = h('button', { id, type: 'button', class: 'pick-button', value, 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-label': `${label}: ${name}`, 'aria-description': tip, 'data-tip': tip }, h('span', {}, name));
  const option = ([x, text]: [string, string]) => h('div', { role: 'option', tabindex: '-1', 'data-value': x, 'aria-selected': String(x === value) }, text);
  const list = h(
    'div',
    { class: 'menu', role: 'listbox', 'aria-label': label, popover: 'auto' },
    groups.map((group) => (group.label ? h('div', { role: 'group', 'aria-label': group.label }, h('div', { class: 'group', 'aria-hidden': 'true' }, group.label), group.options.map(option)) : group.options.map(option))).flat(),
  );
  const options = [...list.querySelectorAll<HTMLElement>('[role=option]')];
  const pick = (chosen: HTMLElement | null | undefined) => {
    if (!chosen) return;
    list.hidePopover();
    button.focus();
    if (chosen.dataset.value !== value) onpick(chosen.dataset.value!);
  };
  const open = () => {
    list.showPopover();
    const box = button.getBoundingClientRect();
    list.style.top = `${box.bottom + 6}px`;
    list.style.maxHeight = `${innerHeight - box.bottom - 18}px`;
    list.style.left = `${Math.max(8, Math.min(box.left, innerWidth - list.offsetWidth - 8))}px`;
    (options.find((x) => x.getAttribute('aria-selected') === 'true') ?? options[0])?.focus();
  };
  // The browser's own link between the two, so that a second click closes the list instead of opening it again.
  button.popoverTargetElement = list;
  button.addEventListener('click', (event) => {
    event.preventDefault();
    if (list.matches(':popover-open')) list.hidePopover();
    else open();
  });
  button.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    open();
  });
  list.addEventListener('toggle', (event) => button.setAttribute('aria-expanded', String((event as ToggleEvent).newState === 'open')));
  list.addEventListener('click', (event) => pick((event.target as Element).closest<HTMLElement>('[role=option]')));
  let typed = '';
  let since = 0;
  list.addEventListener('keydown', (event) => {
    const at = options.indexOf(document.activeElement as HTMLElement);
    const moves: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: options.length - 1 };
    const to = moves[event.key];
    if (to !== undefined) options[Math.max(0, Math.min(options.length - 1, to))]!.focus();
    else if (event.key === 'Enter' || event.key === ' ') pick(options[at]);
    else if (event.key === 'Escape') {
      list.hidePopover();
      button.focus();
    } else if (event.key === 'Tab') {
      // On from the button, not from the end of a list that is gone.
      list.hidePopover();
      button.focus();
      return;
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      typed = event.timeStamp - since > 800 ? event.key : typed + event.key;
      since = event.timeStamp;
      options.find((x) => x.textContent!.toLowerCase().startsWith(typed.toLowerCase()))?.focus();
    } else return;
    // The page has its own use for these keys.
    event.preventDefault();
    event.stopPropagation();
  });
  return h('div', { class: 'picker' }, button, list);
}
