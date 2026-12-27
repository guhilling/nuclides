import { h } from './dom.ts';

const DELAY = 1000;

/**
 * Explains whatever has a `data-tip`, once the pointer has rested on it or the keyboard's focus stays there.
 * The browser's own tooltips are small, late, and never come up for the keyboard.
 */
export function explainOnHover(): void {
  const tip = h('div', { class: 'tip', role: 'tooltip', popover: 'manual', 'aria-hidden': 'true' });
  document.body.append(tip);
  let timer = 0;
  let owner: HTMLElement | null = null;
  // A tapped text field counts as `:focus-visible` too.
  let byKeyboard = false;
  const hide = () => {
    clearTimeout(timer);
    owner = null;
    if (tip.matches(':popover-open')) tip.hidePopover();
  };
  const show = () => {
    // The header may have been drawn anew in the meantime.
    if (!owner?.isConnected || document.querySelector('.menu:popover-open')) return;
    tip.textContent = owner.dataset.tip!;
    tip.showPopover();
    const box = owner.getBoundingClientRect();
    const below = box.bottom + 8;
    tip.style.top = `${below + tip.offsetHeight > innerHeight ? box.top - 8 - tip.offsetHeight : below}px`;
    tip.style.left = `${Math.max(8, Math.min(box.left + box.width / 2 - tip.offsetWidth / 2, innerWidth - tip.offsetWidth - 8))}px`;
  };
  const enter = (target: EventTarget | null) => {
    const next = target instanceof Element ? target.closest<HTMLElement>('[data-tip]') : null;
    if (next === owner) return;
    hide();
    owner = next;
    if (next) timer = window.setTimeout(show, DELAY);
  };
  document.addEventListener('pointerover', (event) => event.pointerType === 'mouse' && enter(event.target));
  document.documentElement.addEventListener('pointerleave', hide);
  document.addEventListener('focusin', (event) => byKeyboard && enter(event.target));
  document.addEventListener('focusout', hide);
  for (const type of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(type, () => {
    byKeyboard = type === 'keydown';
    // Stays away until the pointer comes back.
    clearTimeout(timer);
    if (tip.matches(':popover-open')) tip.hidePopover();
  }, { capture: true, passive: true });
}
