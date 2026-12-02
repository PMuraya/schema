# The mutall application server

One Node.js/Express server for all mutall apps. Once started it never stops.
Programmers do not touch it. They put their code under the root folder
(`mutall_projects`), and the server loads it on request.

## Calling it
`POST http://<server>:3000/<app>/<method>`, with the body `{"margs":[...]}`.
It replies `{"ok":true, "result":...}` or `{"ok":false, "result":"<error>"}`,
like the PHP `index.php`.

For example, `POST /tracker/changed` with `{"margs":[endpoint]}` runs
`changed(endpoint)` of class `tracker` in `tracker/v/code/tracker_server.js`.

## Adding an app's server code
1. Write `<app>/v/code/<app>_server.ts`, exporting a class named after the app
   that extends `server`:
   ```ts
   import {server} from "../../../schema/v/server/server.js";
   export class clinic extends server{
       async hello(name:string):Promise<string>{
           return `Hello ${name}`;
       }
   }
   ```
2. Compile it with a `tsconfig.server.json` beside it:
   ```json
   {"extends": "../../../schema/v/server/tsconfig.json", "files": ["clinic_server.ts"]}
   ```
   Run `npx tsc -p tsconfig.server.json`.
3. Call it, e.g., `POST /clinic/hello` with `{"margs":["Ann"]}`. No restart is needed.

## The rules
- **Names:** app and method names are snake_case, i.e., lowercase letters,
  digits and `_`, starting with a letter. Anything else is refused.
- **Callable methods:** every method of the app class, except `constructor`.
  Of `server`'s own methods, only `push_public_key` and `push_subscribe` are
  callable. `push_send` is for app code only.
- **New versions:** a changed `<app>_server.js` is loaded on the next request.
  A version that fails to load leaves the previous one serving, and the error
  is logged. Only the `<app>_server.js` file itself is reloaded, not other
  local modules it imports. Changes to those need a server restart.
- **Errors:** an error in a method becomes `{ok:false}`. The server stays up.
- **Size:** a body may be up to 10 MB, e.g., a PDF sent as base64 text.

## Services every app inherits
- `this.push_send(app, payload, except_endpoint?)` pushes
  `{title, body, tag, url}` to every device subscribed to the app, except the
  sender. It deletes subscriptions the push service reports gone.
- `server.pool` is a mysql2 pool on `mutall_users`.

Schema's own calls are served as app `schema`:
- `/schema/push_public_key` returns the public push key;
- `/schema/push_subscribe` with `[app_id, user, subscription]` saves a
  subscription in `mutall_users.push_subscription`.

## Files in this folder
| File | Purpose |
|---|---|
| `server.ts` | The server, and the base class `server`. |
| `config.json` | Database settings, written by `php make_config.php` from `../code/config.php`. Not in git. Optional keys: `port`, `origins` (pages allowed to call, default `http://localhost`), `vapid_subject` and `socket` (MySQL's local socket, used instead of `host`, e.g. `/var/run/mysqld/mysqld.sock` on the remote server). |
| `vapid.json` | The push keys, created on the first run. Not in git. Keep it: new keys cut off every subscribed device. |
| `migrations/` | The SQL that creates `push_subscription`. |
| `ecosystem.config.cjs` | The pm2 settings. |
| `nginx/` | The nginx rules for a hosted site, and `setup_root.sh`, which installs them (see "Hosting on the remote server"). |
| `logs/` | pm2's logs. Not in git. |

## Running
- **On this PC:** `npm install`, `npx tsc -p .`, `php make_config.php`, then `node server.js`.
- **On the remote server:** `pm2 start ecosystem.config.cjs --env production`,
  then `pm2 save`. pm2 restarts the server if it ever dies. See "Hosting on
  the remote server" for the one-off setup.

## Keeping server files off the web
Apache serves all of `mutall_projects`, so two rules stop it from serving
server code and secrets:
- `mutall_projects/.htaccess` denies every `*_server.js`, `*_server.ts` and
  `*_server.js.map`;
- `schema/v/server/.htaccess` denies this whole folder.

A remote Apache must allow `.htaccess` files (`AllowOverride All` for the
folder). Otherwise, the same rules go into its own configuration. With nginx,
for example:
```nginx
location ~ _server\.(js|ts|js\.map)$ { deny all; }
location /schema/v/server/ { deny all; }
```

## Push needs HTTPS
Browsers allow service workers and push only on `https://` or
`http://localhost`. A hosted app, and this server, must be reached over
HTTPS with a trusted certificate.

## Hosting on the remote server (nginx)
The tracker is hosted at
`https://mutall.co.ke/pmuraya/tracker/v/code/tracker.html`.
- **Folders.** `schema/` and the app sit side by side, e.g.
  `/home/mutall/projects/pmuraya/{schema,tracker}`. The site's nginx `root` is
  `/home/mutall/projects`, so `/pmuraya/...` maps straight onto the folder,
  which the PHP autoloader needs. Don't use an nginx `alias`.
- **Pages reach this server through the site.** An https page may not call
  `http://...:3000`, so nginx passes `/app_server/` on to port 3000, and a
  page on https calls `${location.origin}/app_server` (see
  `find_app_server()` in `tracker_client.ts`). Port 3000 stays closed to the
  outside.
- **nginx ignores `.htaccess`.** Its rules are in `nginx/pmuraya.conf` and
  `nginx/pmuraya_app.conf`. They're copied to `/etc/nginx/snippets/` and
  included in the site's https `server {}` block. They:
  - pass on `/app_server/`;
  - deny this folder and every `*_server.js|ts|js.map`;
  - serve `/pmuraya/schema/`, `/pmuraya/tracker/` and `/pmuraya/authoriser/` with PHP;
  - leave those folders without the site's password, because an
    installed app can't answer the password prompt when it updates its
    worker in the background. The app's own sign-in still applies.
- **One-off setup, as root:** `sudo bash nginx/setup_root.sh`. It backs up
  the site's file, adds the include, tests with `nginx -t` (and restores the
  file on failure), moves rapalla's push demo from port 3000 to 3001,
  reloads nginx, starts `mutall_server` under the `mutall` user, and
  registers mutall's pm2 to start at boot.
- **Settings.** `config.php` (database) and `mutall_mailer.php` aren't in git,
  so copy the remote's own. `config.json` is written by
  `php make_config.php`, with `"origins": ["https://mutall.co.ke"]` added.
- **Updating.** Copy the changed files. A changed `<app>_server.js` reloads
  by itself. After changing `server.js` or `config.json`, run
  `pm2 restart mutall_server`. Logs are in `logs/` here.

## Setting up an Android phone for push alerts
These steps were worked out with the tracker, on an OPPO phone running
ColorOS 14 and Chrome. Other Android phones name the settings slightly
differently.

### 1. Reach the app from the phone (development only)
Until the app is hosted on `https://`, the phone must reach the PC through
`localhost`, the one plain `http://` address Chrome trusts. ADB can tunnel it:
- **Connect the phone to ADB.**
  - With a USB cable: turn on **USB debugging** (Settings → Developer
    options), then allow the PC when asked.
  - Over the same Wi-Fi: in Developer options, open **Wireless debugging**,
    tap **Pair device with pairing code**, then run on the PC:
    ```
    adb pair <phone-ip>:<pairing-port> <code>
    adb connect <phone-ip>:<connect-port>
    ```
- **Tunnel Apache and this server:**
  ```
  adb reverse tcp:8090 tcp:80
  adb reverse tcp:3000 tcp:3000
  ```
  Port 8090 is used because some phones already use 8080.
- **Allow the tunnelled page** in `config.json`, then restart the server:
  `"origins": [..., "http://localhost:8090"]`.
- **Open the app on the phone,** e.g.
  `http://localhost:8090/tracker/v/code/tracker.html`.

The tunnels last while ADB is connected. Alerts don't need them: they
arrive through Google's push service.

### 2. Subscribe
Log in, then tap the app's alert button, e.g. **Alert me to changes**, and
allow notifications.

### 3. Install the app
In Chrome: **⋮** → **Install and create shortcut** (older Chrome: **Add to
Home screen**) → **Install**, then **Install** again to confirm. Choose
Install, not Create shortcut.

### 4. Allow the installed app to notify
**The trap:** once installed, the app (not Chrome) shows the alerts. Android
may leave the new app's notifications **off** without asking, because they
were already allowed in Chrome. Chrome then cancels the push subscription,
and the server removes it at the next push. The server log shows "removed
1".
- Settings → Apps → **Tracker** → Notifications → **Allow notifications**: On.
- Open the app and **subscribe again** (step 2).

ColorOS doesn't let ADB grant this permission; it must be tapped on the
phone.

### 5. Give the alerts a sound, vibration and a badge
In the same notification settings for the app:
- **Ringtone:** choose a tone. If the phone's default notification sound is
  "None", alerts are silent until the app has its own tone.
- **Vibrate:** On.
- **Badge:** **Number**. ColorOS sets "Do not show" for new apps and has no
  plain dot. The app keeps one notification, so the icon shows **1** while
  changes are unseen, and the badge clears when the app is opened.

### 6. Check it works
- Close the app on the phone, then save a change on another device. The
  phone should sound within a second or two, and the icon should show **1**.
- On the server: `POST /tracker/changed` with `{"margs":[]}` pushes to every
  subscriber. The log line "Push tracker: sent N, removed M" shows the
  outcome.

### If the alert doesn't sound
- **Is the alert on the phone?**
  `adb shell dumpsys notification --noredact | grep -A3 webapk` lists it.
- **Is a changed service worker still the old version?** Phones may keep
  running the old one for a while. Opening the app triggers a check
  (`registration.update()`). In Chrome's remote debugging
  (`adb forward tcp:9222 localabstract:chrome_devtools_remote`), the
  worker's code can be inspected, and `self.registration.update()` forces it.
- **The phone's own settings:** notification volume, Do Not Disturb, and
  battery saver (Settings → Apps → Chrome → Battery → allow background
  activity).
