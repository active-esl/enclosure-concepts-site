# Building the browser desktop

Assisted-by: Briar.

This is a Yocto ARM64 userspace image. unkernel supplies the WebAssembly kernel;
the image does not contain a physical board's BSP. Runtime and corresponding
source release URLs and SHA256 hashes are recorded in `runtime.json`.

## Accepted build inputs

| Component | Revision |
| --- | --- |
| OE-Core, Poky 6.0.5 | `1dc4b90903b014a610c753ce0cc65b343a17796b` |
| meta-yocto | `e941c69844c28fc40c4f149251f7281207525abe` |
| BitBake 2.18.0 | `6e260eb6ab1631607ea414d9ff8ede1155faa5d9` |
| meta-unkernel | `adf72f26fd3c0d7ed53cdfb31eaad8fc0d66e97b` |
| unkernel SDK/kernel | `0.3.0-261202-b033dc7` / `b033dc7b5026b31c3eb8491ccb36559e5f2fc306` |
| unkernel Linux base | `7595a62d45ee1a2297eafa5f2ef5d0a45142d84d` (7.3.4) |

The source bundle includes the original sources and local recipe inputs for the
62 recipes identified by the image's package and image licence manifests,
the custom `meta-briar` layer, configuration fragments, pinned layer metadata,
and the separate unkernel source, kernel base, patches and bundled-component
sources/notices. The unkernel README, `kernel/build.sh`, `guest/base/pins.sh`
and `gl/wasm/build.sh` describe rebuilding its kernel and renderer. The Alpine
BusyBox source and exact `1.37.0-r31` packaging are separate from Yocto's BusyBox.
Unused Vulkan-translator binaries and command-line SDK entry points are not
part of this browser runtime.

## Yocto image

On a supported Linux Yocto build host, unpack the pinned metadata trees into
adjacent `sources/openembedded-core`, `sources/bitbake`, `sources/meta-yocto`,
`sources/meta-unkernel` and `sources/meta-briar` directories. Initialise a build
directory with OE-Core's `oe-init-build-env`. Add `openembedded-core/meta`,
`meta-yocto/meta-poky`, `meta-unkernel` and `meta-briar` to `BBLAYERS`.
Select `MACHINE = "unkernel"`, `DISTRO = "poky"`, and include the supplied
`build-config.inc` and `desktop-config.inc` fragments in the local configuration.
Then run `bitbake briar-desktop-image`. Use the source archive inputs as a
download mirror where appropriate; the recipe archives retain their local
patches and input files. This is a rebuild recipe, not a claim that different
hosts or later package mirrors produce a byte-identical image.

The accepted ext4 image has 244,212,736 bytes and SHA256
`b57506c53f7e22919b8dbc0cc21bd532dd2f8e6e06ffc614485b6ea8b033a221`.
It uses a Cortex-A57 ARM64 tune, software-rendered Weston, a demo user with sudo,
and native terminal/flower clients. Do not treat the browser demo's user/sudo
configuration as a production-device configuration.

## Frontend

The frontend is in this repository's `linux-screen/` directory. Run
`node --test linux-screen/*.test.mjs deploy/stage-linux-runtime.test.mjs` for
the focused tests. Serve the staged image, SDK and frontend from the same origin
with HTTP Range support. GitHub Pages staging uses the checksum-verified runtime
release; it does not build Yocto, use a relay, or contact a private machine.
