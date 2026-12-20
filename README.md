# Code fieldnotes

A small public linked-notes demo built with [Lattice](https://github.com/omniwaifu/lattice), published at https://0x4m4d3u5.github.io.

The notes are original summaries of primary sources, with explicit caveats and links. They demonstrate canonical aliases, callouts, a responsive labeled diagram, published section citations and browser-side WASM search. They contain no private vault content. The reader’s **Map** opens the site-wide graph of published notes. Individual pages keep their contextual backlinks without an embedded graph.

## Build and edit

The site uses the Lattice release and archive SHA-256 pinned in `lattice-release.txt`. Download and verify it, then build into a new output directory:

```sh
release="$(bash scripts/fetch-lattice-release.sh "$(mktemp -d)")" &&
  LATTICE_RELEASE="$release" node scripts/build.mjs /tmp/fieldnotes-preview
python3 -m http.server 8000 --directory /tmp/fieldnotes-preview
```

The build uses the native CLI on Linux x86-64 and the bundled Node CLI on other platforms. Edit Markdown under `content/notes`, rebuild into another new directory and inspect the changed page and search passage. The script stages a copy, copies the matching reader and search files from the release, runs `check` and a strict fresh build, and refuses an existing output directory. Fresh output omits Lattice's local cache and manifest from the Pages artifact. It never rewrites sources or deletes previous output. Lattice's publication writes themselves are not atomic.

## Author-selected reading paths

The Sail note demonstrates an ordered **Related notes** section, labeled “Selected by the author.” Set `related: [supabase-notebooks, actions-lockfiles]` using canonical note slugs; the collection validates these as typed references. Omit the field when no editorial recommendation is useful. The custom page template renders `{{related_notes}}` without JavaScript.

These recommendations are distinct from contextual body wikilinks: they do not add graph edges or backlinks. The existing explanatory body links remain intact. The Sail note’s explicit update date records this editorial addition, not a fresh verification of its external sources.

## Publishing

The existing GitHub Pages workflow still uploads `dist` and deploys through the `github-pages` environment on main pushes. Its Pages/OIDC permissions and deployment jobs are preserved. The build now uses a pinned, checksum-verified Lattice release rather than compiling Lattice from source. No DNS or account settings are managed here.

The former blog and generated files remain recoverable in Git history before this change. Generated output is no longer committed, so stale blog pages cannot enter a fresh Pages artifact. All configured static attachments publish; they are not filtered by whether a note references them.
