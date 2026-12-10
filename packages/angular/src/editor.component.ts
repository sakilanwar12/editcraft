import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  forwardRef,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { createEditor } from '@unieditor/core';
import type {
  AutosaveConfig,
  Extensions,
  RichContent,
  RichDocument,
  RichEditorInstance,
  SelectionInfo,
  SlashCommandItem,
  ThemeMode,
  ToolbarConfig,
  ToolbarItem,
  UploadAdapter,
} from '@unieditor/core';

/**
 * Angular 17+ standalone editor component.
 *
 * <rich-editor [(ngModel)]="doc" placeholder="Start writing…" (contentChange)="onChange($event)" />
 */
@Component({
  selector: 'rich-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<div #host class="ue-angular-host"></div>',
  styles: [':host { display: block; }'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => RichEditorComponent),
      multi: true,
    },
  ],
})
export class RichEditorComponent implements AfterViewInit, OnDestroy, OnChanges, ControlValueAccessor {
  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>;

  @Input() content: RichContent | null = null;
  @Input() placeholder = 'Start writing…';
  @Input() theme: ThemeMode = 'light';
  @Input() editable = true;
  @Input() readonly = false;
  @Input() autofocus: boolean | 'start' | 'end' | 'all' | number = false;
  @Input() toolbar: boolean | ToolbarConfig = true;
  @Input() slashMenu = true;
  @Input() bubbleMenu = true;
  @Input() blockHandle = true;
  @Input() spellcheck = true;
  @Input() minHeight?: number | string;
  @Input() maxHeight?: number | string;
  @Input() width?: number | string;
  @Input() primaryColor?: string;
  @Input() className = '';
  @Input() enabledBlocks?: string[];
  @Input() disabledBlocks?: string[];
  @Input() extensions?: Extensions;
  @Input() slashCommands?: SlashCommandItem[];
  @Input() toolbarItems?: ToolbarItem[];
  @Input() upload?: UploadAdapter;
  @Input() autosave?: AutosaveConfig;

  @Output() contentChange = new EventEmitter<RichDocument>();
  @Output() selectionChange = new EventEmitter<SelectionInfo>();
  @Output() ready = new EventEmitter<RichEditorInstance>();
  @Output() editorFocus = new EventEmitter<RichEditorInstance>();
  @Output() editorBlur = new EventEmitter<RichEditorInstance>();
  @Output() uploadError = new EventEmitter<{ error: unknown; file: File }>();

  readonly contentSignal = signal<RichDocument | null>(null);
  readonly editorSignal = signal<RichEditorInstance | null>(null);
  readonly isReady = signal(false);

  private instance: RichEditorInstance | null = null;
  private pendingValue: RichContent | null = null;
  private lastValue = '';
  private onChangeFn: (value: RichDocument) => void = () => undefined;
  private onTouchedFn: () => void = () => undefined;

  get editor(): RichEditorInstance | null {
    return this.instance;
  }

  ngAfterViewInit(): void {
    this.instance = createEditor({
      element: this.host.nativeElement,
      content: this.pendingValue ?? this.content ?? '',
      placeholder: this.placeholder,
      theme: this.theme,
      editable: this.editable && !this.readonly,
      autofocus: this.autofocus as never,
      toolbar: this.toolbar,
      slashMenu: this.slashMenu,
      bubbleMenu: this.bubbleMenu,
      blockHandle: this.blockHandle,
      spellcheck: this.spellcheck,
      minHeight: this.minHeight,
      maxHeight: this.maxHeight,
      width: this.width,
      primaryColor: this.primaryColor,
      className: this.className,
      enabledBlocks: this.enabledBlocks,
      disabledBlocks: this.disabledBlocks,
      extensions: this.extensions,
      slashCommands: this.slashCommands,
      toolbarItems: this.toolbarItems,
      upload: this.upload,
      autosave: this.autosave,
      onChange: (doc) => {
        this.lastValue = JSON.stringify(doc);
        this.contentSignal.set(doc);
        this.contentChange.emit(doc);
        this.onChangeFn(doc);
      },
      onSelectionChange: (selection) => this.selectionChange.emit(selection),
      onReady: (instance) => {
        this.isReady.set(true);
        this.ready.emit(instance);
      },
      onFocus: (instance) => this.editorFocus.emit(instance),
      onBlur: (instance) => {
        this.onTouchedFn();
        this.editorBlur.emit(instance);
      },
      onUploadError: (error, file) => this.uploadError.emit({ error, file }),
    });
    this.editorSignal.set(this.instance);
    this.isReady.set(true);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.instance) return;
    if (changes['theme'] && !changes['theme'].firstChange) this.instance.setTheme(this.theme);
    if ((changes['editable'] || changes['readonly']) && !changes['editable']?.firstChange) {
      this.instance.setEditable(this.editable && !this.readonly);
    }
    if (changes['placeholder'] && !changes['placeholder'].firstChange) this.instance.setPlaceholder(this.placeholder);
    if (changes['content'] && !changes['content'].firstChange) {
      const next = this.content;
      if (next && JSON.stringify(next) !== this.lastValue) this.instance.setContent(next);
    }
  }

  ngOnDestroy(): void {
    this.instance?.destroy();
    this.instance = null;
    this.editorSignal.set(null);
    this.isReady.set(false);
  }

  // Public API ------------------------------------------------------------
  getContent(): RichDocument | null {
    return this.instance?.getContent() ?? null;
  }
  getHTML(): string {
    return this.instance?.getHTML() ?? '';
  }
  getMarkdown(): string {
    return this.instance?.getMarkdown() ?? '';
  }
  getText(): string {
    return this.instance?.getText() ?? '';
  }
  setContent(content: RichContent, format?: 'json' | 'html' | 'markdown' | 'text'): void {
    this.instance?.setContent(content, format);
  }
  clearContent(): void {
    this.instance?.clearContent();
  }
  focus(position?: 'start' | 'end' | 'all' | number): void {
    this.instance?.focus(position);
  }
  blur(): void {
    this.instance?.blur();
  }
  undo(): void {
    this.instance?.undo();
  }
  redo(): void {
    this.instance?.redo();
  }
  setEditable(value: boolean): void {
    this.instance?.setEditable(value);
  }

  // ControlValueAccessor ------------------------------------------------
  writeValue(value: RichContent | null): void {
    this.pendingValue = value;
    if (!value) return;
    if (!this.instance) return;
    const serialized = JSON.stringify(value);
    if (serialized === this.lastValue || serialized === JSON.stringify(this.instance.getContent())) return;
    this.lastValue = serialized;
    this.instance.setContent(value);
    this.contentSignal.set(this.instance.getContent());
  }

  registerOnChange(fn: (value: RichDocument) => void): void {
    this.onChangeFn = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.instance?.setEditable(!isDisabled);
  }
}
