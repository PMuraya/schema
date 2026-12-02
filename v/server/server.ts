//
//The mutall application server: one Node.js/Express server for all mutall apps.
//Once started it never stops. Programmers do not touch it; they put their code
//under the root folder (mutall_projects), and the server finds it on request.
//A call looks like the PHP index.php one: POST /<app>/<method> with body
//{margs:[...]}, and the reply is {ok, result}, e.g., POST /tracker/changed runs
//method changed() of class tracker in tracker/v/code/tracker_server.js
import express from "express";
import cors from "cors";
import webpush from "web-push";
import mysql from "mysql2/promise";
import fs from "fs";
import path from "path";
import {pathToFileURL} from "url";
import {nodejs} from "../code/mutall.js";
//
//The base class of every app's server class, e.g., tracker_server.tracker. Its
//static members are the server's shared parts (the Express app, the database
//pool, the push keys), created once by server.start(); its instance methods are
//services every app inherits, e.g., push_send()
export class server extends nodejs{
    //
    //The folder of this script, e.g., "D:/mutall_projects/schema/v/server"
    static server_dir:string = import.meta.dirname;
    //
    //The root folder where programmers put their code, three levels above this
    //script, e.g., "D:/mutall_projects"
    static root:string = path.resolve(import.meta.dirname, '../../..');
    //
    //The settings in config.json, e.g., the database credentials
    static settings:server.settings;
    //
    //The Express application
    static app:express.Express;
    //
    //The pool of connections to the mutall_users database
    static pool:mysql.Pool;
    //
    //The server's push (VAPID) keys
    static vapid:server.vapid_keys;
    //
    //The loaded app classes, one instance per app, e.g., "tracker" gives the
    //instance of tracker_server.tracker and the file version it came from
    static loaded:Map<string, server.loaded_app> = new Map();
    //
    //The methods of this class that a request may call. Why a list: the other
    //methods are services for app code only, e.g., push_send() must not let
    //anyone push any message; methods of app classes are all callable
    static public_methods:Array<string> = ['push_public_key', 'push_subscribe'];
    //
    constructor(){
        super();
    }
    //
    //Start the server: read the settings, create the shared parts and listen
    //on the port, e.g., PORT=3000 node server.js
    static start():void{
        //
        //Tell nodejs where the document root is, since it may differ from this
        //PC's on a remote server
        nodejs.root_dir = server.root.replace(/\\/g, '/');
        //
        //Read the settings written by make_config.php
        server.settings = JSON.parse(fs.readFileSync(path.join(server.server_dir, 'config.json'), 'utf8'));
        //
        //Create the database pool. Why dateStrings: dates come back as they are
        //stored, e.g., "2026-11-24 10:00:00", not shifted by time zone. Why the
        //socket: some MySQL users may only connect through it, e.g., on the
        //remote server, where "localhost" over TCP is refused
        server.pool = mysql.createPool({
            host:server.settings.host,
            socketPath:server.settings.socket,
            user:server.settings.user,
            password:server.settings.password,
            database:server.settings.database,
            connectionLimit:5,
            dateStrings:true
        });
        //
        //Read the push keys, creating them on the first run
        server.vapid = server.read_vapid();
        webpush.setVapidDetails(server.settings.vapid_subject ?? 'mailto:admin@example.com', server.vapid.publicKey, server.vapid.privateKey);
        //
        //Create the Express app, accepting JSON bodies from the allowed pages,
        //e.g., http://localhost during development
        server.app = express();
        server.app.use(cors({origin:server.settings.origins ?? ['http://localhost', 'http://127.0.0.1']}));
        //
        //Accept JSON bodies of up to 10 MB. Why: apps upload files as base64
        //text, e.g., rentize's bank statement PDFs, which pass Express's
        //default of 100 kB
        server.app.use(express.json({limit:'10mb'}));
        //
        //A plain answer at the root, to check that the server is up
        server.app.get('/', (_req:express.Request, res:express.Response):void => {
            res.type('text').send('The mutall application server is running');
        });
        //
        //The one route: POST /<app>/<method>
        server.app.post('/:app/:method', (req:express.Request, res:express.Response):void => {
            server.answer(req, res);
        });
        //
        //Keep running whatever an app does: log errors that escape a request,
        //instead of letting Node stop. (pm2 restarts the server if it still dies)
        process.on('uncaughtException', (error:Error):void => {
            console.error(server.time(), 'Uncaught exception:', error);
        });
        process.on('unhandledRejection', (reason:unknown):void => {
            console.error(server.time(), 'Unhandled rejection:', reason);
        });
        //
        //Listen on the port, e.g., 3000
        const port:number = Number(process.env.PORT) || server.settings.port || 3000;
        const listener = server.app.listen(port, ():void => {
            console.log(server.time(), `The mutall server is listening on port ${port}, root ${server.root}`);
        });
        //
        //Stop with a clear message if the port is taken, e.g., by another server
        listener.on('error', (error:Error):void => {
            console.error(server.time(), `Cannot listen on port ${port}:`, error.message);
            process.exit(1);
        });
    }
    //
    //Answer one request: check the names, load the app, call the method and
    //reply {ok, result}, e.g., /tracker/changed with {margs:[endpoint]} replies
    //{ok:true, result:{sent:2, removed:0}}
    static async answer(req:express.Request, res:express.Response):Promise<void>{
        //
        //Read the app and method names, and the method arguments
        const app:string = String(req.params.app);
        const method:string = String(req.params.method);
        const margs:Array<any> = Array.isArray(req.body?.margs) ? req.body.margs : [];
        //
        //Run the method, turning any error into {ok:false}, so that one app's
        //bug never stops the server for the others
        try{
            const instance:server = await server.load(app);
            server.check_method(instance, method);
            const result:any = await (instance as any)[method](...margs);
            res.json({ok:true, result:result ?? null});
        }
        catch(error:any){
            console.error(server.time(), `/${app}/${method}:`, error?.message ?? error);
            res.json({ok:false, result:String(error?.message ?? error)});
        }
    }
    //
    //Check that a name is a plain snake_case name, so that it cannot reach
    //outside the root folder or call hidden members, e.g., "tracker" passes but
    //"..", "Tracker" and "_secret" fail
    static check_name(name:string):void{
        if (!/^[a-z][a-z0-9_]*$/.test(name)){
            throw new Error(`Invalid name '${name}'`);
        }
    }
    //
    //Check that the method may be called by a request: it is a function of the
    //app class (or one of server's public methods), not of the classes below
    //it, e.g., tracker's changed() passes, but push_send() and throw_error() fail
    static check_method(instance:server, method:string):void{
        //
        //The method must be a plain name, and not the constructor
        server.check_name(method);
        if (method === 'constructor'){
            throw new Error(`Method 'constructor' cannot be called`);
        }
        //
        //The method must exist as a function
        if (typeof (instance as any)[method] !== 'function'){
            throw new Error(`Method '${method}' is not found`);
        }
        //
        //Find the class that defines the method, walking up from the app class
        let owner:any = Object.getPrototypeOf(instance);
        while (owner !== null && !Object.prototype.hasOwnProperty.call(owner, method)){
            owner = Object.getPrototypeOf(owner);
        }
        //
        //Methods of server must be listed as public
        if (owner === server.prototype && !server.public_methods.includes(method)){
            throw new Error(`Method '${method}' is not public`);
        }
        //
        //Methods of the classes below server (nodejs, mutall, Object) are never
        //callable
        if (owner === null || !(owner === server.prototype || owner instanceof server)){
            throw new Error(`Method '${method}' is not public`);
        }
    }
    //
    //Return the instance of the app's server class, loading its code on the
    //first request and again whenever the file changes, e.g., "tracker" loads
    //class tracker from D:/mutall_projects/tracker/v/code/tracker_server.js.
    //Schema's own calls, e.g., /schema/push_public_key, are served by this class
    static async load(app:string):Promise<server>{
        //
        //Check the app name before using it in a path
        server.check_name(app);
        //
        //Schema's calls need no file
        if (app === 'schema'){
            return server.load_schema();
        }
        //
        //Find the app's file and its version, i.e., its modification time
        const file:string = path.join(server.root, app, 'v', 'code', `${app}_server.js`);
        if (!fs.existsSync(file)){
            throw new Error(`App '${app}' has no server code, i.e., ${app}/v/code/${app}_server.js`);
        }
        const mtime:number = fs.statSync(file).mtimeMs;
        //
        //Reuse the loaded version if the file has not changed since, or if this
        //changed version already failed to load
        const loaded:server.loaded_app|undefined = server.loaded.get(app);
        if (loaded !== undefined && (loaded.mtime === mtime || loaded.failed_mtime === mtime)){
            return loaded.instance;
        }
        //
        //Load the new version. Why the ?v= query: Node caches a module by its
        //URL, so a new URL imports the edited file afresh
        try{
            const url:string = `${pathToFileURL(file).href}?v=${mtime}`;
            const module:any = await import(url);
            const app_class:any = module[app];
            if (typeof app_class !== 'function' || !(app_class.prototype instanceof server)){
                throw new Error(`${app}_server.js must export class '${app}' that extends server`);
            }
            const instance:server = new app_class();
            server.loaded.set(app, {mtime, instance});
            console.log(server.time(), `Loaded ${file} (version ${mtime})`);
            return instance;
        }
        //
        //Keep the previous version serving if the new one is broken, e.g., a
        //syntax error, and report the error
        catch(error:any){
            console.error(server.time(), `Cannot load ${file}:`, error?.message ?? error);
            if (loaded === undefined){
                throw error;
            }
            loaded.failed_mtime = mtime;
            return loaded.instance;
        }
    }
    //
    //Return the instance that serves schema's own calls, creating it once
    static load_schema():server{
        //
        //Reuse the instance if it exists
        const loaded:server.loaded_app|undefined = server.loaded.get('schema');
        if (loaded !== undefined){
            return loaded.instance;
        }
        //
        //Create and remember it
        const instance:server = new server();
        server.loaded.set('schema', {mtime:0, instance});
        return instance;
    }
    //
    //Read the push keys from vapid.json, creating the file with new keys on the
    //first run. Why keep them: a device subscribed with the public key, so a
    //new key would cut off every subscribed device
    static read_vapid():server.vapid_keys{
        //
        //Return the saved keys, if any
        const file:string = path.join(server.server_dir, 'vapid.json');
        if (fs.existsSync(file)){
            return JSON.parse(fs.readFileSync(file, 'utf8'));
        }
        //
        //Create and save new keys
        const keys:server.vapid_keys = webpush.generateVAPIDKeys();
        fs.writeFileSync(file, JSON.stringify(keys, null, 2));
        console.log(server.time(), 'Created new push keys in vapid.json');
        return keys;
    }
    //
    //The current time for log lines, e.g., "2026-11-24 10:15:02"
    static time():string{
        return new Date().toLocaleString('sv-SE');
    }
    //
    //Return the public push key, which a page needs to subscribe, e.g.,
    //"BFsp3KDW1CS..."
    push_public_key():string{
        return server.vapid.publicKey;
    }
    //
    //Save a device's push subscription for an app and user, updating it if the
    //device subscribed before, e.g., push_subscribe('tracker', 1268,
    //{endpoint:"https://fcm.googleapis.com/...", keys:{p256dh:"...", auth:"..."}})
    async push_subscribe(app:string, user:number, subscription:server.subscription):Promise<string>{
        //
        //Check the subscription has what a push needs. Why https: push services
        //are only reached that way, so anything else is not a real subscription
        const endpoint:string = String(subscription?.endpoint ?? '');
        const p256dh:string = String(subscription?.keys?.p256dh ?? '');
        const auth:string = String(subscription?.keys?.auth ?? '');
        if (!endpoint.startsWith('https://') || p256dh === '' || auth === ''){
            throw new Error('The push subscription is incomplete');
        }
        //
        //Make sure the user exists, with a plain message if not. Why: a page may
        //remember a login from a user who is no longer in mutall_users, e.g., a
        //login made on another computer, which the database would only report
        //as a failed foreign key
        const [users] = await server.pool.execute('select user from user where user=?', [Number(user)]);
        if ((users as Array<any>).length === 0){
            throw new Error(`User ${user} is not registered on this server. Please log out, log in again, then try again`);
        }
        //
        //Find the application, e.g., "tracker" is application 23
        const application:number = await this.application_of(app);
        //
        //Insert the subscription, or update it if the device subscribed before.
        //Why one statement: the unique key (application, endpoint) detects it
        await server.pool.execute(
            `insert into push_subscription (user, application, endpoint, p256dh, auth)
             values (?, ?, ?, ?, ?)
             on duplicate key update user=values(user), p256dh=values(p256dh), auth=values(auth)`,
            [Number(user), application, endpoint, p256dh, auth]
        );
        return 'subscribed';
    }
    //
    //Push the payload to every device subscribed to the app, except the sender,
    //and delete the subscriptions the push service reports gone, e.g.,
    //push_send('tracker', {title:'Tracker', body:'Assignments have changed',
    //tag:'tracker_changed', url:'/tracker/v/code/tracker.html'}, endpoint)
    //gives {sent:2, removed:1}
    async push_send(app:string, payload:server.push_payload, except_endpoint?:string):Promise<{sent:number, removed:number}>{
        //
        //Get the app's subscriptions
        const application:number = await this.application_of(app);
        const [rows] = await server.pool.execute(
            'select push_subscription, endpoint, p256dh, auth from push_subscription where application=?',
            [application]
        );
        //
        //Push to each device except the sender. Why the topic: the push service
        //keeps only the latest undelivered push of a topic, so a device that was
        //offline gets one alert, not many
        let sent:number = 0;
        const gone:Array<number> = [];
        for (const row of rows as Array<any>){
            //
            //Skip the device that made the change
            if (row.endpoint === except_endpoint){
                continue;
            }
            //
            //Send, noting the subscriptions that no longer exist (404 or 410),
            //e.g., the user uninstalled the app
            try{
                await webpush.sendNotification(
                    {endpoint:row.endpoint, keys:{p256dh:row.p256dh, auth:row.auth}},
                    JSON.stringify(payload),
                    {TTL:24 * 60 * 60, topic:payload.tag}
                );
                sent++;
            }
            catch(error:any){
                if (error?.statusCode === 404 || error?.statusCode === 410){
                    gone.push(row.push_subscription);
                    console.log(server.time(), `Push ${app}: subscription ${row.push_subscription} is gone (${error.statusCode}), so it is removed`);
                }
                else{
                    console.error(server.time(), `Push to ${row.endpoint} failed:`, error?.message ?? error);
                }
            }
        }
        //
        //Delete the subscriptions that are gone
        for (const id of gone){
            await server.pool.execute('delete from push_subscription where push_subscription=?', [id]);
        }
        //
        //Log the outcome, so that pushes can be traced, e.g., "Push tracker:
        //sent 1, removed 1, skipped the sender"
        const skipped:string = except_endpoint === undefined || except_endpoint === null ? '' : ', skipped the sender';
        console.log(server.time(), `Push ${app}: sent ${sent}, removed ${gone.length}${skipped}`);
        return {sent, removed:gone.length};
    }
    //
    //Return the primary key of the application with the given id, e.g.,
    //"tracker" gives 23
    async application_of(app:string):Promise<number>{
        //
        //Look the application up
        const [rows] = await server.pool.execute('select application from application where id=?', [app]);
        const list:Array<any> = rows as Array<any>;
        //
        //It must exist
        if (list.length === 0){
            throw new Error(`Application '${app}' is not found in mutall_users`);
        }
        return list[0].application;
    }
}
//
//The types used by the server, grouped under its name
export namespace server{
    //
    //The settings in config.json, e.g., {host:"localhost", user:"...",
    //password:"...", database:"mutall_users"}
    export interface settings{
        host:string;
        user:string;
        password:string;
        database:string;
        //
        //MySQL's local socket, used instead of host when given, e.g.,
        //"/var/run/mysqld/mysqld.sock" on the remote server
        socket?:string;
        //
        //The port, if not given by the PORT environment variable, e.g., 3000
        port?:number;
        //
        //The pages allowed to call the server, e.g., ["https://mutall.co.ke"]
        origins?:Array<string>;
        //
        //Who runs the server, sent to the push services, e.g.,
        //"mailto:admin@example.com"
        vapid_subject?:string;
    }
    //
    //The push keys as web-push makes them
    export interface vapid_keys{
        publicKey:string;
        privateKey:string;
    }
    //
    //An app class loaded from a file, with the file version it came from and,
    //if a later version failed to load, that version
    export interface loaded_app{
        mtime:number;
        instance:server;
        failed_mtime?:number;
    }
    //
    //A browser's push subscription, as PushSubscription.toJSON() gives it
    export interface subscription{
        endpoint:string;
        keys:{p256dh:string, auth:string};
    }
    //
    //What a push carries to the service worker, e.g., {title:"Tracker",
    //body:"Assignments have changed", tag:"tracker_changed",
    //url:"/tracker/v/code/tracker.html"}
    export interface push_payload{
        title:string;
        body:string;
        tag:string;
        url:string;
    }
}
//
//Whether this file is the script being run, e.g., true for node server.js, and
//for pm2 start ecosystem.config.cjs. Why pm2's pm_exec_path: under pm2, the
//script run is pm2's own wrapper, so process.argv[1] names the wrapper, and pm2
//gives the real script, e.g., ".../schema/v/server/server.js", in this variable
function is_main(): boolean {
    //
    //The scripts that may be the one being run, e.g., [".../server.js"]
    const scripts: Array<string> = [process.argv[1], process.env.pm_exec_path].filter((script): script is string => script !== undefined);
    //
    //This file is the main one if any of them is this file
    return scripts.some((script: string): boolean => import.meta.url === pathToFileURL(path.resolve(script)).href);
}
//
//Start the server when this file is run, e.g., node server.js, but not when an
//app's server file imports it for the server class
if (is_main()) {
    server.start();
}
