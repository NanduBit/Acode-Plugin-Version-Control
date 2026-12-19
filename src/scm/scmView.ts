import { config } from "../base/config";
import { decorationService } from "../base/decorationService";
import { Disposable, DisposableMap, DisposableStore, IDisposable } from "../base/disposable";
import { Emitter, Event } from "../base/event";
import { CollapsableList, IListContextMenuEvent, IListDelegate, IListEvent, IListMouseEvent, IListRenderer, unthemedListStyles } from "../base/list";
import { SCMMenuItemAction } from "./menus";
import { IResourceNode, ResourceTree } from "./resourceTree";
import { RepositoryRenderer } from "./scmRepositoryRenderer";
import { ISCMActionButton, ISCMActionButtonDescriptor, ISCMCommandService, ISCMInput, ISCMMenu, ISCMMenuItemAction, ISCMMenuService, ISCMProvider, ISCMRepository, ISCMRepositoryMenus, ISCMResource, ISCMResourceGroup, ISCMSeparator, ISCMService, ISCMViewService, ISCMViewVisibleRepositoryChangeEvent, ViewMode } from "./types";
import { disposableTimeout, isSCMActionButton, isSCMInput, isSCMRepository, isSCMResource, isSCMResourceGroup, isSCMResourceNode, isSCMSeparator, renderLabelWithIcon } from "./utils";
import { IView } from "./views";
import {
  historyItemRefColor,
  historyItemRemoteRefColor,
  renderSCMHistoryItemGraph,
  SCMHistoryGraphItemViewModel,
  toSCMHistoryItemViewModelArray
} from "./scmHistoryGraph";

const selectmenu = acode.require('select');
const Url = acode.require('Url');

interface TimelineEmptyElement {
  readonly type: 'timeline-empty';
  readonly provider: ISCMProvider;
  readonly message: string;
}

type TreeElement = ISCMRepository | ISCMInput | ISCMActionButton | ISCMSeparator | ISCMResourceGroup | ISCMResource | IResourceNode<ISCMResource, ISCMResourceGroup> | TimelineEmptyElement;

function isTimelineEmpty(element: TreeElement): element is TimelineEmptyElement {
  return 'type' in element && element.type === 'timeline-empty';
}

function isSelectableResource(element: TreeElement | undefined): element is ISCMResource {
  return !!element && isSCMResource(element) && element.contextValue !== 'commit';
}

function getResourceSelectionKey(resource: ISCMResource): string {
  return `${resource.resourceGroup.provider.id}:${resource.resourceGroup.id}:${resource.sourceUri}`;
}

export class SCMSeparatorRenderer implements IListRenderer<ISCMSeparator, void> {

  static readonly TEMPLATE_ID = 'separator';
  get templateId(): string { return SCMSeparatorRenderer.TEMPLATE_ID; }

  renderTemplate(container: HTMLElement): void {
    container.classList.add('scm-separator');
    container.appendChild(tag('div', { className: 'separator' }));
  }

  renderElement(element: ISCMSeparator, index: number, templateData: void): void {

  }

  disposeTemplate(templateData: void): void {

  }
}

interface ActionButtonTemplate {
  readonly actionButton: SCMActionButton;
  diposable: IDisposable;
  readonly templateDisposable: IDisposable;
}

class ActionButtonRenderer implements IListRenderer<ISCMActionButton, ActionButtonTemplate> {

  static readonly DEFAULT_HEIGHT = 40;

  static readonly TEMPLATE_ID = 'actionButton';
  get templateId(): string { return ActionButtonRenderer.TEMPLATE_ID; }

  private actionButtons = new Map<ISCMActionButton, SCMActionButton>();

  constructor(private scmMenuService: ISCMMenuService) { }

  renderTemplate(container: HTMLElement): ActionButtonTemplate {
    container.classList.add('scm-action-button');
    const buttonContainer = container.appendChild(tag('div', { className: 'button-container' }));
    const actionButton = new SCMActionButton(buttonContainer, this.scmMenuService);
    return { actionButton, diposable: Disposable.None, templateDisposable: actionButton };
  }

  renderElement(actionButton: ISCMActionButton, index: number, templateData: ActionButtonTemplate): void {
    templateData.diposable.dispose();

    const disposables = new DisposableStore();
    templateData.actionButton.setButton(actionButton.buton);

    // Remember action button
    this.actionButtons.set(actionButton, templateData.actionButton);
    disposables.add({ dispose: () => this.actionButtons.delete(actionButton) });

    templateData.diposable = disposables;
  }

  disposeElement(element: ISCMActionButton, index: number, templateData: ActionButtonTemplate): void {
    templateData.diposable.dispose();
  }

  disposeTemplate(templateData: ActionButtonTemplate): void {
    templateData.diposable.dispose();
    templateData.templateDisposable.dispose();
  }
}

interface InputTemplate {
  readonly inputWidget: SCMInputWidget;
  inputWidgetHeight: number;
  readonly elementDisposables: DisposableStore;
  readonly templateDisposable: IDisposable;
}

let WIDGET_ID = 0;

class InputRenderer implements IListRenderer<ISCMInput, InputTemplate> {

  public static readonly DEFAULT_HEIGHT = 46;

  public static readonly TEMPLATE_ID = 'input';
  get templateId(): string { return InputRenderer.TEMPLATE_ID; }

  private inputWidgets = new Map<ISCMInput, SCMInputWidget>();
  private contentHeights = new WeakMap<ISCMInput, number>();

  constructor(private updateHeight: (input: ISCMInput, height: number) => void) { }

  renderTemplate(container: HTMLElement): InputTemplate {
    container.classList.add('scm-input');

    const templateDisposable = new DisposableStore();
    const inputWidget = new SCMInputWidget(container);
    templateDisposable.add(inputWidget);

    return { inputWidget, inputWidgetHeight: InputRenderer.DEFAULT_HEIGHT, elementDisposables: new DisposableStore(), templateDisposable };
  }

  renderElement(input: ISCMInput, index: number, templateData: InputTemplate): void {
    templateData.inputWidget.input = input;

    // Remember widget
    this.inputWidgets.set(input, templateData.inputWidget);
    templateData.elementDisposables.add({
      dispose: () => this.inputWidgets.delete(input)
    });

    // Reset widget height so it's recalculated
    templateData.inputWidgetHeight = InputRenderer.DEFAULT_HEIGHT;

    // Rerender the element whenever the editor content height changes
    const onDidChangeContentHeight = () => {
      const contentHeight = templateData.inputWidget.getContentHeight();
      this.contentHeights.set(input, contentHeight);

      if (templateData.inputWidgetHeight !== contentHeight) {
        this.updateHeight(input, contentHeight);
        templateData.inputWidgetHeight = contentHeight;
      }
    };

    const startListeningContentHeightChange = () => {
      templateData.elementDisposables.add(templateData.inputWidget.onDidChangeContentHeight(onDidChangeContentHeight));
      onDidChangeContentHeight();
    };

    // Setup height change listener on next tick
    disposableTimeout(startListeningContentHeightChange, 0, templateData.elementDisposables);
  }

  disposeElement(element: ISCMInput, index: number, templateData: InputTemplate): void {
    templateData.elementDisposables.clear();
  }

  disposeTemplate(templateData: InputTemplate): void {
    templateData.elementDisposables.dispose();
    templateData.templateDisposable.dispose();
  }

  getHeight(input: ISCMInput): number {
    return (this.contentHeights.get(input) ?? InputRenderer.DEFAULT_HEIGHT);
  }

  getRenderedInputWidget(input: ISCMInput): SCMInputWidget | undefined {
    return this.inputWidgets.get(input);
  }
}

interface ResourceGroupTemplate {
  readonly container: HTMLElement;
  readonly icon: HTMLElement;
  readonly name: HTMLElement;
  readonly count: HTMLElement;
  readonly elementDisposables: DisposableStore;
}

class ResourceGroupRenderer implements IListRenderer<ISCMResourceGroup, ResourceGroupTemplate> {
  public static readonly TEMPLATE_ID = 'resource group';
  get templateId(): string { return ResourceGroupRenderer.TEMPLATE_ID; }

  constructor(
    private isCollapsed: (group: ISCMResourceGroup) => boolean
  ) { }

  renderTemplate(container: HTMLElement): ResourceGroupTemplate {
    container.classList.add('resource-group');
    const icon = container.appendChild(tag('span', { className: 'icon indicator' }));
    const name = container.appendChild(tag('span', { className: 'text' }));
    const countContainer = container.appendChild(tag('span', { className: 'count-container' }));
    const count = countContainer.appendChild(tag('span', { className: 'count' }));
    return { container, icon, name, count, elementDisposables: new DisposableStore() };
  }

  renderElement(group: ISCMResourceGroup, index: number, templateData: ResourceGroupTemplate): void {
    const collapsed = this.isCollapsed(group);
    templateData.container.dataset.group = group.id;
    templateData.container.dataset.provider = group.provider.id;

    if (collapsed) {
      templateData.container.classList.remove('expanded');
    } else {
      templateData.container.classList.add('expanded');
    }

    templateData.name.textContent = group.label;
    templateData.count.textContent = `${group.resources.length}`;
  }

  disposeElement(element: ISCMResourceGroup, index: number, templateData: ResourceGroupTemplate): void {
    templateData.elementDisposables.clear();
  }

  disposeTemplate(templateData: ResourceGroupTemplate): void {
    templateData.elementDisposables.dispose();
  }
}

class TimelineEmptyRenderer implements IListRenderer<TimelineEmptyElement, HTMLElement> {
  static readonly TEMPLATE_ID = 'timeline-empty';

  get templateId(): string { return TimelineEmptyRenderer.TEMPLATE_ID; }

  renderTemplate(container: HTMLElement): HTMLElement {
    container.classList.add('timeline-empty');
    return container;
  }

  renderElement(element: TimelineEmptyElement, index: number, templateData: HTMLElement): void {
    templateData.textContent = element.message;
  }

  disposeTemplate(templateData: HTMLElement): void { }
}

interface CommitResourceInfo {
  readonly hash: string;
  readonly shortHash: string;
  readonly subject: string;
  readonly author: string;
  readonly date: string;
  readonly parents: readonly string[];
  readonly refs: readonly CommitRefInfo[];
  readonly isHead: boolean;
  readonly isRemote: boolean;
  readonly isMerge: boolean;
}

type CommitRefKind = 'local' | 'remote' | 'tag';

interface CommitRefInfo {
  readonly label: string;
  readonly kind: CommitRefKind;
  readonly isHead: boolean;
}

function parseCommitResourceUri(uri: string): CommitResourceInfo | undefined {
  if (!uri.startsWith('git-commit://')) {
    return undefined;
  }

  const queryIndex = uri.indexOf('?');
  if (queryIndex === -1) {
    return undefined;
  }

  const params = new URLSearchParams(uri.substring(queryIndex + 1));
  const refs: CommitRefInfo[] = [];
  for (const rawRef of params.getAll('ref')) {
    const isHead = rawRef === 'HEAD' || rawRef.startsWith('HEAD -> ');
    let label = rawRef.replace(/^HEAD -> /, '');
    let kind: CommitRefKind = 'local';

    if (label.startsWith('refs/heads/')) {
      label = label.slice('refs/heads/'.length);
    } else if (label.startsWith('refs/remotes/')) {
      label = label.slice('refs/remotes/'.length);
      kind = 'remote';
    } else if (label.startsWith('refs/tags/')) {
      label = label.slice('refs/tags/'.length);
      kind = 'tag';
    } else if (label.startsWith('tag: ')) {
      label = label.slice('tag: '.length);
      kind = 'tag';
    } else if (/^(origin|upstream)\//.test(label)) {
      kind = 'remote';
    }

    if (label && (label !== 'HEAD' || isHead)) {
      refs.push({ label, kind, isHead });
    }
  }
  const parents = params.getAll('parent');

  return {
    hash: params.get('hash') || '',
    shortHash: params.get('shortHash') || '',
    subject: params.get('subject') || params.get('hash') || '',
    author: params.get('author') || '',
    date: params.get('date') || '',
    parents,
    refs,
    isHead: refs.some(ref => ref.isHead),
    isRemote: refs.some(ref => ref.kind === 'remote'),
    isMerge: parents.length > 1
  };
}

type CommitGraphLayout = SCMHistoryGraphItemViewModel;

const commitGraphCache = new WeakMap<ISCMResourceGroup, {
  readonly resources: readonly ISCMResource[];
  readonly layouts: ReadonlyMap<string, CommitGraphLayout>;
}>();

function getCommitReferenceId(ref: CommitRefInfo): string {
  return `${ref.kind}:${ref.label}`;
}

function getCommitGraphLayouts(group: ISCMResourceGroup): ReadonlyMap<string, CommitGraphLayout> {
  const cached = commitGraphCache.get(group);
  if (
    cached &&
    cached.resources.length === group.resources.length &&
    cached.resources.every((resource, index) => resource === group.resources[index])
  ) {
    return cached.layouts;
  }

  const commits = group.resources
    .map(resource => ({ uri: resource.sourceUri, info: parseCommitResourceUri(resource.sourceUri) }))
    .filter((entry): entry is { uri: string; info: CommitResourceInfo } => !!entry.info);
  const colorMap = new Map<string, string | undefined>();
  const historyItems = commits.map(({ info }) => ({
    id: info.hash,
    parentIds: info.parents,
    references: [...info.refs]
      .sort((left, right) => Number(right.isHead) - Number(left.isHead) ||
        Number(right.kind === 'remote') - Number(left.kind === 'remote'))
      .map(ref => ({ id: getCommitReferenceId(ref), name: ref.label }))
  }));
  let currentHistoryItemRef: { id: string; revision: string } | undefined;

  for (const { info } of commits) {
    for (const ref of info.refs) {
      const refId = getCommitReferenceId(ref);
      if (ref.isHead) {
        colorMap.set(refId, historyItemRefColor);
        currentHistoryItemRef ??= { id: refId, revision: info.hash };
      } else if (ref.kind === 'remote') {
        colorMap.set(refId, historyItemRemoteRefColor);
      }
    }
  }

  const viewModels = toSCMHistoryItemViewModelArray(historyItems, colorMap, currentHistoryItemRef);
  const layouts = new Map<string, CommitGraphLayout>();
  commits.forEach(({ uri }, index) => layouts.set(uri, viewModels[index]));

  const resources = [...group.resources];
  commitGraphCache.set(group, { resources, layouts });
  return layouts;
}

function getCommitRefIcon(ref: CommitRefInfo): string {
  if (ref.isHead) {
    return 'vscode-codicons_target';
  }
  if (ref.kind === 'tag') {
    return 'vscode-codicons_tag';
  }
  if (ref.kind === 'remote') {
    return 'vscode-codicons_cloud';
  }
  return 'vscode-codicons_git_branch';
}

function getCommitRefColor(ref: CommitRefInfo): string | undefined {
  if (ref.isHead) {
    return historyItemRefColor;
  }
  return ref.kind === 'remote' ? historyItemRemoteRefColor : undefined;
}

function createCommitRefBadge(ref: CommitRefInfo, showName: boolean, count = 1): HTMLElement {
  const badge = tag('div', { className: `commit-ref label ${ref.kind}${ref.isHead ? ' head' : ''}` });
  badge.title = count > 1 ? `${ref.label} (${count})` : ref.label;
  if (getCommitRefColor(ref)) {
    badge.classList.add('colored');
  }
  if (count > 1) {
    badge.appendChild(tag('span', { className: 'count', textContent: `${count}` }));
  }
  badge.appendChild(tag('span', { className: `icon ${getCommitRefIcon(ref)}` }));
  if (showName) {
    badge.appendChild(tag('span', { className: 'description', textContent: ref.label }));
  }
  return badge;
}

function renderCommitRefBadges(refs: readonly CommitRefInfo[]): HTMLElement {
  const container = tag('div', { className: 'commit-refs label-container' });
  const sortedRefs = [...refs]
    .filter(ref => ref.label !== 'HEAD')
    .sort((left, right) => Number(right.isHead) - Number(left.isHead) ||
      Number(right.kind === 'remote') - Number(left.kind === 'remote'));
  const remainingRefs = [...sortedRefs];

  if (remainingRefs.length > 0 && getCommitRefColor(remainingRefs[0])) {
    container.appendChild(createCommitRefBadge(remainingRefs.shift()!, true));
  }

  const coloredRefsByIcon = new Map<string, CommitRefInfo[]>();
  for (const ref of remainingRefs) {
    if (!getCommitRefColor(ref)) {
      continue;
    }

    const icon = getCommitRefIcon(ref);
    const refsForIcon = coloredRefsByIcon.get(icon) ?? [];
    refsForIcon.push(ref);
    coloredRefsByIcon.set(icon, refsForIcon);
  }

  for (const refsForIcon of coloredRefsByIcon.values()) {
    container.appendChild(createCommitRefBadge(refsForIcon[0], false, refsForIcon.length));
  }

  return container;
}

interface ResourceTemplate {
  readonly container: HTMLElement;
  readonly name: HTMLElement;
  readonly icon: HTMLElement;
  readonly letter: HTMLElement;
  readonly elementDisposables: DisposableStore;
}

function getDepth(node: IResourceNode<any, any> | undefined): number {
  let depth = 0;
  while (node && node.parent) {
    depth++;
    node = node.parent;
  }
  return depth;
}

class ResourceRenderer implements IListRenderer<ISCMResource | IResourceNode<ISCMResource, ISCMResourceGroup>, ResourceTemplate> {

  public static readonly TEMPLATE_ID = 'resource';
  get templateId(): string { return ResourceRenderer.TEMPLATE_ID; }

  constructor(private viewMode: () => ViewMode) { }

  renderTemplate(container: HTMLElement): ResourceTemplate {
    const icon = container.appendChild(tag('span'));
    const name = container.appendChild(tag('span', { className: 'text' }));
    const letter = container.appendChild(tag('span', { className: 'letter' }));
    return { container, name, icon, letter, elementDisposables: new DisposableStore() };
  }

  renderElement(resourceOrFolder: ISCMResource | IResourceNode<ISCMResource, ISCMResourceGroup>, index: number, templateData: ResourceTemplate): void {
    const isNode = ResourceTree.isResourceNode(resourceOrFolder);
    const uri = isNode ? resourceOrFolder.uri : resourceOrFolder.sourceUri;
    const commitInfo = !isNode && resourceOrFolder.contextValue === 'commit' ? parseCommitResourceUri(uri) : undefined;
    const resourceGroup = isNode ? undefined : resourceOrFolder.resourceGroup;
    const fileName = isNode ? resourceOrFolder.name : (uri.split('/').pop() || uri);

    let depth = 0;

    if (this.viewMode() === ViewMode.Tree) {
      if (isNode) {
        depth = getDepth(resourceOrFolder);
      } else {
        if (resourceOrFolder.resourceGroup) {
          const node = resourceOrFolder.resourceGroup.resourceTree.getNode(uri);
          depth = getDepth(node);
        }
      }
    }

    templateData.container.classList.add('resource');
    templateData.container.classList.toggle('commit-resource', !!commitInfo);
    templateData.container.classList.toggle('commit-head', !!commitInfo?.isHead);
    templateData.container.classList.toggle('commit-remote', !!commitInfo?.isRemote && !commitInfo.isHead);
    templateData.container.classList.toggle('commit-merge', !!commitInfo?.isMerge);
    templateData.container.style.paddingLeft = `${depth * 20}px`;
    const commitMeta = templateData.container.querySelector('.commit-meta') as HTMLElement | null;
    const existingRefs = templateData.container.querySelector('.commit-refs') as HTMLElement | null;
    templateData.icon.replaceChildren();
    templateData.name.style.order = '';
    templateData.letter.style.order = '';
    templateData.icon.style.order = '';
    templateData.letter.textContent = '';
    templateData.letter.removeAttribute('style');
    templateData.name.classList.remove('strike-through');
    templateData.name.classList.remove('commit-message');
    if (commitMeta) {
      commitMeta.remove();
    }
    if (!commitInfo && existingRefs) {
      existingRefs.remove();
    }

    if (commitInfo) {
      const graphViewModel = resourceGroup ? getCommitGraphLayouts(resourceGroup).get(uri) : undefined;
      templateData.icon.className = 'commit-graph-container';
      templateData.icon.classList.toggle('current', graphViewModel?.kind === 'HEAD');
      if (graphViewModel) {
        templateData.icon.appendChild(renderSCMHistoryItemGraph(graphViewModel));
      }

      templateData.name.classList.add('commit-message');

      let refsElement = existingRefs;
      if (!refsElement) {
        refsElement = tag('div', { className: 'commit-refs label-container' });
        templateData.container.insertBefore(refsElement, templateData.letter);
      }
      const renderedRefs = renderCommitRefBadges(commitInfo.refs);
      refsElement.className = renderedRefs.className;
      refsElement.replaceChildren(...Array.from(renderedRefs.childNodes));

      templateData.name.textContent = commitInfo.subject;
      templateData.container.title = [commitInfo.shortHash, commitInfo.author, commitInfo.date].filter(Boolean).join(' • ');
    } else if (isNode) {
      templateData.icon.className = 'icon folder';
      templateData.icon.classList.remove('current');
      templateData.name.textContent = fileName;
      templateData.container.removeAttribute('title');
    } else {
      templateData.name.textContent = fileName;
      templateData.icon.className = resourceOrFolder.decorations.icon || '';
      templateData.container.removeAttribute('title');

      if (resourceOrFolder.decorations.strikeThrough) {
        templateData.name.classList.add('strike-through');
        templateData.elementDisposables.add(Disposable.toDisposable(() => {
          templateData.name.classList.remove('strike-through');
        }));
      }

      const decoration = decorationService.getDecoration(uri);

      if (decoration?.badge) {
        templateData.letter.textContent = decoration.badge;
        if (decoration.color) templateData.letter.style.color = decoration.color;
      }
    }

    templateData.container.dataset.type = commitInfo ? 'commit' : isNode ? 'dir' : 'file';
    templateData.container.dataset.name = commitInfo ? commitInfo.subject : fileName;
  }

  disposeElement(element: ISCMResource | IResourceNode<ISCMResource, ISCMResourceGroup>, index: number, template: ResourceTemplate): void {
    template.elementDisposables.clear();
  }

  disposeTemplate(template: ResourceTemplate): void {
    template.elementDisposables.dispose();
  }
}

class ListDelegate implements IListDelegate<TreeElement> {

  constructor(private readonly inputRenderer: InputRenderer) { }

  getHeight(element: TreeElement): number {
    if (isSCMInput(element)) {
      return this.inputRenderer.getHeight(element);
    } else if (isSCMActionButton(element)) {
      return ActionButtonRenderer.DEFAULT_HEIGHT + 8;
    } else if (isSCMSeparator(element)) {
      return 5;
    } else if (isSCMResource(element) && element.contextValue === 'commit') {
      return 22;
    } else {
      return 34;
    }
  }

  getTemplateId(element: TreeElement): string {
    if (isTimelineEmpty(element)) {
      return TimelineEmptyRenderer.TEMPLATE_ID;
    } else if (isSCMRepository(element)) {
      return RepositoryRenderer.TEMPLATE_ID;
    } else if (isSCMInput(element)) {
      return InputRenderer.TEMPLATE_ID;
    } else if (isSCMActionButton(element)) {
      return ActionButtonRenderer.TEMPLATE_ID;
    } else if (isSCMSeparator(element)) {
      return SCMSeparatorRenderer.TEMPLATE_ID;
    } else if (isSCMResourceGroup(element)) {
      return ResourceGroupRenderer.TEMPLATE_ID;
    } else if (isSCMResource(element) || isSCMResourceNode(element)) {
      return ResourceRenderer.TEMPLATE_ID;
    } else {
      throw new Error('Unknown element');
    }
  }

  isSupportedSwipeRight(element: TreeElement): boolean {
    return isSelectableResource(element);
  }
}

class SCMInputWidget {
  readonly id: string;

  private _input: ISCMInput | undefined;
  private readonly inputElement: HTMLTextAreaElement;

  private readonly repositoryDisposables = new DisposableStore();
  private readonly disposables = new DisposableStore();

  private _onDidChangeContentHeight = new Emitter<void>()
  readonly onDidChangeContentHeight: Event<void> = this._onDidChangeContentHeight.event;

  get input(): ISCMInput | undefined {
    return this._input;
  }

  set input(input: ISCMInput | undefined) {
    if (input === this.input) {
      return;
    }

    this.repositoryDisposables.clear();

    if (!input) {
      this.inputElement.value = '';
      this._input = undefined;
      return;
    }

    this.inputElement.value = input.value;

    const updatePlaceholderText = () => {
      const placeholder = input.placeholder;
      this.inputElement.placeholder = placeholder;
    }
    this.repositoryDisposables.add(input.onDidChangePlaceholder(updatePlaceholderText));
    updatePlaceholderText();

    const updateEnablement = (enabled: boolean) => {
      this.inputElement.disabled = !enabled;
    };
    this.repositoryDisposables.add(input.onDidChangeEnablement(enabled => updateEnablement(enabled)));
    updateEnablement(input.enabled);

    this._input = input;
  }

  constructor(container: HTMLElement) {
    this.id = `widget-${WIDGET_ID + 1}`;
    const inputContainer = container.appendChild(tag('div', { className: 'scm-input-container' }));
    this.inputElement = inputContainer.appendChild(tag('textarea', { className: 'input-textarea' }));
    this.inputElement.rows = 1;
    this.inputElement.setAttribute('aria-label', 'Commit message');

    Event.fromDOMEvent(this.inputElement, 'input')(() => {
      if (!this.input) {
        return;
      }

      this.input.setValue(this.inputElement.value);

      const { height } = this.inputElement.getBoundingClientRect();
      const scrollHeight = this.inputElement.scrollHeight;

      if (scrollHeight !== height) {
        this._onDidChangeContentHeight.fire();
      }
    }, null, this.disposables);
  }

  getContentHeight(): number {
    const lineHeight = 24;
    const height = this.inputElement.scrollHeight;

    const scmConfig = config.get('scm');

    const inputMinLinesConfig = scmConfig?.inputMinLineCount
    const inputMinLines = typeof inputMinLinesConfig === 'number' ? Math.min(Math.max(inputMinLinesConfig, 1), 20) : 1;
    const editorMinHeight = inputMinLines * lineHeight

    const inputMaxLinesConfig = scmConfig?.inputMaxLineCount
    const inputMaxLines = typeof inputMaxLinesConfig === 'number' ? Math.min(Math.max(inputMaxLinesConfig, 1), 20) : 10;
    const editorMaxHeight = inputMaxLines * lineHeight

    const result = Math.min(Math.max(height, editorMinHeight), editorMaxHeight);
    return result;
  }

  dispose(): void {
    this.input = undefined;
    this.repositoryDisposables.dispose();
    this.disposables.dispose();
  }
}

interface RepositoryTreeState {
  repository: ISCMRepository;
  elements: TreeElement[];
}

export class SCMView extends Disposable.Disposable implements IView {

  readonly id: string = 'SCM View';

  private listScrollTop: number | undefined;
  private list!: CollapsableList<TreeElement>;
  private timelineList!: CollapsableList<TreeElement>;
  private timelineCount!: HTMLElement;

  private inputRenderer!: InputRenderer;
  private actionButtonRenderer!: ActionButtonRenderer;
  private collapsedResourceGroups = new Set<ISCMResourceGroup>();
  private expandedNodes = new Set<IResourceNode<ISCMResource, ISCMResourceGroup>>();
  private selectedResources = new Set<ISCMResource>();

  private repositoryStates = new Map<ISCMRepository, RepositoryTreeState>();
  private readonly items = new DisposableMap<ISCMRepository, IDisposable>();
  private visibilityDisposables = new DisposableStore();
  private disposables = new DisposableStore();

  private _viewMode: ViewMode = ViewMode.List;
  get viewMode(): ViewMode { return this._viewMode; }
  set viewMode(mode: ViewMode) {
    if (this._viewMode === mode) {
      return;
    }

    this._viewMode = mode;
    this.updateAllRepositories();
  }

  constructor(
    private container: HTMLElement,
    private readonly scmService: ISCMService,
    private readonly scmViewService: ISCMViewService,
    private readonly scmCommandService: ISCMCommandService,
    private readonly scmMenuService: ISCMMenuService
  ) {
    super();

    const updateViewMode = () => {
      const scmConfig = config.get('scm')!;
      this._viewMode = scmConfig.defaultViewMode === 'list' ? ViewMode.List : ViewMode.Tree;
    }
    Event.filter(config.onDidChangeConfiguration, e => e.affectsConfiguration('scm.defaultViewMode'))(updateViewMode, null, this.disposables);
    updateViewMode();
  }

  get title(): HTMLElement {
    return this.list.title;
  }

  render(): void {
    this.createList(this.container);
    this.createTimelineList(this.container);

    this.list.onDidChangeExpansionState(this.onDidChangeExpansionState, this, this.disposables);
    this.onDidChangeExpansionState(true);
    this.disposables.add(Event.fromDOMEvent(this.container.querySelectorAll('.list.collapsible')[0] as HTMLElement, 'click')(() => this.updateHeight()));
    this.updateHeight();

    const layoutFrame = requestAnimationFrame(() => this.updateHeight());
    this.disposables.add(Disposable.toDisposable(() => cancelAnimationFrame(layoutFrame)));
  }

  private onDidChangeExpansionState(visible: boolean): void {
    if (visible) {
      Event.filter(config.onDidChangeConfiguration,
        e =>
          e.affectsConfiguration('scm.alwaysShowRepositories') ||
          e.affectsConfiguration('scm.inputMinLineCount') ||
          e.affectsConfiguration('scm.inputMaxLineCount') ||
          e.affectsConfiguration('scm.showActionButton'))
        (() => this.updateAllRepositories(), this, this.visibilityDisposables);

      this.scmViewService.onDidChangeVisibleRepositories(this.onDidChangeVisibleRepositories, this, this.visibilityDisposables);
      this.onDidChangeVisibleRepositories({ added: this.scmViewService.visibleRepositories, removed: [] });

      // Restore scroll position
      if (typeof this.listScrollTop === "number") {
        this.list.scrollTop = this.listScrollTop;
        this.listScrollTop = undefined;
      }
    } else {
      this.selectedResources.clear();
      this.visibilityDisposables.clear();
      this.list.splice(0, this.list.length, []);
      this.onDidChangeVisibleRepositories({ added: [], removed: [...this.items.keys()] });
      this.listScrollTop = this.list.scrollTop;
    }
  }

  private createList(container: HTMLElement): void {
    this.inputRenderer = new InputRenderer((input, height) => {
      this.list.updateElementHeight(input, height);
    });
    this.actionButtonRenderer = new ActionButtonRenderer(this.scmMenuService);

    const resourceGroupRenderer = new ResourceGroupRenderer(
      (group) => this.collapsedResourceGroups.has(group)
    );

    const resourceRenderer = new ResourceRenderer(() => this.viewMode);

    this.list = new CollapsableList(
      'Changes',
      container,
      new ListDelegate(this.inputRenderer),
      [
        this.inputRenderer,
        this.actionButtonRenderer,
        new RepositoryRenderer(true, this.scmViewService, this.scmCommandService, this.scmMenuService),
        new SCMSeparatorRenderer(),
        resourceGroupRenderer,
        resourceRenderer
      ],
      {
        allCaps: false,
        icon: 'indicator',
        expanded: true
      }
    );
    this.list.title.dataset.type = 'root';
    this.list.style(unthemedListStyles);
    this._register(this.list);
    this._register(this.list.onMouseClick(this.onListClick, this));
    this._register(this.list.onContextMenu(this.onListContextMenu, this));
    this._register(this.list.onDidSwipeRightSelect(this.onListSwipeRightSelect, this));
    this._register(this.list.onDidChangeContentHeight(this.updateHeight, this));

    const onResize = () => {
      this.updateHeight();
    }

    window.addEventListener('resize', onResize);
    this.disposables.add(Disposable.toDisposable(() => {
      window.removeEventListener('resize', onResize);
    }));
  }

  private createTimelineList(container: HTMLElement): void {
    const resourceRenderer = new ResourceRenderer(() => ViewMode.List);
    this.timelineList = new CollapsableList(
      'Timeline',
      container,
      new ListDelegate(this.inputRenderer),
      [
        new SCMSeparatorRenderer(),
        new TimelineEmptyRenderer(),
        resourceRenderer
      ],
      {
        allCaps: false,
        icon: 'indicator',
        expanded: false
      }
    );
    this.timelineList.domNode.classList.add('timeline-view');
    this.timelineList.title.dataset.type = 'timeline-root';
    this.timelineCount = this.timelineList.title.appendChild(tag('span', { className: 'timeline-count', textContent: '0' }));
    this.timelineList.style(unthemedListStyles);
    this._register(this.timelineList);
    this._register(this.timelineList.onMouseClick(e => {
      if (e.element && isSCMResource(e.element)) {
        e.element.open();
      }
    }));
    this._register(this.timelineList.onDidChangeContentHeight(() => this.updateHeight()));
    this._register(this.timelineList.onDidChangeExpansionState(() => this.updateHeight()));
  }

  private toggleResourceGroup(group: ISCMResourceGroup): void {
    if (this.collapsedResourceGroups.has(group)) {
      this.collapsedResourceGroups.delete(group);
    } else {
      this.collapsedResourceGroups.add(group);
    }

    const provider = group.provider;
    const repository = this.scmService.repositories.find(r => r.provider === provider);
    if (repository) {
      this.updateRepositoryElements(repository);
    }
  }

  private getTreeElements(group: ISCMResourceGroup): TreeElement[] {
    const elements: TreeElement[] = [];
    const root = group.resourceTree.root;

    const traverse = (node: IResourceNode<ISCMResource, ISCMResourceGroup>) => {
      const children = [...node.children]
        .sort((a, b) => {
          const aIsFolder = a.childrenCount > 0;
          const bIsFolder = b.childrenCount > 0;

          if (aIsFolder && !bIsFolder) return -1;
          if (!aIsFolder && bIsFolder) return 1;
          return a.name.localeCompare(b.name);
        });

      for (const child of children) {
        if (child.element && child.childrenCount === 0) {
          elements.push(child.element);
        } else {
          elements.push(child);

          if (this.expandedNodes.has(child)) {
            traverse(child);
          }
        }
      }
    };

    traverse(root);
    return elements;
  }

  private buildRepositoryElements(repository: ISCMRepository): TreeElement[] {
    const scmConfig = config.get('scm');
    const showActionButton = scmConfig?.showActionButton === true;
    const alwaysShowRepositories = scmConfig?.alwaysShowRepositories === true;
    const repositoriesCount = this.scmViewService.visibleRepositories.length;

    const elements: TreeElement[] = [];
    const actionButton = repository.provider.actionButton;
    const resourceGroups = repository.provider.groups;

    if (repositoriesCount > 1 || alwaysShowRepositories) {
      elements.push(repository);
    }

    if (repository.input.visible) {
      elements.push(repository.input);
    }

    if (showActionButton && actionButton) {
      elements.push({
        type: 'actionButton',
        repository,
        buton: actionButton
      });
    }

    for (const group of resourceGroups) {
      if (group.id === 'commits') {
        continue;
      }

      if (group.resources.length === 0 && group.hideWhenEmpty) {
        continue;
      }

      elements.push(group);

      const isCollapsed = this.collapsedResourceGroups.has(group);
      if (!isCollapsed) {

        if (this.viewMode === ViewMode.List) {
          elements.push(...group.resources);
        } else {
          elements.push(...this.getTreeElements(group));
        }
      }
    }

    if (repositoriesCount > 1) {
      elements.push({ type: 'separator' } as ISCMSeparator);
    }

    return elements;
  }

  private updateRepositoryElements(repository: ISCMRepository): void {
    this.updateTimelineElements();
    const newElements = this.buildRepositoryElements(repository);
    const previousState = this.repositoryStates.get(repository);

    this.repositoryStates.set(repository, { repository, elements: newElements });

    if (!this.scmViewService.isVisible(repository)) {
      return;
    }

    if (!previousState) {
      const insertionIndex = this.findRepositoryInsertionIndex(repository);
      this.list.splice(insertionIndex, 0, newElements);
      this.updateListSelection();
      return;
    }

    const oldElements = previousState.elements;
    const startIndex = this.findRepositoryStartIndex(repository);

    if (startIndex === -1) {
      const insertionIndex = this.findRepositoryInsertionIndex(repository);
      this.list.splice(insertionIndex, 0, newElements);
      this.updateListSelection();
      return;
    }

    this.list.splice(startIndex, oldElements.length, newElements);
    this.updateListSelection();
  }

  private findRepositoryStartIndex(repository: ISCMRepository): number {
    const providerId = repository.provider.id;

    for (let i = 0; i < this.list.length; i++) {
      const element = this.list.element(i);
      const elementProviderId = this.getElementProviderId(element);

      if (elementProviderId === providerId) {
        return i;
      }
    }

    return -1;
  }

  private findRepositoryInsertionIndex(repository: ISCMRepository): number {
    const visibleRepos = this.scmViewService.visibleRepositories;
    const targetIndex = visibleRepos.indexOf(repository);

    if (targetIndex === 0) {
      return 0;
    }

    const previousRepo = visibleRepos[targetIndex - 1];
    const previousState = this.repositoryStates.get(previousRepo);

    if (!previousState) {
      return 0;
    }

    const previousStartIndex = this.findRepositoryStartIndex(previousRepo);
    if (previousStartIndex === -1) {
      return 0;
    }

    return previousStartIndex + previousState.elements.length;
  }

  private getElementProviderId(element: TreeElement): string | undefined {
    if (isTimelineEmpty(element)) {
      return element.provider.id;
    } else if (isSCMRepository(element)) {
      return element.provider.id;
    } else if (isSCMInput(element)) {
      return element.repository.provider.id;
    } else if (isSCMActionButton(element)) {
      return element.repository.provider.id;
    } else if (isSCMResourceGroup(element)) {
      return element.provider.id;
    } else if (isSCMResource(element)) {
      return element.resourceGroup.provider.id;
    } else if (isSCMResourceNode(element)) {
      return element.context.provider.id;
    }
    return undefined;
  }

  private removeRepositoryElements(repository: ISCMRepository): void {
    const state = this.repositoryStates.get(repository);

    if (!state) {
      return;
    }

    const startIndex = this.findRepositoryStartIndex(repository);

    if (startIndex !== -1) {
      this.list.splice(startIndex, state.elements.length, []);
    }

    this.repositoryStates.delete(repository);
    this.updateListSelection();
  }

  private updateAllRepositories(): void {
    const allElements: TreeElement[] = [];

    for (const repository of this.scmViewService.visibleRepositories) {
      const elements = this.buildRepositoryElements(repository);
      this.repositoryStates.set(repository, { repository, elements });
      allElements.push(...elements);
    }

    this.list.splice(0, this.list.length, allElements);
    this.updateListSelection();
    this.updateTimelineElements();
  }

  private onDidChangeVisibleRepositories({ added, removed }: ISCMViewVisibleRepositoryChangeEvent): void {
    for (const repository of removed) {
      this.removeRepositoryElements(repository);
      this.items.deleteAndDispose(repository);
    }

    for (const repository of added) {
      const repositoryDisposables = new DisposableStore();

      this.updateRepositoryElements(repository);

      repositoryDisposables.add(repository.input.onDidChangeVisibility(() => this.updateRepositoryElements(repository)));
      repositoryDisposables.add(repository.provider.onDidChangeResourceGroups(() => this.updateRepositoryElements(repository)));
      repositoryDisposables.add(repository.provider.onDidChange(() => this.updateRepositoryElements(repository)));

      const resourceGroupDisposables = repositoryDisposables.add(new DisposableMap<ISCMResourceGroup, IDisposable>());

      const onDidChangeResourceGroups = () => {
        for (const [resourceGroup] of resourceGroupDisposables) {
          if (!repository.provider.groups.includes(resourceGroup)) {
            resourceGroupDisposables.deleteAndDispose(resourceGroup);
          }
        }

        for (const resourceGroup of repository.provider.groups) {
          if (!resourceGroupDisposables.has(resourceGroup)) {
            const disposableStore = new DisposableStore();

            disposableStore.add(resourceGroup.onDidChange(() => this.updateRepositoryElements(repository)));
            disposableStore.add(resourceGroup.onDidChangeResources(() => this.updateRepositoryElements(repository)));
            resourceGroupDisposables.set(resourceGroup, disposableStore);
          }
        }
      };

      repositoryDisposables.add(repository.provider.onDidChangeResourceGroups(onDidChangeResourceGroups));
      onDidChangeResourceGroups();

      this.items.set(repository, repositoryDisposables);
    }

    this.updateTimelineElements();
  }

  private updateTimelineElements(): void {
    if (!this.timelineList) {
      return;
    }

    const elements: TreeElement[] = [];
    let commitCount = 0;
    const repositories = this.scmViewService.visibleRepositories;

    for (const repository of repositories) {
      const group = repository.provider.groups.find(group => group.id === 'commits');
      if (!group) {
        continue;
      }

      if (elements.length > 0) {
        elements.push({ type: 'separator' });
      }

      if (group.resources.length === 0) {
        elements.push({
          type: 'timeline-empty',
          provider: repository.provider,
          message: group.contextValue === 'timeline-error'
            ? 'Could not load commit history. Check Git Output.'
            : 'No commits yet.'
        });
      } else {
        elements.push(...group.resources);
        commitCount += group.resources.length;
      }
    }

    this.timelineCount.textContent = `${commitCount}`;
    this.timelineList.splice(0, this.timelineList.length, elements);
  }

  private onListSwipeRightSelect(e: IListEvent<TreeElement>): void {
    const element = e.elements[0];
    if (!isSelectableResource(element)) {
      return;
    }

    this.toggleResourceSelection(element, e.browserEvent);
  }

  private toggleResourceSelection(resource: ISCMResource, browserEvent?: UIEvent): void {
    const targetKey = getResourceSelectionKey(resource);
    let removed = false;

    for (const item of this.selectedResources) {
      if (getResourceSelectionKey(item) === targetKey) {
        this.selectedResources.delete(item);
        removed = true;
      }
    }

    if (!removed) {
      this.selectedResources.add(resource);
    }

    this.updateListSelection(browserEvent);
  }

  private isResourceSelected(resource: ISCMResource): boolean {
    const targetKey = getResourceSelectionKey(resource);
    for (const item of this.selectedResources) {
      if (getResourceSelectionKey(item) === targetKey) {
        return true;
      }
    }
    return false;
  }

  private clearSelection(browserEvent?: UIEvent): void {
    if (this.selectedResources.size === 0 && this.list.getSelection().length === 0) {
      return;
    }

    this.selectedResources.clear();
    this.list.setSelection([], browserEvent);
  }

  private updateListSelection(browserEvent?: UIEvent): void {
    if (this.selectedResources.size === 0) {
      if (this.list.getSelection().length > 0) {
        this.list.setSelection([], browserEvent);
      }
      return;
    }

    const selectedKeys = new Set<string>();
    for (const resource of this.selectedResources) {
      selectedKeys.add(getResourceSelectionKey(resource));
    }

    const nextSelectedResources = new Set<ISCMResource>();
    const selectedIndexes: number[] = [];

    for (let i = 0; i < this.list.length; i++) {
      const element = this.list.element(i);
      if (isSelectableResource(element) && selectedKeys.has(getResourceSelectionKey(element))) {
        nextSelectedResources.add(element);
        selectedIndexes.push(i);
      }
    }

    this.selectedResources = nextSelectedResources;
    this.list.setSelection(selectedIndexes, browserEvent);
  }

  private getMultiResourceActions(resources: ISCMResource[]): ISCMMenuItemAction[] {
    const actionMap = new Map<string, ISCMMenuItemAction>();

    for (const resource of resources) {
      const menus = this.scmViewService.menus.getRepositoryMenus(resource.resourceGroup.provider);
      const menu = menus.getResourceMenu(resource);
      for (const action of menu.getSecondaryActions()) {
        if (!actionMap.has(action.id)) {
          actionMap.set(action.id, action);
        }
      }
    }

    return [...actionMap.values()];
  }

  private onListClick(e: IListMouseEvent<TreeElement>): void {
    e.browserEvent.isHandledByList = true;

    if (!e.element) {
      return;
    } else if (isSCMRepository(e.element)) {
      return;
    } else if (isSCMInput(e.element)) {
      e.browserEvent.stopPropagation();
    } else if (isSCMActionButton(e.element)) {
      return;
    } else if (isSCMResourceGroup(e.element)) {
      this.toggleResourceGroup(e.element);
      return;
    } else if (isSCMResource(e.element)) {
      if (this.selectedResources.size > 0 && isSelectableResource(e.element)) {
        this.toggleResourceSelection(e.element, e.browserEvent);
        return;
      }

      e.element.open();
    } else if (isSCMResourceNode(e.element)) {
      const node = e.element;
      if (this.expandedNodes.has(node)) {
        this.expandedNodes.delete(node);
      } else {
        this.expandedNodes.add(node);
      }

      const provider = node.context.provider;
      const repository = this.scmService.repositories.find(r => r.provider === provider);
      if (repository) {
        this.updateRepositoryElements(repository);
      }
      return;
    }
  }

  private async onListContextMenu(e: IListContextMenuEvent<TreeElement>): Promise<void> {
    if (!e.element) {
      return;
    }

    const element = e.element;
    let menus: ISCMRepositoryMenus | undefined;
    let menu: ISCMMenu | undefined;
    let actions: ISCMMenuItemAction[] = [];
    let context: unknown = element;
    let showSelectMenu: boolean = false;
    let selectMenuTitle: string = '';
    let clearResourceSelectionOnExecute = false;

    if (isSCMRepository(element)) {
      menus = this.scmViewService.menus.getRepositoryMenus(element.provider);
      menu = menus.getRepositoryContextMenu(element);
      actions = menu.getSecondaryActions();
      context = element.provider;
    } else if (isSCMInput(element) || isSCMActionButton(element)) {
      // noop
    } else if (isSCMResourceGroup(element)) {
      menus = this.scmViewService.menus.getRepositoryMenus(element.provider);
      menu = menus.getResourceGroupMenu(element);
      actions = menu.getSecondaryActions();
      showSelectMenu = true;
      selectMenuTitle = `Group (${element.label})`;
    } else if (isSCMResource(element)) {
      if (isSelectableResource(element) && this.isResourceSelected(element)) {
        const selected = [
          element,
          ...[...this.selectedResources].filter(r => getResourceSelectionKey(r) !== getResourceSelectionKey(element))
        ];
        actions = this.getMultiResourceActions(selected);
        showSelectMenu = true;
        selectMenuTitle = selected.length > 1
          ? `${Url.basename(element.sourceUri)} (${selected.length} selected)`
          : Url.basename(element.sourceUri)!;
        context = selected;
        clearResourceSelectionOnExecute = true;
      } else {
        menus = this.scmViewService.menus.getRepositoryMenus(element.resourceGroup.provider);
        menu = menus.getResourceMenu(element);
        actions = menu.getSecondaryActions();
        showSelectMenu = true;
        selectMenuTitle = Url.basename(element.sourceUri)!;
      }
    } else if (isSCMResourceNode(element)) {
      if (element.element) {
        const resource = element.element;
        if (isSelectableResource(resource) && this.isResourceSelected(resource)) {
          const selected = [
            resource,
            ...[...this.selectedResources].filter(r => getResourceSelectionKey(r) !== getResourceSelectionKey(resource))
          ];
          actions = this.getMultiResourceActions(selected);
          showSelectMenu = true;
          selectMenuTitle = selected.length > 1
            ? `${Url.basename(resource.sourceUri)} (${selected.length} selected)`
            : Url.basename(resource.sourceUri)!;
          context = selected;
          clearResourceSelectionOnExecute = true;
        } else {
          const menus = this.scmViewService.menus.getRepositoryMenus(resource.resourceGroup.provider);
          menu = menus.getResourceMenu(resource);
          actions = menu.getSecondaryActions();
          showSelectMenu = true;
          selectMenuTitle = Url.basename(resource.sourceUri)!;
          context = resource;
        }
      } else {
        const menus = this.scmViewService.menus.getRepositoryMenus(element.context.provider);
        menu = menus.getResourceFolderMenu(element.context);
        actions = menu.getSecondaryActions();
        showSelectMenu = true;
        selectMenuTitle = element.name;
        context = collectAllResources(element);
      }
    }

    if (!actions.length) {
      return;
    }

    if (showSelectMenu) {
      const items: Acode.SelectItem[] = [];
      for (const action of actions) {
        items.push({ text: action.title, value: action.id, disabled: !action.enabled });
      }
      const command = await selectmenu(selectMenuTitle, items);

      if (!command) {
        return;
      }

      if (clearResourceSelectionOnExecute) {
        this.clearSelection();
      }

      if (Array.isArray(context)) {
        this.scmCommandService.executeCommand(command, ...context);
      } else {
        this.scmCommandService.executeCommand(command, context);
      }
      return;
    }

    const toggler = e.anchor instanceof MouseEvent
      ? (e.anchor.target as HTMLElement)
      : e.anchor;

    this.scmMenuService.showContextMenu({
      toggler,
      getActions: (submenu: string) => {
        if (menu && submenu) {
          const menu2 = menus?.getSubmenu(menu, submenu);
          return menu2?.getSecondaryActions() ?? [];
        } else {
          return actions;
        }
      },
      onSelect: (id: string) => {
        this.scmCommandService.executeCommand(id, context);
      }
    });
  }

  private updateHeight(): void {
    const rootHeight = this.container.getBoundingClientRect().height;
    const headerHeight = this.container.querySelector('.header')!.getBoundingClientRect().height;
    const repositoriesViewPaneElement = this.container.querySelectorAll('.list.collapsible')[0] as HTMLElement;
    const repositoriesViewHeight = repositoriesViewPaneElement?.getBoundingClientRect().height || 36;

    const availableHeight = Math.max(80, rootHeight - headerHeight - repositoriesViewHeight);
    const timelineHeaderHeight = 40;
    const changesHeaderHeight = 40;
    const timelineMaxHeight = Math.max(timelineHeaderHeight, availableHeight - changesHeaderHeight);
    const timelineHeight = this.timelineList.isExpanded()
      ? Math.min(
        timelineMaxHeight,
        Math.min(this.timelineList.contentHeight + timelineHeaderHeight, Math.max(timelineHeaderHeight, availableHeight * 0.45))
      )
      : Math.min(availableHeight, timelineHeaderHeight);

    this.list.layout(Math.max(changesHeaderHeight, availableHeight - timelineHeight));
    this.timelineList.layout(timelineHeight);
  }

  override dispose(): void {
    this.visibilityDisposables.dispose();
    this.disposables.dispose();
    this.items.dispose();
    super.dispose();
  }
}

function collectAllResources(node: IResourceNode<ISCMResource, ISCMResourceGroup>): ISCMResource[] {
  const resources: ISCMResource[] = [];
  if (node.element) resources.push(node.element);
  for (const child of node.children) {
    resources.push(...collectAllResources(child));
  }
  return resources;
}

class SCMActionButton implements IDisposable {

  private button: HTMLElement | undefined;
  private disposables = new DisposableStore();

  constructor(
    private readonly container: HTMLElement,
    private readonly scmMenuService: ISCMMenuService
  ) { }

  setButton(button: ISCMActionButtonDescriptor | undefined): void {
    this.clear();
    if (!button) {
      return;
    }

    if (button.secondaryCommands?.length) {
      const actions: ISCMMenuItemAction[] & { arguments?: unknown[] }[] = [];
      for (let index = 0; index < button.secondaryCommands.length; index++) {
        const commands = button.secondaryCommands[index];
        for (const command of commands) {
          const action = new SCMMenuItemAction(command.id, command.title, command.icon, false, true);
          actions.push({
            id: action.id,
            title: action.title,
            submenu: action.submenu,
            content: () => action.content(),
            arguments: command.arguments,
          } as unknown as ISCMMenuItemAction[] & { arguments?: unknown[] });
        }
      }

      const dropdownMenu = tag('span', { className: 'icon indicator', style: { pointerEvents: 'all' } });
      this.button = this.container.appendChild(
        tag('div', {
          className: 'button-dropdown',
          children: [
            tag('div',
              {
                className: 'text',
                children: [...renderLabelWithIcon(button.command.title).map(content => typeof content === 'string' ? tag('span', { innerHTML: content }) : content)]
              }),
            tag('div', {
              className: 'button-separator',
              children: [
                tag('div', { style: { backgroundColor: 'rgba(255, 255, 255, 0.4)' } })
              ]
            }),
            dropdownMenu
          ]
        })
      );

      Event.fromDOMEvent(dropdownMenu, 'click')((e) => {
        e.preventDefault();
        e.stopPropagation();
        this.showMenu(actions, dropdownMenu);
      }, null, this.disposables);
    } else {
      this.button = this.container.appendChild(tag('div', { className: 'button' }));
      this.button.append(...renderLabelWithIcon(button.command.title).map(content => typeof content === 'string' ? tag('span', { className: 'text', innerHTML: content }) : content));
    }

    this.button.classList.toggle('disabled', !button.enabled);
    Event.fromDOMEvent(this.button, 'click')((e) => {
      e.stopPropagation();
      editorManager.editor.execCommand(button.command.id, ...(button.command.arguments || []));
    }, null, this.disposables);
  }

  private showMenu(actions: ISCMMenuItemAction[] & { arguments?: unknown[] }[], toggler: HTMLElement): void {
    this.scmMenuService.showContextMenu({
      toggler,
      getActions: () => actions,
      onSelect: (id: string) => {
        const action = actions.find(a => a.id === id) as unknown as ISCMMenuItemAction & { arguments?: unknown[] };
        if (!action) {
          return;
        }
        editorManager.editor.execCommand(action.id, ...(action.arguments || []));
      }
    });
  }

  private clear(): void {
    this.disposables.clear();
    this.button = undefined;
    while (this.container.firstChild) {
      this.container.firstChild.remove();
    }
  }

  dispose(): void {
    this.disposables.dispose();
  }
}