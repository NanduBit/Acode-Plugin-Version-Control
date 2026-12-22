# ChangeLog




## [4.0.2] - 2026-12-22

- Revise contribution section in README
- Update repository links after rename
- Fix JSON formatting in plugin.json
- Set plugin price to 0

## [4.0.1] - 2026-12-19

- Update version badge to 4.0.1
- Update readme with new image and formatting
- Update publish workflow to use workflow_dispatch only

## [4.0.0] - 2026-12-19

- Refresh the Source Control experience with a reload action, responsive backend status, and a refined commit-message input.
- Fix Git history parsing and improve Timeline sizing, commit rows, and ref badges.
- Replace the custom Timeline graph with the upstream VS Code SCM History swimlane renderer, including merge lanes and Codicon refs.
- Improve Termux and Alpine backend detection, path handling, and repository opening.
- Include upstream source and icon licensing notices in the packaged plugin.

## [3.9.67] - 2026-12-19

- Size Timeline ref icons to match commit text and keep rounded badges compact and inline.

## [3.9.66] - 2026-12-19

- Replace the custom Timeline graph with the upstream VS Code SCM History swimlane renderer and Codicon refs.

## [3.9.65] - 2026-12-19

- Add a multicolor commit graph with merge lanes and local/remote ref badges to the Timeline.

## [3.9.64] - 2026-12-19

- Fix Alpine repository opening by checking bare-repository status through Git.

## [3.9.63] - 2026-12-19

- Resolve Acode document-provider Alpine paths to physical paths before Git repository discovery.

## [3.9.62] - 2026-12-19

- Keep the backend status tag on one line and move Reload beside the stacked title.

## [3.9.61] - 2026-12-19

- Stack the Source Control title and allow backend status tags to wrap on narrow screens.

## [3.9.60] - 2026-12-19

- Keep backend status tags inside the Source Control header on narrow screens.

## [3.9.59] - 2026-12-19

- Simplify the commit message input placeholder.

## [3.9.58] - 2026-12-19

- Fix the commit input styling selector so it applies to the actual input row.

## [3.9.57] - 2026-12-19

- Simplify Timeline rows and refine the commit message input field.

## [3.9.56] - 2026-12-19

- Match the Timeline to Git-style commit rows with compact ref badges and correctly sized graph markers.

## [3.9.55] - 2026-12-19

- Improve commit-history parsing and align Source Control controls with the native Acode touch UI.

## [3.9.54] - 2026-12-19

- Fix Termux Git history parsing and improve Timeline layout and touch interactions.

## [3.9.53] - 2026-12-19

- Update README with version and setup clarifications

## [3.9.52] - 2026-12-19

- Update version badge in README

## [3.9.51] - 2026-12-19

- Remove GitHub Issues link from README

## [3.9.50] - 2026-12-18

- Bump plugin version to 3.9.50.

## [3.1.10] - 2026-12-18

- Recognize Acode Alpine home folders selected through Acode's own document provider.

## [3.1.9] - 2026-12-18

- Detect whether opened workspace folders are in Termux, Acode Alpine, or shared storage and show backend-specific guidance when a folder does not match the selected backend.
- Skip repository scanning for folders that are not accessible to the selected backend.

## [3.1.8] - 2026-12-18

- Route Git process execution and repository path handling explicitly by the selected backend, keeping Acode Alpine operations off the Termux AXS executor.

## [3.1.7] - 2026-12-18

- Verify the AXS shell is a real Termux environment before showing Termux Source Control or running Git commands.

## [3.1.6] - 2026-12-18

- Check the Termux AXS connection every five seconds and show reconnect instructions while it is offline.
- Pause model startup and Git UI while Termux is disconnected; prevent stale backend settings from being used without reloading.

## [3.1.5] - 2026-12-18

- Add a Git execution backend setting with Termux as the default and Acode Alpine as an explicit alternative.
- Use Acode's original `which git` lookup for Alpine Git detection.

## [3.1.4] - 2026-12-18

- Restore Acode's original native Git shell, authentication, and commit editor setup when Acode Alpine is selected.

## [3.1.3] - 2026-12-18

- Detect whether AcodeX `axs` is actually running in Termux before selecting or displaying Termux.
- Fall back to Acode Alpine when AcodeX is connected to a non-Termux shell.

## [3.1.2] - 2026-12-18

- Fall back to Acode Alpine when AcodeX Termux (`axs`) is not reachable.
- Verify the AcodeX shell is actually running in Termux before labeling it as Termux.

## [3.1.1] - 2026-12-18

- Show the active Git command backend in the Source Control header.

## [3.1.0] - 2026-12-18

- Restore Git support through Acode's Alpine executor when AcodeX Termux (`axs`) is not selected.

## [3.0.4] - 2026-12-18

- Give the Termux edition a distinct Acode plugin ID and display name.

## [3.0.3] - 2026-12-18

- Update the extension icon.

## [3.0.2] - 2026-12-18

- Fix opening Termux repositories by querying bare-repository metadata through Git instead of Acode's filesystem.

## [3.0.1] - 2026-12-18

- Fix Termux command execution to change into the requested repository directory before running Git.

## [3.0.0] - 2026-12-18

- Require AcodeX with its Termux (`axs`) backend for all Git commands; Acode Terminal is no longer used as a fallback.
- Show a Termux connection message in Source Control when AcodeX or its Termux server is unavailable.

## [2.10.1] - 2026-10-28

- Fix: resolve slow init and app hang on startup
- Optimize plugin initialization to prevent UI hang

## [2.10.0] - 2026-10-16

- Added multi-selection support for SCM resources via swipe-right gesture and click-to-toggle in selection mode, enabling batch actions (Stage, Unstage, Discard, Open Changes, Open File, Open File (HEAD), Add to `.gitignore`)
- Added "Changes" submenu to the repository menu (`Stage All Changes`, `Unstage All Changes`, `Discard All Changes`)
- Improved touch swipe-right selection stability

## [2.9.2] - 2026-07-19

- Added SSH passphrase support for integrated SSH_ASKPASS by [@vamsi-krishna2580](http://github.com/vamsi-krishna2580)

## [2.9.1] - 2026-07-10

- Fixed diff truncated/invalid output and enhance diff view styling
- Update docs link

## [2.9.0] - 2026-07-04

- Hide quick tools in diff view
- Hide keyboard input in diff view
- Added dynamic responsive overflow for the repository action
  toolbar: when the sidebar narrows and there isn't enough horizontal
  room for all primary/navigation actions, the ones that don't fit are
  moved into the secondary "more actions" (⋮) menu, and automatically
  reappear inline once space is available again.

## [2.8.0] - 2026-07-01

- Added readonly CodeMirror diff support with CodeMirror external dependency handling and merge view styling by [@bajrangCoder](https://github.com/bajrangCoder)
- Added secure Git credential storage using the Acode plugin context for askpass by [@bajrangCoder](https://github.com/bajrangCoder)
- Updated project documentation

## [2.7.1] - 2026-06-26

- Added new setting: `showCommitHistoryResourceGroup` default=true
- Fixed errors like: `find: .: Permission denied`

## [2.7.0] - 2026-06-26

- Added commit history feature with detailed commit view and resource management by [@UnschooledGamer](https://github.com/UnschooledGamer)

## [2.6.1] - 2026-06-21

- Add 'add to .gitignore' scm menu for CodeMirror
- Fixed badge decoration tab file missing

## [2.6.0] - 2026-06-18

- Added folder decorations for file
- Add emphasized dot badge for folders.
- Fixed missing decorations on nested subfolders after collapse/expand

## [2.5.0] - 2026-06-10

- Full worktree management: add, detect, open, and delete worktrees directly from the SCM view, with dedicated icons per worktree
- Touch Swipe-Right Selection gesture support for selecting list items and repositories in the SCM view;
- Added a distinct visual indicator for the currently active/selected repository in the SCM repositories list
- Added dedicated icons for conflict and change states
  in the Git branch UI
- Update icons for repository, SCM, sync, and tag; replaced with new vscode codicons for better
  visual consistency
- Improved SCM Repositories View
- Fixed an issue where the repository failed to auto-initialize when `git.enabled` was true.
- Fixed some bugs

## [2.4.0] - 2026-05-23

### Add support for CodeMirror:

- Remove `Add to .gitignore` menu
- Diff is not supported in CodeMirror version

## [2.3.1] - 2026-02-21

- Improve and optimized file tree and file tab decoration
- Added new setting `Git: Refresh On Save File` which when enabled will automatically update the repository with changes. Default to `false` (You can enable this in Git SCM settings)
- Added new setting `Git: Show Decorations In File Tree` to control file decoration in the file tree/file explorer
- Optimized performance and stability

## [2.3.0] - 2026-02-19

- Remove `inotifywait` file watcher and automatic repository refresh on file save for improved performance (Currently, when saving a file and if the file is in the repository, the plugin will automatically update the file. For other changes such as new files, deleted files, changes outside the Acode application or others, you must refresh manually for the changes to take effect)
- SCM repository now auto-updates when git commands (add, commit, pull, push, etc.) are executed in the terminal
- Added support for detecting and handling unsafe repository
- Refined SCM View layout and styling for improved visual consistency
- Fixed decoration files persist even if the repository is closed
- Fixed configuration issues during plugin updates

## [2.2.4] - 2026-02-18

- Improve file tree decoration
- Fix loss of decoration when folder is expanded/collapsed
- Fixed decoration still shows after commits/discard changes
- Fixed several bugs related to file decoration

## [2.2.3] - 2026-02-09

- Refined UI decorations and styling
- Optimized performance and stability

## [2.2.2] - 2026-01-29

- Optimized performance and stability
- Fixed some bugs

## [2.2.1] - 2026-01-18

- Improved UI
- Add remote source
- Fixed some bugs

## [2.2.0] - 2026-01-05

Features Added:

- Git File System support (git:// URI scheme) for accessing files from any Git ref (branches, tags, commits)
- Diff preview and visualization with file tab decorations
- Complete Git stash management (save, pop, drop, apply)
- New SCM menu items: "Open File (HEAD)", "Show Changes"
- New commands: `git.openChanges`, `git.diff`, `git.openDiff`, `git.stash`
- New settings: `promptToSaveFilesBeforeStash: 'always' | 'staged' | 'never'`, `useCommitInputAsStashMessage`, `openDiffOnClick`
- Extended public Git API with `buffer()`, `getObjectDetails()`, diff methods
- URI conversion utilities: `toGitUri()`, `fromGitUri()`
- Automatic stash handling on checkout with uncommitted changes
- Migrate changes option for branch switching
- Enhanced resource interaction with click-to-open functionality

Bug Fixes:

- Improved URI handling
- **Error handling for checkout operations**: Better error messages and handling for checkout operations with stash/migrate options

## [2.1.2] - 2026-01-01

- Added support for monochrome icon options
- Fixed sync and publish commands
- Updated Acode terminal files path to use dynamic package name
- Fixed incorrect folder name (like ".")

## [2.1.1]

- Fix invalid Android external root folder
- Fixed SCM secondary menu not appearing when git.enabled setting is enabled.

## [2.1.0]

- Added file decoration with Git ignore file
- Fix auto fetch not working
- Added "Open In Integrated" menu in scm menu

## [2.0.0] - 2025-12-21

### Rewrite - Native Git Integration

**This is a major breaking release with a complete architecture!**

Version 2.0.0 represents a fundamental reimplementation of the Git SCM plugin, moving from isomorphic-git to native Git binary integration. This change brings full Git compatibility, improved performance and feature.

### Changes

- **Requires native Git installation**: You must install Git on your system `apk add git`
- **Plugin rewrite**: All internal code has been rewritten
- **Migrated from isomorphic-git to native Git**: All Git operations now use the actual Git binary
- **Settings reset**: Previous plugin settings will not carry over

#### Native Git Integration

- **Real Git binary execution**: Direct communication with system Git via Acode Executor API
- **Full Git compatibility**: 100% compatibility with all Git features and operations

### Migration

If you're upgrading from v1.x:

1. **Uninstall**: Uninstall previous version
2. **Install**: Reinstall the plugin
3. **Install Git**: `apk add git`
4. **Restart**: Required after Git installation

## [1.3.0] - 2025-10-06

### Background Server and URI Handling Improvements

- Changes:
  - Added background server
  - Server can now run in background
  - Added server stop option in menu
  - Fixed invalid URI for Acode SAF uri
  - Optimized code and UI
  - Bug fixes

## [1.2.0] - 2025-10-03

### Improved Server Integration and UI

- Added automatic Git server
  - New start server button for one-click server setup
  - Automated server installation if not present
  - Simplified server management experience
- Enhanced source control UI
  - Fixed scrolling behavior in the Source Control file list so the list scrolls smoothly and doesn't jump when items change.
- Bug fixes

## [1.1.0] - 2025-10-01

### Enhanced Branch UI and Information

- Improved branch information display with more detailed view
- Added local and remote branch status indicators
- Added commit status information (ahead/behind)
- Enhanced branch details with:
  - Author information
  - Latest commit ID (OID)
  - Commit messages
  - Timestamp for each commit
- Better visual organization of branch information
- Improved user experience for branch management

## [1.0.0] - 2025-09-29

This is the first release of Version Control Pro for Acode!
