# Sugar Swipe

An iPhone-first web app for a disappearing-sugar trick. No build, account, or backend is required.

## Try it

On Windows, run `.\preview.ps1` from this folder, then visit `http://127.0.0.1:8080/`.

For a quick iPhone test on trusted Wi-Fi, run `.\preview.ps1 -Lan -Port 8081` and open the printed **Phone preview** URL for your PC's Wi-Fi address in Safari. Both devices must be on the same network. This opt-in mode serves the app on all IPv4 interfaces over HTTP. Close the preview terminal when done.

For installation and offline use, serve `index.html`, `style.css`, `app.js`, `sugar.js`, `app.webmanifest`, `sw.js`, and `assets/` together on a static HTTPS host such as GitHub Pages. Open the site in Safari, choose **Share → Add to Home Screen**, and enable **Open as Web App** if prompted. Launch from the icon once while online so the offline cache can populate.

## Updates

Publish changes to the same Pages URL. Once the host serves the new files, the app checks on launch, on return to the foreground, on reconnect, and every minute while visible. iOS can suspend background apps. The last complete version remains available offline.

The app waits until you leave a trick or dialog before reloading. If you have loaded a custom photo, tap **Update ready · Reload and clear photo** when you're ready to discard it. An installation made before automatic updates were added may need to be closed and reopened after the first online visit to the new release.

No manual version bump is needed for edits to existing files. When adding or removing assets, update the `files` list in `sw.js` and the local preview allowlist in `preview.ps1`.

## Perform

1. Choose a texture, or tap **Use photo** and take a straight-down photo of the exact spot where the phone will lie. The photo is processed in memory on your device and discarded on reload.
2. Lay the phone down. Drag and pinch to line up the edges of the tabletop, then match the brightness. The controls disappear while dragging. Tap **Use this photo**.
3. Tap **Start trick**. Swipe across the sugar in any direction. Tap once to show **Reset** and **Exit**, or tap again to hide them. Reset brings back the sugar without leaving the trick. Exit returns to setup.
4. For a discreet reset, double-tap. Hold still for a second to exit. With a keyboard, use Space or Enter on the canvas and Esc to exit.

For the best illusion, use diffuse light, a matte table, and a nearly overhead viewing angle. The photo is a static backdrop; moving the phone changes the alignment. iOS may still show its status and home indicators.

## Assets

Surface textures are cropped or color-adjusted from [Poly Haven](https://polyhaven.com/license) CC0 photographs: [Wood Table 001](https://polyhaven.com/a/wood_table_001), [Oak Veneer 01](https://polyhaven.com/a/oak_veneer_01), [Marble Rock 01](https://polyhaven.com/a/marble_rock_01), [Slate Floor](https://polyhaven.com/a/slate_floor), and [Rough Linen](https://polyhaven.com/a/rough_linen).

DM Sans and Fraunces are distributed under the SIL Open Font License; license files are in `assets/`.
