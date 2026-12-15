# Claude Push to Talk

Hold a key to talk to the Claude desktop app on GNOME, from any window.

Press and hold the push-to-talk key (Right Alt unless you pick another) and Claude comes to the front with dictation on.
Let go and dictation stops, leaving your words in the prompt box ready to send,
or sent for you if you switch on "Send when you let go".

Unofficial; not made by or affiliated with Anthropic.

## How it works

The Claude desktop app has a dictation shortcut, Ctrl+D.
It only works while the Claude window is in front, and each press switches dictation on or off.
This project adds two pieces to turn that into push-to-talk:

- `claude-push-to-talk` is a small background program that reads the keyboard.
  A key press becomes "bring Claude forward, then tap Ctrl+D", and the release taps Ctrl+D again.
  It takes sole control of each keyboard so that no other program sees the push-to-talk key,
  and passes every other key through a virtual keyboard.
- A GNOME Shell extension holds the settings and brings the Claude window to the front when the program asks,
  because on Wayland only the shell can switch windows.

The push-to-talk key stops doing anything else.

## Requirements

- GNOME Shell 51 on Wayland.
- The Claude desktop app, with its dictation shortcut left at the default, Ctrl+D.
- Python 3 with `python-evdev` and PyGObject.

## Install

These commands are for Arch Linux.

```bash
git clone https://github.com/PhilLord0000/claude-push-to-talk.git
cd claude-push-to-talk
sudo pacman -S --needed python-evdev python-gobject
sudo install -Dm644 70-claude-push-to-talk.rules /etc/udev/rules.d/70-claude-push-to-talk.rules
sudo udevadm control --reload && sudo udevadm trigger
sudo install -Dm755 claude-push-to-talk /usr/local/bin/claude-push-to-talk
install -Dm644 claude-push-to-talk.service ~/.config/systemd/user/claude-push-to-talk.service
gnome-extensions pack extension --force
gnome-extensions install --force claude-push-to-talk@phillord0000.github.io.shell-extension.zip
```

Log out and back in so that GNOME finds the extension, then turn both pieces on:

```bash
gnome-extensions enable claude-push-to-talk@phillord0000.github.io
systemctl --user enable --now claude-push-to-talk.service
```

The udev rule lets programs you run read your keyboards and create virtual input devices.
Other key remappers that run without root, such as kanata and xremap, need the same access.

## Settings

Open the settings window from the Extensions app, or with:

```bash
gnome-extensions prefs claude-push-to-talk@phillord0000.github.io
```

- **Push-to-talk key**: click the button, then press the key to use.
  Keys needed for typing, such as letters and Enter, are refused.
- **Send when you let go**: letting go of the key sends the prompt as soon as your words are in the prompt box.
  Misheard words are sent without a chance to fix them.

Changes apply within a few seconds.

## Limitations

- It always sends Ctrl+D, so it stops working if you change Claude's dictation shortcut.
- It has only been tested on GNOME Shell 51.

## When it does not work

The program logs each problem with its fix:

```bash
journalctl --user -u claude-push-to-talk
```

## Uninstall

```bash
systemctl --user disable --now claude-push-to-talk.service
rm ~/.config/systemd/user/claude-push-to-talk.service
gnome-extensions uninstall claude-push-to-talk@phillord0000.github.io
sudo rm /usr/local/bin/claude-push-to-talk /etc/udev/rules.d/70-claude-push-to-talk.rules
sudo udevadm control --reload && sudo udevadm trigger
```
