export interface PopoverField {
  name: string;
  label: string;
  placeholder?: string;
  value?: string;
  type?: 'text' | 'url' | 'color' | 'number';
  required?: boolean;
}

export interface PopoverOptions {
  anchor: HTMLElement;
  title: string;
  fields: PopoverField[];
  submitLabel?: string;
  removeLabel?: string;
  onSubmit: (values: Record<string, string>) => void | boolean | Promise<void>;
  onRemove?: () => void;
}

let activePopover: (() => void) | null = null;

export function closeActivePopover(): void {
  activePopover?.();
}

/** Small, accessible form popover used for links, images, video and table actions. */
export function openPopover(options: PopoverOptions): void {
  closeActivePopover();
  const { anchor, title, fields } = options;

  const portal = document.createElement('div');
  portal.className = 'ue-popover';
  portal.setAttribute('role', 'dialog');
  portal.setAttribute('aria-label', title);

  const form = document.createElement('form');
  form.className = 'ue-popover-form';

  const heading = document.createElement('div');
  heading.className = 'ue-popover-title';
  heading.textContent = title;

  form.append(heading);

  const inputs = new Map<string, HTMLInputElement>();
  fields.forEach((field) => {
    const label = document.createElement('label');
    label.className = 'ue-popover-field';
    const span = document.createElement('span');
    span.textContent = field.label;
    const input = document.createElement('input');
    input.type = field.type ?? 'text';
    input.name = field.name;
    input.placeholder = field.placeholder ?? '';
    input.value = field.value ?? '';
    input.required = Boolean(field.required);
    input.autocomplete = 'off';
    if (field.type === 'url') input.inputMode = 'url';
    label.append(span, input);
    inputs.set(field.name, input);
    form.append(label);
  });

  const error = document.createElement('div');
  error.className = 'ue-popover-error';
  error.setAttribute('role', 'alert');
  form.append(error);

  const actions = document.createElement('div');
  actions.className = 'ue-popover-actions';

  if (options.onRemove) {
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'ue-btn ue-btn-ghost ue-popover-remove';
    remove.textContent = options.removeLabel ?? 'Remove';
    remove.addEventListener('click', () => {
      options.onRemove?.();
      close();
    });
    actions.append(remove);
  }

  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'ue-btn ue-btn-ghost';
  cancel.textContent = 'Cancel';

  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'ue-btn ue-btn-primary';
  submit.textContent = options.submitLabel ?? 'Apply';

  actions.append(cancel, submit);
  form.append(actions);
  portal.append(form);
  document.body.append(portal);

  const close = () => {
    portal.remove();
    document.removeEventListener('mousedown', onOutside, true);
    document.removeEventListener('keydown', onKeydown, true);
    if (activePopover === close) activePopover = null;
    anchor.focus?.();
  };

  function onOutside(event: MouseEvent) {
    if (!portal.contains(event.target as globalThis.Node) && event.target !== anchor && !anchor.contains(event.target as globalThis.Node)) {
      close();
    }
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const values: Record<string, string> = {};
    inputs.forEach((input, name) => (values[name] = input.value.trim()));
    try {
      const result = await options.onSubmit(values);
      if (result !== false) close();
    } catch (caught) {
      error.textContent = caught instanceof Error ? caught.message : String(caught);
    }
  });
  cancel.addEventListener('click', close);

  document.addEventListener('mousedown', onOutside, true);
  document.addEventListener('keydown', onKeydown, true);
  activePopover = close;

  const rect = anchor.getBoundingClientRect();
  const width = 300;
  portal.style.position = 'fixed';
  portal.style.top = `${Math.min(window.innerHeight - 16, rect.bottom + 8)}px`;
  portal.style.left = `${Math.max(8, Math.min(window.innerWidth - width - 8, rect.left))}px`;
  portal.style.zIndex = '1000';
  portal.style.minWidth = `${width}px`;

  requestAnimationFrame(() => {
    const first = inputs.values().next().value as HTMLInputElement | undefined;
    first?.focus();
    first?.select?.();
  });
}

export interface ActionMenuItem {
  label: string;
  hint?: string;
  disabled?: boolean;
  destructive?: boolean;
  run: () => void;
}

/** Lightweight dropdown menu for toolbar/block actions. */
export function openActionMenu(anchor: HTMLElement, items: ActionMenuItem[]): void {
  closeActivePopover();
  const menu = document.createElement('div');
  menu.className = 'ue-action-menu ue-popover';
  menu.setAttribute('role', 'menu');

  const close = () => {
    menu.remove();
    document.removeEventListener('mousedown', onOutside, true);
    document.removeEventListener('keydown', onKeydown, true);
    menu.querySelector<HTMLElement>('button')?.blur();
    if (activePopover === close) activePopover = null;
  };

  function onOutside(event: MouseEvent) {
    if (!menu.contains(event.target as globalThis.Node) && event.target !== anchor && !anchor.contains(event.target as globalThis.Node)) close();
  }
  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
    }
  }

  items.forEach((item) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ue-action-item' + (item.destructive ? ' is-destructive' : '');
    button.setAttribute('role', 'menuitem');
    button.disabled = Boolean(item.disabled);
    const label = document.createElement('span');
    label.textContent = item.label;
    button.append(label);
    if (item.hint) {
      const hint = document.createElement('kbd');
      hint.textContent = item.hint;
      button.append(hint);
    }
    button.addEventListener('click', () => {
      close();
      item.run();
    });
    menu.append(button);
  });

  document.body.append(menu);
  document.addEventListener('mousedown', onOutside, true);
  document.addEventListener('keydown', onKeydown, true);
  activePopover = close;

  const rect = anchor.getBoundingClientRect();
  menu.style.position = 'fixed';
  menu.style.top = `${Math.min(window.innerHeight - 12, rect.bottom + 6)}px`;
  menu.style.left = `${Math.max(8, Math.min(window.innerWidth - 240, rect.left))}px`;
  menu.style.zIndex = '1000';
  menu.style.minWidth = '200px';
  requestAnimationFrame(() => menu.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus());
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  attrs?: Record<string, string>,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (attrs) Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}
