Fuze browser extension
=======================

  Chrome / Edge / Brave / Opera / Vivaldi / Helium / Chromium
    Add it from the Chrome Web Store (it updates by itself):
    https://chromewebstore.google.com/detail/fuze-download-manager/kbdlefigikabjjaggjnlnpdfokonndeo
    Click "Add to Chrome" (Brave: "Add to Brave"), then "Add extension".
    Added Fuze by hand before? Remove that copy on chrome://extensions first.

  Firefox / Zen (Fuze isn't in Firefox Add-ons yet)
    about:debugging#/runtime/this-firefox -> "Load Temporary Add-on" -> manifest.json
    in the `firefox` folder Fuze shows in Settings -> Browser integration:

      deb / rpm   /usr/lib/Fuze/extension
      AppImage    ~/.local/share/fuze/extension (Fuze copies it there: the AppImage's own
                  files move to a new place every time it starts)

    or fuze-firefox.zip from the release page, unzipped into a folder that stays.

Fuze registers its native messaging host automatically. Open Fuze -> Settings ->
Browser integration to check the status or repair it with one click.
