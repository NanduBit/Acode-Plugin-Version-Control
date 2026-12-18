import { uriToPath } from './uri';

export type GitWorkspaceBackend = 'alpine' | 'termux';
export type WorkspaceLocation = GitWorkspaceBackend | 'shared' | 'unknown';

export interface WorkspaceLocationMismatch {
  folder: string;
  location: WorkspaceLocation;
  message: string;
}

export function getWorkspaceLocation(url: string): WorkspaceLocation {
  if (/^content:\/\/com\.termux\.documents\//i.test(url)) {
    return 'termux';
  }

  const packageName = window.BuildInfo.packageName;
  const acodeDocumentsPrefix = `content://${packageName}.documents/`;
  if (
    url.startsWith(acodeDocumentsPrefix) &&
    /\/tree\/(?:home|alpine|root)(?::|%3a|\/|$)/i.test(url)
  ) {
    return 'alpine';
  }

  const path = uriToPath(url).replace(/\/+$/, '');
  if (/^\/data\/(?:data|user\/0)\/com\.termux(?:\/|$)/i.test(path)) {
    return 'termux';
  }

  const alpineRoots = [
    `/data/data/${packageName}/files/alpine`,
    `/data/user/0/${packageName}/files/alpine`
  ];
  if (
    path === '/home' ||
    path.startsWith('/home/') ||
    path === '/root' ||
    path.startsWith('/root/') ||
    path === '/public' ||
    path.startsWith('/public/') ||
    alpineRoots.some(root => path === root || path.startsWith(`${root}/`))
  ) {
    return 'alpine';
  }

  if (
    /^content:\/\/com\.android\.externalstorage\.documents\/tree\/primary(?:%3a|:)/i.test(url) ||
    path === '/sdcard' ||
    path.startsWith('/sdcard/') ||
    path === '/storage' ||
    path.startsWith('/storage/')
  ) {
    return 'shared';
  }

  return 'unknown';
}

export function isWorkspaceLocationSupported(
  location: WorkspaceLocation,
  backend: GitWorkspaceBackend
): boolean {
  return location === backend || location === 'shared' || (backend === 'alpine' && location === 'unknown');
}

export function findWorkspaceLocationMismatch(
  folders: readonly { title?: string; url: string }[],
  backend: GitWorkspaceBackend
): WorkspaceLocationMismatch | undefined {
  for (const folder of folders) {
    const location = getWorkspaceLocation(folder.url);
    if (isWorkspaceLocationSupported(location, backend)) {
      continue;
    }

    const title = folder.title || 'The open folder';
    const message = backend === 'termux'
      ? location === 'alpine'
        ? `${title} is inside Acode Alpine, but Git: Execution Backend is set to Termux. Open a Termux folder or move the project to shared storage that Termux can access, or select alpine and reload GIT SCM.`
        : `${title} is not recognized as a Termux-accessible folder. Open a folder inside Termux or shared storage that Termux can access, or select alpine and reload GIT SCM.`
      : location === 'termux'
        ? `${title} is inside Termux, but Git: Execution Backend is set to Acode Alpine. Select termux in Git: Execution Backend and reload GIT SCM, or open an Acode Alpine or shared-storage folder.`
        : `${title} is not recognized as an Acode Alpine or shared-storage folder. Open it from Acode Alpine, or select termux if it is inside Termux.`;

    return { folder: title, location, message };
  }

  return undefined;
}
