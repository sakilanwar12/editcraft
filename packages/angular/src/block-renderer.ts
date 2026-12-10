import { ApplicationRef, createComponent, type EnvironmentInjector, type Type } from '@angular/core';
import type { NodeViewRenderer } from '@tiptap/core';

export interface AngularBlockInputs {
  node?: boolean;
  editor?: boolean;
  selected?: boolean;
}

/**
 * Mounts an Angular standalone component as a TipTap node view for a custom block.
 * The component can declare `node`, `editor` and `selected` inputs.
 */
export function createAngularBlockRenderer(
  component: Type<unknown>,
  injector: EnvironmentInjector,
  extraInputs: Record<string, unknown> = {},
): NodeViewRenderer {
  return (props) => {
    const host = document.createElement('div');
    host.className = 'ue-angular-block';
    host.dataset.nodeView = String(props.node.type.name);

    const ref = createComponent(component, { environmentInjector: injector });
    const appRef = injector.get(ApplicationRef);
    let currentNode = props.node;
    let selected = false;

    const applyInputs = () => {
      const inputs: Record<string, unknown> = {
        node: currentNode,
        editor: props.editor,
        selected,
        ...extraInputs,
      };
      Object.entries(inputs).forEach(([key, value]) => {
        try {
          ref.setInput(key, value);
        } catch {
          // Component does not declare this input — ignore.
        }
      });
      ref.changeDetectorRef.detectChanges();
    };

    applyInputs();
    appRef.attachView(ref.hostView);
    host.append(ref.location.nativeElement);

    return {
      dom: host,
      update: (updatedNode) => {
        if (updatedNode.type.name !== currentNode.type.name) return false;
        currentNode = updatedNode;
        applyInputs();
        return true;
      },
      selectNode: () => {
        selected = true;
        applyInputs();
        host.classList.add('is-selected');
      },
      deselectNode: () => {
        selected = false;
        applyInputs();
        host.classList.remove('is-selected');
      },
      stopEvent: () => true,
      destroy: () => {
        appRef.detachView(ref.hostView);
        ref.destroy();
        host.remove();
      },
    };
  };
}
