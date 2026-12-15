// SPDX-License-Identifier: GPL-2.0-or-later

import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

// GTK keycodes are Linux input event codes plus 8, an offset kept from X11.
const KEYCODE_OFFSET = 8;

// Keys that are needed for typing even though they type no character.
const TYPING_KEYVALS = new Set([
    Gdk.KEY_Return,
    Gdk.KEY_KP_Enter,
    Gdk.KEY_Tab,
    Gdk.KEY_ISO_Left_Tab,
    Gdk.KEY_BackSpace,
]);

function isTypingKey(keyval) {
    return Gdk.keyval_to_unicode(keyval) !== 0 || TYPING_KEYVALS.has(keyval);
}

// Turns an input event code into a name such as "Alt (right)" or "F13".
function keyLabel(display, eventCode) {
    const [found, , keyvals] = display.map_keycode(eventCode + KEYCODE_OFFSET);
    if (!found || keyvals.length === 0)
        return `Key ${eventCode}`;
    return Gdk.keyval_name(keyvals[0])
        .replace(/_R$/, ' (right)')
        .replace(/_L$/, ' (left)')
        .replaceAll('_', ' ');
}

function askForKey(window, settings) {
    const dialog = new Adw.AlertDialog({
        heading: 'Press a key',
        body: 'Press the key you want to hold while talking to Claude.',
    });
    dialog.add_response('cancel', 'Cancel');

    const keyController = new Gtk.EventControllerKey({
        // Sees every key before the Cancel button can act on Enter or Space.
        propagation_phase: Gtk.PropagationPhase.CAPTURE,
    });
    keyController.connect('key-pressed', (_controller, keyval, keycode) => {
        if (keyval === Gdk.KEY_Escape) {
            dialog.close();
        } else if (isTypingKey(keyval)) {
            dialog.body = 'That key is needed for typing. ' +
                'Pick another, such as Right Alt, Right Ctrl, Menu or F13.';
        } else {
            settings.set_uint('push-to-talk-key', keycode - KEYCODE_OFFSET);
            dialog.close();
        }
        return Gdk.EVENT_STOP;
    });
    dialog.add_controller(keyController);
    dialog.present(window);
}

export default class ClaudePushToTalkPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();
        const group = new Adw.PreferencesGroup();

        const keyButton = new Gtk.Button({valign: Gtk.Align.CENTER});
        const showKey = () => {
            keyButton.label = keyLabel(window.get_display(), settings.get_uint('push-to-talk-key'));
        };
        showKey();
        settings.connect('changed::push-to-talk-key', showKey);
        keyButton.connect('clicked', () => askForKey(window, settings));

        const keyRow = new Adw.ActionRow({
            title: 'Push-to-talk key',
            subtitle: 'Hold it to talk to Claude. The key stops doing anything else.',
            activatable_widget: keyButton,
        });
        keyRow.add_suffix(keyButton);
        group.add(keyRow);

        const readAloudRow = new Adw.SwitchRow({
            title: 'Send and read the reply aloud',
            subtitle: "Letting go of the key sends the prompt, and Claude's reply is read aloud. " +
                'Needs the Claude Code hooks from the project page.',
        });
        settings.bind('send-and-read-aloud', readAloudRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        group.add(readAloudRow);

        const page = new Adw.PreferencesPage();
        page.add(group);
        window.add(page);
    }
}
