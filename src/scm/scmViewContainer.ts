import { App } from "../base/app";
import { Event } from "../base/event";
import { IViewContent, ViewContainer } from "./views";
import { config } from "../base/config";
import { SCMView } from "./scmView";
import './style.scss';
import { ISCMService } from "./types";

class SCMProgress {

  constructor(private view: SCMView | undefined) { }

  show(): void {
    this.view?.title.classList.add('loading');
  }

  hide(): void {
    this.view?.title.classList.remove('loading');
  }
}

export class SCMViewContainer extends ViewContainer {

  private backendIndicator: HTMLElement | undefined;
  private backendLabel: HTMLElement | undefined;

  constructor(
    private scmService: ISCMService,
  ) {
    super();
    this._register(Event.any(scmService.onDidAddRepository, scmService.onDidRemoveRepository)(() => {
      this.updateViews();
      this._onDidChangeViewWelcomeState.fire();
    }));
    this._register(Event.filter(config.onDidChangeConfiguration, e => e.affectsConfiguration('vcgit') || e.affectsConfiguration('scm'))(() => {
      this.updateViews();
      this._onDidChangeViewWelcomeContent.fire();
    }));
    this._register(App.onDidChangeContext(() => {
      this.updateViews();
      this._onDidChangeViewWelcomeState.fire();
      this._onDidChangeViewWelcomeContent.fire();
      this.updateBackendIndicator();
    }));
  }

  override create(container: HTMLElement): void {
    container.classList.add('scm');
    this.renderHeader(container);
    super.create(container);
  }

  private renderHeader(container: HTMLElement): void {
    const header = container.appendChild(tag('div', { className: 'header' }));
    const title = header.appendChild(tag('div', { className: 'title' }));
    const titleLabel = title.appendChild(tag('span', { className: 'title-label' }));
    titleLabel.appendChild(tag('span', { innerText: 'Source' }));
    titleLabel.appendChild(tag('span', { innerText: 'Control' }));
    const actions = title.appendChild(tag('div', { className: 'actions' }));
    const reloadButton = actions.appendChild(tag('button', {
      className: 'reload-button',
      type: 'button',
      title: 'Reload Acode to restart GIT SCM',
      'aria-label': 'Reload Acode to restart GIT SCM'
    }));
    const reloadIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    reloadIcon.classList.add('reload-icon');
    reloadIcon.setAttribute('viewBox', '0 0 24 24');
    reloadIcon.setAttribute('aria-hidden', 'true');
    const reloadPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    reloadPath.setAttribute('d', 'M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.93 9h-2.02A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z');
    reloadIcon.appendChild(reloadPath);
    reloadButton.appendChild(reloadIcon);
    reloadButton.addEventListener('click', async () => {
      if (reloadButton.disabled) {
        return;
      }

      reloadButton.disabled = true;
      reloadButton.setAttribute('aria-busy', 'true');
      const confirm = acode.require('confirm');

      try {
        if (await confirm('Reload GIT SCM', 'Acode will reload to restart the extension. Save any unsaved work before continuing.')) {
          window.location.reload();
        }
      } finally {
        reloadButton.disabled = false;
        reloadButton.removeAttribute('aria-busy');
      }
    });
    this.backendIndicator = actions.appendChild(tag('span', { className: 'backend-indicator' }));
    this.backendLabel = this.backendIndicator.appendChild(tag('span', { className: 'backend-label' }));
    this.backendIndicator.setAttribute('role', 'status');
    this.updateBackendIndicator();
  }

  private updateBackendIndicator(): void {
    if (!this.backendIndicator) {
      return;
    }

    const backend = App.getContext<'native' | 'termux' | 'unavailable'>('git.executorBackend');
    const termuxConnected = App.getContext<boolean>('git.termuxConnected');
    const reloadRequired = App.getContext<boolean>('git.backendReloadRequired') === true;
    const label = reloadRequired
      ? 'Reload required'
      : backend === 'termux'
      ? termuxConnected === false
        ? 'Termux offline'
        : termuxConnected === undefined
          ? 'Termux checking'
          : 'Termux'
      : backend === 'native'
        ? 'Acode Alpine'
        : backend === 'unavailable'
          ? 'Unavailable'
          : 'Detecting';

    if (this.backendLabel) {
      this.backendLabel.textContent = label;
    }
    this.backendIndicator.dataset.backend = reloadRequired
      ? 'reload-required'
      : backend === 'termux' && termuxConnected === false
        ? 'termux-offline'
        : backend ?? 'detecting';
    this.backendIndicator.title = reloadRequired
      ? 'The Git backend setting changed. Reload GIT SCM before running Git commands.'
      : backend === 'termux'
      ? termuxConnected === false
        ? 'Termux is offline. Open Termux and run axs to reconnect.'
        : 'Git commands run in Termux through AcodeX.'
      : backend === 'native'
        ? 'Git commands run in Acode Alpine.'
        : backend === 'unavailable'
          ? 'Git backend could not be initialized.'
          : 'Checking the Git command backend.';
  }

  getProgress() {
    const progress = new SCMProgress(this.getView('scm.view') as SCMView);
    return {
      show: () => {
        progress.show();
      },
      hide: () => {
        progress.hide();
      }
    }
  }

  override shouldShowWelcome(): boolean {
    return App.getContext<boolean>('git.backendReloadRequired') === true ||
      App.getContext<boolean>('git.termuxMissing') === true ||
      App.getContext<boolean>('git.workspaceBackendMismatch') === true ||
      this.scmService.repositories.length === 0;
  }

  override getViewWelcomeContent(): IViewContent[] {
    if (App.getContext<boolean>('git.backendReloadRequired') === true) {
      return [{
        content: 'The Git execution backend setting changed. Reload GIT SCM before using Git so commands run in the selected environment.',
        when: () => true
      }];
    }

    if (App.getContext<boolean>('git.termuxMissing') === true) {
      return super.getViewWelcomeContent();
    }

    if (App.getContext<boolean>('git.workspaceBackendMismatch') === true) {
      return [{
        content: App.getContext<string>('git.workspaceBackendMessage')
          ?? 'The open folder is not accessible to the selected Git backend.',
        when: () => true
      }];
    }

    return super.getViewWelcomeContent();
  }
}