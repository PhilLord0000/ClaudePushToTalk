// SPDX-License-Identifier: GPL-2.0-or-later

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

// Desktop file of the Claude desktop app, as installed in /usr/share/applications.
const CLAUDE_APP_ID = 'com.anthropic.Claude.desktop';

// The choices for the Claude app's "Dictation shortcut" (Settings, General).
// Ctrl+D is Claude's default, but in Claude's terminal panel it ends the input
// and closes the shell, while Ctrl+Shift+F12 only sends a key code there.
const DICTATION_SHORTCUTS = {
    'ctrl-shift-f12': [Clutter.KEY_Control_L, Clutter.KEY_Shift_L, Clutter.KEY_F12],
    'ctrl-d': [Clutter.KEY_Control_L, Clutter.KEY_d],
};
const SEND_SHORTCUT = [Clutter.KEY_Return];

// After dictation stops, the app ignores Enter until the last words are in
// the prompt box. Chosen by hand; whole sentences arrived with this wait when
// tested against Claude desktop 3.6556.2.
const SEND_DELAY_MS = 1000;

export default class ClaudePushToTalkExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._dictating = false;
        this._sendTimeoutId = 0;
        // Lives inside GNOME Shell like the on-screen keyboard's, so no other
        // program can type with it.
        this._keyboard = global.stage.context.get_backend().get_default_seat()
            .create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
        Main.wm.addKeybinding(
            'push-to-talk-shortcut',
            this._settings,
            // TRIGGER_RELEASE also reports letting go of the key, which
            // push-to-talk needs.
            Meta.KeyBindingFlags.IGNORE_AUTOREPEAT | Meta.KeyBindingFlags.TRIGGER_RELEASE,
            Shell.ActionMode.NORMAL | Shell.ActionMode.OVERVIEW,
            (_display, _window, event) => this._onShortcut(event));
    }

    disable() {
        Main.wm.removeKeybinding('push-to-talk-shortcut');
        this._cancelSend();
        this._keyboard = null;
        this._settings = null;
    }

    _onShortcut(event) {
        if (event.type() === Clutter.EventType.KEY_PRESS && !this._dictating) {
            // Pressed again before the send, so the next release sends both parts together.
            this._cancelSend();
            this._dictating = this._tapInClaude(this._dictationShortcut());
        } else if (event.type() === Clutter.EventType.KEY_RELEASE && this._dictating) {
            this._dictating = false;
            if (this._tapInClaude(this._dictationShortcut()) && this._settings.get_boolean('send-on-release')) {
                this._sendTimeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, SEND_DELAY_MS, () => {
                    this._sendTimeoutId = 0;
                    this._tapInClaude(SEND_SHORTCUT);
                    return GLib.SOURCE_REMOVE;
                });
            }
        }
    }

    _dictationShortcut() {
        return DICTATION_SHORTCUTS[this._settings.get_string('dictation-shortcut')];
    }

    _cancelSend() {
        if (this._sendTimeoutId) {
            GLib.source_remove(this._sendTimeoutId);
            this._sendTimeoutId = 0;
        }
    }

    // Brings Claude to the front and taps a key combination; returns whether it was sent.
    _tapInClaude(keyvals) {
        if (!this._focusClaude())
            return false;
        for (const keyval of keyvals)
            this._keyboard.notify_keyval(GLib.get_monotonic_time(), keyval, Clutter.KeyState.PRESSED);
        for (const keyval of [...keyvals].reverse())
            this._keyboard.notify_keyval(GLib.get_monotonic_time(), keyval, Clutter.KeyState.RELEASED);
        return true;
    }

    // Returns false when no Claude window has the keyboard afterwards, so the
    // keys are never sent to some other window.
    _focusClaude() {
        if (Main.sessionMode.isLocked)
            return false;

        const app = Shell.AppSystem.get_default().lookup_app(CLAUDE_APP_ID);
        // get_windows() puts the most recently used window first.
        const window = app?.get_windows()[0];
        if (!window) {
            Main.notify('Claude Push to Talk', 'Open the Claude desktop app first.');
            return false;
        }

        Main.activateWindow(window);
        return global.display.focus_window === window;
    }
}
