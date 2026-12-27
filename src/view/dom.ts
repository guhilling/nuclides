type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown>;

/** Creates an element. `on…` props are listeners, `style` takes custom properties too; texts are never read as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  return fill(document.createElement(tag), props, children);
}

export function s<K extends keyof SVGElementTagNameMap>(tag: K, props: Props = {}, ...children: (Child | Child[])[]): SVGElementTagNameMap[K] {
  return fill(document.createElementNS('http://www.w3.org/2000/svg', tag), props, children);
}

function fill<E extends HTMLElement | SVGElement>(element: E, props: Props, children: (Child | Child[])[]): E {
  for (const [key, value] of Object.entries(props)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value as EventListener);
    else element.setAttribute(key, value === true ? '' : String(value));
  }
  element.append(...children.flat().filter((child): child is Node | string | number => child !== null && child !== undefined && child !== false).map((child) => (typeof child === 'number' ? String(child) : child)));
  return element;
}

/** Rebuilds a part of the page, and gives the focus back to the control that had it. */
export function rebuild(root: HTMLElement, children: (Node | string)[]): void {
  const controls = () => [...root.querySelectorAll<HTMLElement>('a, button, input, select')];
  const active = document.activeElement as HTMLElement | null;
  // An open menu goes with the old page; its button takes the focus.
  const at = controls().indexOf(active?.closest('.picker')?.querySelector('button') ?? active!);
  root.replaceChildren(...children);
  if (at >= 0) controls()[at]?.focus({ preventScroll: true });
}

export const find = <E extends Element = HTMLElement>(selector: string): E => {
  const element = document.querySelector<E>(selector);
  if (!element) throw new Error(`Missing on the page: ${selector}`);
  return element;
};
