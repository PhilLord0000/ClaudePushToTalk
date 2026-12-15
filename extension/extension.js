// SPDX-License-Identifier: GPL-2.0-or-later

import Gio from 'gi://Gio';
import Shell from 'gi://Shell';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

// Desktop file of the Claude desktop app, as installed in /usr/share/applications.
const CLAUDE_APP_ID = 'com.anthropic.Claude.desktop';

const DBUS_OBJECT_PATH = '/org/gnome/Shell/Extensions/ClaudePushToTalk';
const DBUS_INTERFACE = `
<node>
  <interface name="org.gnome.Shell.Extensions.ClaudePushToTalk">
    <method name="FocusClaude">
      <arg type="b" direction="out" name="focused"/>
    </method>
    <method name="GetSettings">
      <arg type="u" direction="out" name="push_to_talk_key"/>
      <arg type="b" direction="out" name="send_and_read_aloud"/>
    </method>
  </interface>
</node>`;

export default class ClaudePushToTalkExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._dbusObject = Gio.DBusExportedObject.wrapJSObject(DBUS_INTERFACE, this);
        this._dbusObject.export(Gio.DBus.session, DBUS_OBJECT_PATH);
    }

    disable() {
        this._dbusObject.unexport();
        this._dbusObject = null;
        this._settings = null;
    }

    // The claude-push-to-talk program asks for these every few seconds,
    // so a change in the settings window applies without restarting it.
    GetSettings() {
        return [
            this._settings.get_uint('push-to-talk-key'),
            this._settings.get_boolean('send-and-read-aloud'),
        ];
    }

    // Programs on Wayland cannot switch windows themselves, so the
    // claude-push-to-talk program asks the shell to do it here.
    // Returns false when no Claude window has the keyboard afterwards,
    // so the caller never sends its keys to some other window.
    FocusClaude() {
        if (Main.sessionMode.isLocked)
            return false;

        const app = Shell.AppSystem.get_default().lookup_app(CLAUDE_APP_ID);
        // get_windows() puts the most recently used window first.
        const window = app?.get_windows()[0];
        if (!window)
            return false;

        Main.activateWindow(window);
        return global.display.focus_window === window;
    }
}
