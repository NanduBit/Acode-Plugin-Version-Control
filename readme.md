<div align="center">
<img src="https://i.postimg.cc/CLhYwcyc/file-00000000ad2c8211bc98ac881bb5c12d.png" width="150">

# GIT SCM with Termux

![Version](https://img.shields.io/badge/version-3.9.52-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Acode](https://img.shields.io/badge/Acode-Compatible-orange.svg)

</div>

> [!TIP]
> Works on both Acode terminal and Termux terminal seamlessly

> [!IMPORTANT]
> Delete [Git SCM](https://acode.app/plugin/acode.plugin.version.control.gitpro) if you have it installed. This plugin can substitute Git SCM as it can work both on Acode Inbuilt Alphine Terminal and [AcodeX Termux Terminal](https://github.com/bajrangCoder/acode-plugin-acodex/tree/main) too

> [!Warning]
> This plugin requires [AcodeX - Terminal Emulator](https://github.com/bajrangCoder/acode-plugin-acodex/tree/main) and AcodeX plugin requires the [axs](https://github.com/bajrangCoder/acodex_server) to be installed and running on [Termux](https://termux.dev) or Directly use it with Acode's builtin terminal backend. (Go to their repo for more information on AcodeX and Termux setup)


<div align="center">

**Professional Git integration for Acode Editor**

[Features](#features) • [Installation](#installation) • [Requirements](#requirements) • [API](#api) • [Contributing](#contributing)

</div>

**GIT SCM with Termux** lets you choose whether Git commands run in Termux or Acode Alpine. Termux is the default.

## Screenshoots

<p align="center">
  <img src="https://i.postimg.cc/nXtRRdb2/Screenshot-20261219-003350-Acode.jpg" width="18%" />
  <img src="https://i.postimg.cc/nXYd6vp2/Screenshot-20261219-003158-Acode.jpg" width="18%" />
  <img src="https://i.postimg.cc/Bjchdx4w/Screenshot-20261219-003129-Acode.jpg" width="18%" />
  <img src="https://i.postimg.cc/qNXm984F/Screenshot-20261219-003118-Acode.jpg" width="18%" />
  <img src="https://i.postimg.cc/5XqPZwbP/Screenshot-20261219-000249-Acode.jpg" width="18%" />
</p>


## Requirements

### Choosing Git's environment

Choose **Git: Execution Backend** in plugin settings. It defaults to **termux** and uses AcodeX's Terminal Backend set to either `axs` (external Termux) or `builtin` (Acode-managed AXS). Git SCM verifies the AXS server and checks the shell's `PREFIX` before using it. If Termux is selected but AcodeX's AXS server is unavailable or points to a non-Termux shell, Git SCM checks every five seconds, pauses the Source Control view, and tells you how to reconnect or select **alpine**. Git SCM also checks the opened folder's location and pauses Source Control with backend-specific guidance when the folder is in the other environment. Shared storage is accepted for either backend. The selected setting explicitly chooses both Git's process executor and path handling: **termux** uses AXS and Termux path conversion; **alpine** uses Acode's native executor and paths. Commands never fall back or switch environments.

For Termux, install AcodeX and choose either the external `axs` backend (then run `axs` in Termux) or AcodeX's `builtin` backend. Install Git and OpenSSH in the Termux environment. For projects in shared storage, grant Termux storage access. Start the external AcodeX server with:

```bash
pkg install git openssh
termux-setup-storage
axs
```

Install Git in the selected environment. Termux projects must be stored in Termux or shared storage accessible to Termux; Acode Alpine projects must be in Acode Alpine or shared storage accessible to Acode. Reload GIT SCM after changing the Git execution backend.

The Termux command API is non-interactive, buffers output, and terminates commands after 30 seconds. Git progress is therefore not streamed, and integrated username/password and editor prompts are unavailable in Termux mode. Configure credentials and SSH keys in Termux before using authenticated remotes.

Acode Alpine mode uses Acode's original Git execution flow, including shell discovery, integrated authentication prompts, and the commit-message editor. The Source Control badge reports the selected Git command backend, not whichever terminal panel is currently open. Restart/reload GIT SCM after changing the backend setting.

## Features

See [Git support in Acode](https://github.com/NanduBit/acode-plugin-version-control-gitpro/blob/main/docs/overview.md) to learn about the features of this plugin.

## Installation

1. Open **Settings**
2. Select **Plugins**
3. Search for **"GIT SCM with Termux"**
4. Tap **Install**
5. Restart

### How It Works

The plugin follows a **Shell → Parse → Render** workflow. The same architecture as the VS Code Git extension:

| Stage      | Responsibility                                            |
| ---------- | --------------------------------------------------------- |
| **Shell**  | Execute Git commands in the selected environment (Termux or Acode Alpine) |
| **Parse**  | Process stdout/stderr into internal models                |
| **Render** | Display models in UI (resource state, decorations, views) |

---

## API

The Git extension exposes an API, reachable by any other plugin.

#### Git API

Access the Git API in Acode:

1. Copy `src/api/git.d.ts` to your plugin's sources;
2. Include `git.d.ts` in your plugin's compilation.
3. Get a hold of the API with the following snippet:

```javascript
const gitPlugin = acode.require("git");
const gitAPI = gitPlugin.getAPI(1);

// Get repository
const repo = gitAPI.getRepository("/path/to/repositoy");

// repository status
await repo.status();

// Create a branch
await repo.createBranch("feature-branch", true);

// Commit
await repo.commit("Your commit message", { all: true });

// Push to remote
await repo.push("origin", "main");
```

#### SCM API

Access the SCM API:

```javascript
const scm = acode.require("scm");

// Create a source control provider
const sourceControl = scm.createSourceControl("my-scm", "My SCM", "/public");

// Create resource groups
const changes = sourceControl.createResourceGroup("changes", "Changes");

// Add resources
changes.resourceStates = [
  {
    resourceUri: "/path/to/file",
    decorations: {
      strikeThrough: false,
    },
  },
];
```

For a complete API reference see the [API reference documentation](/docs/api-reference.md).

See also type definition files:

- [`git.d.ts`](src/git/api/git.d.ts) - Git API types
- [`sourceControl.d.ts`](src/scm/api/sourceControl.d.ts) - SCM API types

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Credits & Attribution

This project (the Acode Git SCM integration using Executor) is licensed under the MIT License. See the `LICENSE` file.

Parts of this project are derived from or heavily inspired by the Visual Studio Code
project and its Git extension:

- Visual Studio Code — https://github.com/microsoft/vscode  
  Copyright (c) Microsoft Corporation  
  Licensed under the MIT License.

The execution
layer has been reworked to use Acode `Executor` API rather than VS Code's
internal APIs.

Maintained by [@NanduBit](https://github.com/NanduBit) • nandufrlol@gmail.com

## Support & Contact

- **Email**: nandufrlol@gmail.com

---

<div align="center">

_Happy coding ✨_

</div>
