// SPDX-License-Identifier: GPL-2.0-or-later

import Adw from 'gi://Adw';
import Gdk from 'gi://Gdk';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk';

import {ExtensionPreferences} from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

// Keys that are needed for typing even though they type no character.
const TYPING_KEYVALS = new Set([
    Gdk.KEY_Return,
    Gdk.KEY_KP_Enter,
    Gdk.KEY_Tab,
    Gdk.KEY_ISO_Left_Tab,
    Gdk.KEY_BackSpace,
]);

// Holding one of these while the extension types the dictation shortcut would
// turn it into another shortcut, which Claude ignores.
const MODIFIER_KEYVALS = new Set([
    Gdk.KEY_Shift_L, Gdk.KEY_Shift_R,
    Gdk.KEY_Control_L, Gdk.KEY_Control_R,
    Gdk.KEY_Alt_L, Gdk.KEY_Alt_R,
    Gdk.KEY_Meta_L, Gdk.KEY_Meta_R,
    Gdk.KEY_Super_L, Gdk.KEY_Super_R,
    Gdk.KEY_Hyper_L, Gdk.KEY_Hyper_R,
    Gdk.KEY_ISO_Level3_Shift, Gdk.KEY_ISO_Level5_Shift,
    Gdk.KEY_Caps_Lock,
]);

const HELD_MODIFIERS = Gdk.ModifierType.CONTROL_MASK | Gdk.ModifierType.ALT_MASK |
    Gdk.ModifierType.SHIFT_MASK | Gdk.ModifierType.SUPER_MASK;

// Why a key cannot be the push-to-talk key, or null when it can.
function refusalReason(keyval, state) {
    if (MODIFIER_KEYVALS.has(keyval)) {
        return 'Ctrl, Alt, Shift, Super and Caps Lock cannot be used as they are. ' +
            'The project page shows how to turn one into a key that can.';
    }
    if (keyval === Gdk.KEY_Multi_key) {
        // The Compose Key also reaches the focused app, which then swallows
        // the typed dictation shortcut into a Compose sequence.
        return 'The Compose Key cannot be used, because Claude would treat it as the start of a special character.';
    }
    if (state & HELD_MODIFIERS)
        return 'Press a single key, without holding Ctrl, Alt, Shift or Super.';
    if (Gdk.keyval_to_unicode(keyval) !== 0 || TYPING_KEYVALS.has(keyval))
        return 'That key is needed for typing. Pick one you do not type with, such as Menu, Pause or Insert.';
    return null;
}

function shortcutLabel(accelerator) {
    if (!accelerator)
        return 'Choose a key';
    const [, keyval] = Gtk.accelerator_parse(accelerator);
    return Gtk.accelerator_get_label(keyval, 0);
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
    keyController.connect('key-pressed', (_controller, keyval, _keycode, state) => {
        if (keyval === Gdk.KEY_Escape) {
            dialog.close();
            return Gdk.EVENT_STOP;
        }
        const reason = refusalReason(keyval, state);
        if (reason) {
            dialog.body = reason;
        } else {
            settings.set_strv('push-to-talk-shortcut', [Gtk.accelerator_name(keyval, 0)]);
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
            keyButton.label = shortcutLabel(settings.get_strv('push-to-talk-shortcut')[0] ?? '');
        };
        showKey();
        settings.connect('changed::push-to-talk-shortcut', showKey);
        keyButton.connect('clicked', () => askForKey(window, settings));

        const keyRow = new Adw.ActionRow({
            title: 'Push-to-talk key',
            subtitle: 'Hold it to talk to Claude. The key stops doing anything else.',
            activatable_widget: keyButton,
        });
        keyRow.add_suffix(keyButton);
        group.add(keyRow);

        const dictationChoices = [
            ['ctrl-shift-f12', 'Ctrl+Shift+F12'],
            ['ctrl-d', 'Ctrl+D'],
        ];
        const dictationRow = new Adw.ComboRow({
            title: "Claude's dictation shortcut",
            subtitle: 'Must match Dictation shortcut in the Claude app (Settings, General). ' +
                "Claude's default, Ctrl+D, closes the shell if you are in Claude's terminal panel.",
            model: Gtk.StringList.new(dictationChoices.map(([, label]) => label)),
        });
        const showDictationShortcut = () => {
            dictationRow.selected = dictationChoices.findIndex(
                ([value]) => value === settings.get_string('dictation-shortcut'));
        };
        showDictationShortcut();
        settings.connect('changed::dictation-shortcut', showDictationShortcut);
        dictationRow.connect('notify::selected', () => {
            settings.set_string('dictation-shortcut', dictationChoices[dictationRow.selected][0]);
        });
        group.add(dictationRow);

        const sendRow = new Adw.SwitchRow({
            title: 'Send when you let go',
            subtitle: 'Letting go of the key sends the prompt, ' +
                'so misheard words reach Claude without a chance to fix them.',
        });
        settings.bind('send-on-release', sendRow, 'active', Gio.SettingsBindFlags.DEFAULT);
        group.add(sendRow);

        const page = new Adw.PreferencesPage();
        page.add(group);
        window.add(page);
    }
}
