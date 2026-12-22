<div align="center">
<img src="https://i.postimg.cc/CLhYwcyc/file-00000000ad2c8211bc98ac881bb5c12d.png" width="150"> <br>
  
  
# GIT SCM with Termux
![Version](https://img.shields.io/github/v/release/NanduBit/Acode-Plugin-Version-Control?style=flat)
![License](https://img.shields.io/github/license/NanduBit/Acode-Plugin-Version-Control?style=flat)
![Last Commit](https://img.shields.io/github/last-commit/NanduBit/Acode-Plugin-Version-Control?style=flat)
![Repo Size](https://img.shields.io/github/repo-size/NanduBit/Acode-Plugin-Version-Control?style=flat)

**Professional Git integration for the Acode editor, running in Termux or Acode's Alpine environment.**

[Features](#features) • [Screenshots](#screenshots) • [Requirements](#requirements) • [Installation](#installation) • [API](#api) • [Contributing](#contributing)

<img alt="View Count" src="https://count.getloli.com/@git-src-count?theme=booru-lewd&padding=5&offset=0&align=top&scale=1&pixelated=1&darkmode=auto" width="40%">


</div>

> [!TIP]
> Works in both the Acode terminal and the Termux terminal.

> [!IMPORTANT]
> If you have the [Git SCM](https://acode.app/plugin/acode.plugin.version.control.gitpro) plugin installed, uninstall it first. This plugin replaces it.

> [!CAUTION]
> Termux mode requires [AcodeX - Terminal Emulator](https://github.com/bajrangCoder/acode-plugin-acodex/tree/main). Follow the AcodeX plugin documentation to set it up.

**GIT SCM with Termux** lets you choose whether Git commands run in Termux or in Acode's Alpine environment. Termux is the default.

## Screenshots

<details>
<summary>📸 View Screenshots</summary>

<br>

<div align="center">

<img src="https://i.ibb.co/xtY5jY9r/Screenshot-20261219-191851-Acode.jpg" width="85%" alt="Git SCM Screenshot 1">

<br><br>

<img src="https://i.ibb.co/kVBGSnZk/Screenshot-20261219-191713-Acode.jpg" width="85%" alt="Git SCM Screenshot 2">

<br><br>

<img src="https://i.ibb.co/DX62fjT/Screenshot-20261219-191640-Acode.jpg" width="85%" alt="Git SCM Screenshot 3">

<br><br>

<img src="https://i.ibb.co/8LN4y3Yb/Screenshot-20261219-191620-Acode.jpg" width="85%" alt="Git SCM Screenshot 4">

<br><br>

<img src="https://i.ibb.co/V0Hdsp2d/Screenshot-20261219-191335-Acode.jpg" width="85%" alt="Git SCM Screenshot 5">

</div>

</details>

## Requirements

### Step 1: Choose a Git backend

Set **Git: Execution Backend** in the plugin settings. The default is `termux`. Reload GIT SCM after changing it.

| Backend            | Git runs in                                                 | Choose it if                                             |
| ------------------ | ----------------------------------------------------------- | -------------------------------------------------------- |
| `termux` (default) | Termux, through AcodeX                                      | You already use Git and SSH keys in Termux               |
| `alpine`           | Acode's Alpine environment, through Acode's native executor | You want Acode's login prompts and commit-message editor |

A few rules apply to both backends:

- The selected backend handles every command. Commands never fall back to the other environment.
- Your project must be somewhere its backend can reach. Termux projects belong in Termux or shared storage that Termux can access. Alpine projects belong in Alpine or shared storage that Acode can access.

### Step 2: Set up your environment

**Termux (`termux` backend):** Follow the [AcodeX plugin documentation](https://github.com/bajrangCoder/acode-plugin-acodex/tree/main) to install AcodeX, set up Termux, and start its server. Then install Git in Termux.

**Alpine (`alpine` backend):** Install Git in Acode's Alpine environment.

### Limitations

- **Termux mode is non-interactive.** Output is buffered, and each command stops after 30 seconds. Git progress isn't streamed, so long clones or pushes can time out.
- **No prompts in Termux mode.** Username/password prompts and the commit-message editor aren't available. Set up credentials and SSH keys in Termux before using authenticated remotes.
- **Alpine mode keeps Acode's original flow.** This includes shell discovery, integrated authentication prompts, and the commit-message editor.

### Troubleshooting

| Symptom                                              | Cause                                                            | Fix                                                                                                                                    |
| ---------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Source Control is paused and says AXS is unavailable | The AXS server isn't running, or it points to a non-Termux shell | Start the AcodeX server in Termux (see the AcodeX docs), or switch the backend to `alpine`. The plugin keeps checking every 5 seconds. |
| Source Control is paused for the folder's location   | The opened folder is in the other environment                    | Open a folder that lives in the environment matching your backend, or change the backend.                                              |
| Authenticated pull or push fails in Termux mode      | Termux mode can't show login prompts                             | Set up credentials or SSH keys in Termux.                                                                                              |
| A clone or push times out in Termux mode             | Termux commands stop after 30 seconds                            | Run the operation directly in Termux.                                                                                                  |
| Backend change has no effect                         | Settings haven't been reloaded                                   | Reload GIT SCM.                                                                                                                        |

## Features

See [Git support in Acode](https://github.com/NanduBit/Acode-Plugin-Version-Control/blob/main/docs/overview.md) for the full feature list.

## Installation

1. Open **Settings**
2. Select **Plugins**
3. Search for **"GIT SCM with Termux"**
4. Tap **Install**
5. Restart Acode
6. Set **Git: Execution Backend** (default `termux`), then reload GIT SCM

### How It Works

The plugin follows a **Shell → Parse → Render** workflow, the same architecture as the VS Code Git extension.

| Stage      | Responsibility                                                         |
| ---------- | ---------------------------------------------------------------------- |
| **Shell**  | Runs Git commands in the selected environment (Termux or Acode Alpine) |
| **Parse**  | Turns stdout and stderr into internal models                           |
| **Render** | Displays those models in the UI (resource state, decorations, views)   |

## API

Other plugins can access the Git extension through its API.

### Git API

1. Copy `git.d.ts` into your plugin's sources and include it in your compilation.
2. Get the API:

```javascript
const gitPlugin = acode.require("git");
const gitAPI = gitPlugin.getAPI(1);

// Get a repository
const repo = gitAPI.getRepository("/path/to/repository");

// Check status
await repo.status();

// Create a branch
await repo.createBranch("feature-branch", true);

// Commit
await repo.commit("Your commit message", { all: true });

// Push to a remote
await repo.push("origin", "main");
```

### SCM API

```javascript
const scm = acode.require("scm");

// Create a source control provider
const sourceControl = scm.createSourceControl("my-scm", "My SCM", "/public");

// Create a resource group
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

For the complete reference, see the [API documentation](/docs/api-reference.md). Type definitions are in:

- [`git.d.ts`](src/git/api/git.d.ts): Git API types
- [`sourceControl.d.ts`](src/scm/api/sourceControl.d.ts): SCM API types

## Contributing

Contributions are welcome. Feel free to open a pull request!

## Credits & Attribution

This project is licensed under the MIT License. See the [`LICENSE`](LICENSE) file.

Parts of this project are derived from or inspired by Visual Studio Code and its Git extension:

- Visual Studio Code: https://github.com/microsoft/vscode
  Copyright (c) Microsoft Corporation, licensed under the MIT License.

The execution layer has been reworked to use Acode's `Executor` API instead of VS Code's internal APIs.

Maintained by [@NanduBit](https://github.com/NanduBit) • nandufrlol@gmail.com

## Support

- **Email:** nandufrlol@gmail.com



## Contributors

<a href="https://github.com/NanduBit/Acode-Plugin-Version-Control/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=NanduBit/Acode-Plugin-Version-Control" />
</a>

---

<div align="center">

_Happy coding ✨_

</div>
