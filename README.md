# Claude Push to Talk

A GNOME Shell extension: hold a key to talk to the Claude desktop app, from any window.

Press and hold the push-to-talk key (Right Alt, once it is set up as below) and Claude comes to the front with dictation on.
Let go and dictation stops, leaving your words in the prompt box ready to send,
or sent for you if you switch on "Send when you let go".

Unofficial; not made by or affiliated with Anthropic.

## How it works

The Claude desktop app has a dictation shortcut, Ctrl+D.
It only works while the Claude window is in front, and each press switches dictation on or off.
The extension registers the push-to-talk key as a GNOME shortcut that reports both pressing and letting go.
Pressing it brings Claude to the front and types Ctrl+D; letting go types Ctrl+D again.
It types through a virtual keyboard that exists only inside GNOME Shell, like the on-screen keyboard,
so it needs no extra permissions and gives no other program access to your keyboard.

The push-to-talk key must not be a modifier such as Alt,
because Claude would read the typed Ctrl+D as Ctrl+Alt+D while you hold it.
So the `xkb` folder holds a small key map that makes Right Alt type F24, a key that apps ignore.
The Compose Key does not work for this, because the focused app treats it as the start of a special character.

## Requirements

- GNOME Shell 51.
- The Claude desktop app, with its dictation shortcut left at the default, Ctrl+D.

## Install

```bash
git clone https://github.com/PhilLord0000/claude-push-to-talk.git
cd claude-push-to-talk
gnome-extensions pack extension --force
gnome-extensions install --force claude-push-to-talk@phillord0000.github.io.shell-extension.zip
```

Make Right Alt type F24.
This copies the key map into `~/.config/xkb`, so check first that you have no key map of your own at `~/.config/xkb/rules/evdev`.
The second command keeps any keyboard options you already have.
If Right Alt is set as the Compose Key in Settings, Keyboard, turn that off.

```bash
mkdir -p ~/.config/xkb && cp -r xkb/rules xkb/symbols ~/.config/xkb/
gsettings set org.gnome.desktop.input-sources xkb-options "$(gsettings get org.gnome.desktop.input-sources xkb-options | sed "s/]$/, 'claude-push-to-talk:ralt_f24']/; s/\[, /[/; s/@as //")"
```

Log out and back in so that GNOME finds the extension, then turn it on:

```bash
gnome-extensions enable claude-push-to-talk@phillord0000.github.io
```

## Settings

Open the settings window from the Extensions app, or with:

```bash
gnome-extensions prefs claude-push-to-talk@phillord0000.github.io
```

- **Push-to-talk key**: click the button, then press the key to use.
  Keys needed for typing, modifiers on their own and key combinations are refused.
- **Send when you let go**: letting go of the key sends the prompt as soon as your words are in the prompt box.
  Misheard words are sent without a chance to fix them.

## Limitations

- It always types Ctrl+D, so it stops working if you change Claude's dictation shortcut.
- It has only been tested on GNOME Shell 51.

## Uninstall

```bash
gnome-extensions uninstall claude-push-to-talk@phillord0000.github.io
```

To give Right Alt back its normal job, remove `claude-push-to-talk:ralt_f24` from the keyboard options and delete the two copied files:

```bash
gsettings set org.gnome.desktop.input-sources xkb-options "$(gsettings get org.gnome.desktop.input-sources xkb-options | sed "s/, *'claude-push-to-talk:ralt_f24'//; s/'claude-push-to-talk:ralt_f24',* *//")"
rm ~/.config/xkb/rules/evdev ~/.config/xkb/symbols/claude-push-to-talk
```
