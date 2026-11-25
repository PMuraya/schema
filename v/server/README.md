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
| `config.json` | Database settings, written by `php make_config.php` from `../code/config.php`. Not in git. Optional keys: `port`, `origins` (pages allowed to call, default `http://localhost`) and `vapid_subject`. |
| `vapid.json` | The push keys, created on the first run. Not in git. Keep it: new keys cut off every subscribed device. |
| `migrations/` | The SQL that creates `push_subscription`. |
| `ecosystem.config.cjs` | The pm2 settings. |

## Running
- **On this PC:** `npm install`, `npx tsc -p .`, `php make_config.php`, then `node server.js`.
- **On the remote server:** `pm2 start ecosystem.config.cjs --env production`,
  then `pm2 save`. pm2 restarts the server if it ever dies.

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
