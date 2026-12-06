# Linux on the AESL Screen

Assisted-by: Briar. Prepared 6 December 2026.

This frontend uses `../unkernel-web/` and `../briar-desktop-image.ext4`.
The 244,212,736-byte image is not stored in Git. Runtime publication requires
checksum-verified artifact staging and accompanying source and licence material.

## Runtime and source

- Accepted desktop image SHA256:
  `b57506c53f7e22919b8dbc0cc21bd532dd2f8e6e06ffc614485b6ea8b033a221`.
- unkernel SDK version `0.3.0-261202-b033dc7`, npm archive SHA256
  `8d080d9446794c444e5a86704781d23e7ce33638c795d2293338a728977a91c3`.
  Upstream source revision `b033dc7b5026b31c3eb8491ccb36559e5f2fc306`:
  <https://github.com/pithings/unkernel/tree/b033dc7b5026b31c3eb8491ccb36559e5f2fc306>.
  SDK JavaScript is MIT; the Linux kernel and other bundled components have
  separate copyleft and notice requirements. Retain the upstream third-party notices.
- Image build inputs and rebuild instructions: [BUILDING.md](BUILDING.md).
  Runtime and source release identities: [runtime.json](runtime.json).
- PoE model from this project's `handheld-eth/handheld.glb` reference.
  Model SHA256:
  `6f6aa348ca2390ad86d952a240dcafa4535a67cc9d3562df8ee1e6d8504f1a57`.
  This is the unchanged model already published by this repository, reused for
  its Linux-screen concept. This does not grant new rights to third parties.
- Three.js 0.160.0, downloaded from `https://unpkg.com/three@0.160.0/`.
  MIT licence retained in `vendor/THREE-LICENSE.txt`; upstream notices preserved.
  No CDN imports remain at runtime. Pages stages the six files from the exact
  upstream URLs and SHA256 hashes in `vendor.json`, including BufferGeometryUtils
  and the licence. Upstream generated files are not copied into Git history.

| Vendored path | SHA256 |
| --- | --- |
| `three.module.js` (`build/three.module.js`) | `76dea8151bc9352aef3528b4262e249b2604f62543828328db978d060d61a495` |
| `controls/OrbitControls.js` | `5a44a9e86a2a0fb11933eed69bc2cd33c76a496854c1aed6ed776efa87d7b064` |
| `loaders/GLTFLoader.js` | `d073b438e6a07e1359741dd5d6c76c953420cc0d4fd84eb1bdde94315540e6a3` |
| `environments/RoomEnvironment.js` | `e21f41b7ef2016f2984a5d27850b42dffa797a6a194a138e288b06576d765a7b` |
| `utils/BufferGeometryUtils.js` | `9be041e96308775d00e2695cc607645b9a9b64fd7c0e759dd8f7c00a8d92becb` |
| `THREE-LICENSE.txt` (`LICENSE`) | `852e0e8699169bf9f6fdc6bda3e682d078dcbc738b5d33e74df594721bff271d` |

Add-on source paths are under upstream `examples/jsm/`.

## Use and checks

Open `/linux-screen/`, select **Start Linux**, then **Face screen** for a close view.
**Open demo apps** starts the native terminal and flower demo; allow a few seconds
for emulated processes to start. **Use screen** sends clicks, drags, wheel and
keyboard to the LCD; **Orbit model** keeps them in the viewer. Click the lit
display before typing. **Use screen** is a toggle: click it again to return to
orbit controls. Escape, blur and cancellation release guest keys/buttons.
Reset discards the in-memory guest session and creates another from the same image.
No additional persistent data disk, network or host peripherals are attached.

Run `node --test mapping.test.mjs` and `node --check screen.mjs` for helper/syntax
checks. Browser acceptance covers the actual LCD texture, click/keyboard input,
native `uname -m`, demo self-test, flower drag and reset. The texture's aspect
ratio follows the LCD's physical X/Z bounds; raycast UVs ignore letterbox bars
and do not target the LCD through an occluding mesh.

## Limitations

Guest networking is disabled: general Internet access requires a separate relay,
which GitHub Pages cannot host. No relay is configured or contacted.
File exchange uses a temporary in-memory `/mnt/exchange` filesystem, not a host
mount. Explicitly download wanted files before Reset. Full-screen entry requires
a button click; Escape returns to the page. This is not a physical BSP, Foundries
LmP or headset WebXR acceptance result.
