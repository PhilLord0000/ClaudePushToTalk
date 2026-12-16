# Claude Push to Talk GNOME Extension 

A GNOME Shell extension: hold a key of your choice to talk to the Claude desktop app, from any window.

Press and hold the push-to-talk key and Claude comes to the front with dictation on.
Let go and dictation stops, leaving your words in the prompt box ready to send,
or sent for you if you switch on "Send when you let go".

Unofficial; not made by or affiliated with Anthropic.

## How it works

The Claude desktop app has a dictation shortcut.
It only works while the Claude window is in front, and each press switches dictation on or off.
The extension registers your push-to-talk key as a GNOME shortcut that reports both pressing and letting go.
Pressing it brings Claude to the front and types the dictation shortcut; letting go types it again.
It types through a virtual keyboard that exists only inside GNOME Shell, like the on-screen keyboard,
so it needs no extra permissions and gives no other program access to your keyboard.

## Requirements

- GNOME Shell 51.
- The Claude desktop app, installed with the desktop file `com.anthropic.Claude.desktop`.

## Install

```bash
git clone https://github.com/PhilLord0000/claude-push-to-talk.git
cd claude-push-to-talk
gnome-extensions pack extension --force
gnome-extensions install --force claude-push-to-talk@phillord0000.github.io.shell-extension.zip
```

In the Claude app, open Settings, General, set **Dictation shortcut** to custom, and press **Ctrl+Shift+F12**.
The extension types this combination by default rather than Claude's own default, Ctrl+D,
because Ctrl+D closes the shell if your cursor is in Claude's terminal panel.
If you don't mind that, leave Claude's setting alone and choose Ctrl+D in the extension's settings instead.

Log out and back in so that GNOME finds the extension, then turn it on and choose your key:

```bash
gnome-extensions enable claude-push-to-talk@phillord0000.github.io
gnome-extensions prefs claude-push-to-talk@phillord0000.github.io
```

## Settings

- **Push-to-talk key**: click the button, then press the key to use.
  Any single key you don't type with works, such as Menu, Pause, Insert or a spare function key.
  The key stops doing anything else.
- **Claude's dictation shortcut**: Ctrl+Shift+F12 or Ctrl+D.
  It must match **Dictation shortcut** in the Claude app's Settings, General, because the extension types it to start and stop dictation.
- **Send when you let go**: letting go of the key sends the prompt as soon as your words are in the prompt box.
  Misheard words are sent without a chance to fix them.

## Using a modifier key

Ctrl, Alt, Shift, Super and Caps Lock can't be used as they are,
because while you hold one, the dictation shortcut the extension types becomes another shortcut, such as Ctrl+Alt+Shift+F12, which Claude ignores.
The Compose Key can't be used either, because the app you are in treats it as the start of a special character.

The `xkb` folder holds a small key map that turns one of these keys into F24, a key apps ignore.
Pick the option for your key:

| Key         | Option                           |
| ----------- | -------------------------------- |
| Right Alt   | `claude-push-to-talk:ralt_f24`   |
| Right Ctrl  | `claude-push-to-talk:rctrl_f24`  |
| Right Super | `claude-push-to-talk:rwin_f24`   |
| Caps Lock   | `claude-push-to-talk:caps_f24`   |

The first command copies the key map into `~/.config/xkb`, so check first that you have no key map of your own at `~/.config/xkb/rules/evdev`.
The last command adds the option and keeps any keyboard options you already have.
Turn off any other setting for the same key first, such as Compose Key in Settings, Keyboard.

```bash
mkdir -p ~/.config/xkb && cp -r xkb/rules xkb/symbols ~/.config/xkb/
OPTION=claude-push-to-talk:ralt_f24
gsettings set org.gnome.desktop.input-sources xkb-options "$(gsettings get org.gnome.desktop.input-sources xkb-options | sed "s/]$/, '$OPTION']/; s/\[, /[/; s/@as //")"
```

The change applies straight away.
Then choose the key in the settings window, where it shows as F24.

To undo it, run the same `OPTION=` line and then:

```bash
gsettings set org.gnome.desktop.input-sources xkb-options "$(gsettings get org.gnome.desktop.input-sources xkb-options | sed "s/, *'$OPTION'//; s/'$OPTION',* *//")"
```

## Limitations

- Claude's dictation shortcut must be one of the two the extension offers.
- Dictation does not start while your cursor is in the terminal inside Claude, because the terminal takes the key combination.
  With Ctrl+Shift+F12 that shows at most a few stray characters there; with Ctrl+D it closes the shell.
  Click the prompt box first.
- It has only been tested on GNOME Shell 51.

## Uninstall

```bash
gnome-extensions uninstall claude-push-to-talk@phillord0000.github.io
```

If you used a modifier key, undo the key map as above and delete `~/.config/xkb/rules/evdev` and `~/.config/xkb/symbols/claude-push-to-talk`.
