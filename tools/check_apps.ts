//
//Check every app that uses the shared schema library, by type-checking it,
//and report the errors that are new since the recorded baseline. Why: a
//change to schema can silently break another app, e.g., the 19 Nov 2026
//overwrite gave the tracker 39 errors and nobody noticed for days.
//
//Usage, from any folder (Node 22 runs TypeScript directly):
//  node D:/mutall_projects/schema/tools/check_apps.ts            compare
//  node D:/mutall_projects/schema/tools/check_apps.ts --update   re-record
//  node D:/mutall_projects/schema/tools/check_apps.ts tracker    one app
//
//The exit code is 1 if any app has new errors, so a git hook can use it.
import {spawn} from 'node:child_process';
import {readdirSync, existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync} from 'node:fs';
import {cpus, tmpdir} from 'node:os';
//
//The folder holding all the projects, e.g., clinic, tracker and schema
const root:string = 'D:/mutall_projects';
//
//The file where the accepted (old) errors of every app are recorded
const baseline_file:string = `${root}/schema/tools/check_apps_baseline.json`;
//
//Folders that look like apps but are copies, e.g., metavisuo_backup, or
//snapshots, e.g., v_2026_02_06, or are being retired, i.e., outlook (its
//shared parts now live in schema); they are not checked
const skip:RegExp = /(_backup|copy)$|^v_?\d|^outlook$/i;
//
//The errors of each app, by app name, e.g., {outlook:["error TS2688: ..."]}
type error_map = {[app:string]:Array<string>};
//
//The result of checking one app, e.g., {app:'tracker', errors:[], seconds:21,
//no_node:false}. No_node is true if the app had to be checked without the
//node types (see check_app)
type check = {app:string, errors:Array<string>, seconds:number, no_node:boolean};
//
//The error that hides all others when an app lacks @types/node, which it
//inherits from schema's tsconfig, e.g., balansys reports it alone instead of
//its real errors
const missing_node:string = "Cannot find type definition file for 'node'";
//
//The apps that use schema, i.e., the projects with a v/code/tsconfig.json
//whose code imports from ../../../schema/, e.g., ['authoriser', 'clinic']
function find_apps():Array<string>{
    //
    //List the project folders, leaving out copies and snapshots
    const folders:Array<string> = readdirSync(root, {withFileTypes:true})
        .filter(entry=>entry.isDirectory() && !skip.test(entry.name))
        .map(entry=>entry.name);
    //
    //Keep those whose code folder has a tsconfig and imports from schema
    return folders.filter(app=>uses_schema(`${root}/${app}/v/code`)).sort();
}
//
//True if the given code folder has a tsconfig.json and at least one .ts file
//that imports from the shared schema, e.g., "../../../schema/v/zone/zone.js"
function uses_schema(code:string):boolean{
    //
    //Without a tsconfig, the folder cannot be type-checked
    if (!existsSync(`${code}/tsconfig.json`)) return false;
    //
    //Look for an import from schema in any of its TypeScript files
    const files:Array<string> = readdirSync(code).filter(file=>file.endsWith('.ts'));
    return files.some(file=>readFileSync(`${code}/${file}`, 'utf8').includes('../../../schema/'));
}
//
//Type-check one app and return its errors, each without its line and column
//numbers, e.g., "../../../schema/v/tree/tree.ts: error TS2305: Module ...".
//Why no numbers: they shift whenever lines are added above, which would make
//every old error look new
async function check_app(app:string):Promise<check>{
    //
    //Remember when the check started, to report how long it took
    const start:number = Date.now();
    //
    //Type-check the app with its own tsconfig
    const code:string = `${root}/${app}/v/code`;
    let errors:Array<string> = errors_of(await run_tsc(code, 'tsconfig.json'));
    //
    //If the missing node types hid the other errors, check again without them
    const no_node:boolean = errors.some(error=>error.includes(missing_node));
    if (no_node) errors = errors_of(await run_tsc(code, without_node_types(code)));
    //
    return {app, errors, seconds:Math.round((Date.now()-start)/1000), no_node};
}
//
//Run the compiler in the given code folder with the given tsconfig, without
//writing any files, and return its output. Why --no-install: never download
//a compiler; use the one that the builds use
function run_tsc(code:string, config:string):Promise<string>{
    return new Promise(resolve=>{
        const tsc = spawn('npx', ['--no-install', 'tsc', '-p', `"${config}"`, '--noEmit', '--pretty', 'false'],
            {cwd:code, shell:true});
        let output:string = '';
        tsc.stdout.on('data', (chunk:Buffer)=>{output += chunk;});
        tsc.stderr.on('data', (chunk:Buffer)=>{output += chunk;});
        tsc.on('close', ()=>resolve(output));
    });
}
//
//Write a temporary tsconfig that extends the app's own but drops the node
//types, and return its path, e.g., C:/Users/.../Temp/check_apps_x/tsconfig.json.
//It goes in the system's temp folder, never in the app. If the app's config
//names no files, the temporary one includes the app's code folder, since the
//default would be the temp folder itself
function without_node_types(code:string):string{
    //
    //Read the app's config as text, to see if it names its own files
    const original:string = readFileSync(`${code}/tsconfig.json`, 'utf8');
    const names_files:boolean = /"(include|files)"\s*:/.test(original);
    //
    //Compile the temporary config
    const config:object = {
        extends:`${code}/tsconfig.json`,
        compilerOptions:{types:[]},
        ...(names_files ? {} : {include:[`${code}/**/*`], exclude:[`${code}/node_modules`]})
    };
    //
    //Save it in a fresh temp folder, which main() removes at the end
    const folder:string = mkdtempSync(`${tmpdir()}/check_apps_`);
    temp_folders.push(folder);
    writeFileSync(`${folder}/tsconfig.json`, JSON.stringify(config, null, 2));
    return `${folder}/tsconfig.json`;
}
//
//The temporary folders made by without_node_types, to remove at the end
const temp_folders:Array<string> = [];
//
//The error lines of the compiler output, without line and column numbers,
//e.g., "tracker.ts(1,15): error TS2305: x" gives "tracker.ts: error TS2305: x"
function errors_of(output:string):Array<string>{
    return output
        .split(/\r?\n/)
        .filter(line=>/error TS\d+/.test(line))
        .map(line=>line.replace(/\(\d+,\d+\)/, '').trim());
}
//
//Run the given tasks, a few at a time, and return their results in order.
//Why a limit: each compiler run takes a lot of memory, e.g., zone.ts alone
//is 11,000 lines, so running all 27 apps at once would slow the PC down
async function run_limited<t>(tasks:Array<()=>Promise<t>>, limit:number):Promise<Array<t>>{
    //
    //The results, filled in as each task finishes
    const results:Array<t> = [];
    //
    //The index of the next task to start
    let next:number = 0;
    //
    //A worker takes the next task until none are left
    const worker = async():Promise<void>=>{
        while (next < tasks.length){
            const i:number = next++;
            results[i] = await tasks[i]();
        }
    };
    //
    //Start the workers and wait for all of them
    await Promise.all(Array.from({length:Math.min(limit, tasks.length)}, worker));
    return results;
}
//
//The errors of the first list that are not in the second, counting repeats,
//e.g., new_in(['a','a','b'], ['a']) gives ['a','b']
function new_in(current:Array<string>, old:Array<string>):Array<string>{
    //
    //Count the old errors, so that each can match only one current error
    const counts:Map<string, number> = new Map();
    for (const error of old) counts.set(error, (counts.get(error) ?? 0) + 1);
    //
    //Keep the current errors that have no old error left to match
    return current.filter(error=>{
        const n:number = counts.get(error) ?? 0;
        if (n === 0) return true;
        counts.set(error, n - 1);
        return false;
    });
}
//
//Check the apps, then either record their errors as the new baseline or
//report what changed since the baseline was recorded
async function main():Promise<void>{
    //
    //Read the command line: --update re-records; any other words name apps
    const args:Array<string> = process.argv.slice(2);
    const update:boolean = args.includes('--update');
    const named:Array<string> = args.filter(arg=>!arg.startsWith('--'));
    //
    //Decide which apps to check: the named ones, or all that use schema
    const apps:Array<string> = named.length > 0 ? named : find_apps();
    console.log(`Checking ${apps.length} apps: ${apps.join(', ')}\n`);
    //
    //Type-check them, half as many at a time as the PC has cores, at most 4
    const limit:number = Math.max(1, Math.min(4, Math.floor(cpus().length/2)));
    const checks:Array<check> = await run_limited(apps.map(app=>()=>check_app(app)), limit);
    //
    //Remove the temporary configs
    for (const folder of temp_folders) rmSync(folder, {recursive:true, force:true});
    //
    //Read the baseline, if one was recorded before
    const baseline:error_map = existsSync(baseline_file) ? JSON.parse(readFileSync(baseline_file, 'utf8')) : {};
    //
    //Either record the errors as the new baseline...
    if (update){
        for (const c of checks) baseline[c.app] = c.errors;
        writeFileSync(baseline_file, JSON.stringify(baseline, null, 2) + '\n');
        for (const c of checks) console.log(`${c.app.padEnd(16)} ${String(c.errors.length).padStart(4)} errors recorded  (${c.seconds}s)${c.no_node ? '  [checked without node types]' : ''}`);
        console.log(`\nBaseline saved in ${baseline_file}`);
        return;
    }
    //
    //...or compare each app with its baseline and report the differences
    let broken:number = 0;
    for (const c of checks){
        //
        //An app without a baseline is reported as such, with all its errors new
        const old:Array<string>|undefined = baseline[c.app];
        const added:Array<string> = new_in(c.errors, old ?? []);
        const fixed:number = old ? new_in(old, c.errors).length : 0;
        //
        //Summarise the app on one line, e.g., "tracker  OK  (0 errors, 21s)"
        const status:string = added.length > 0 ? `NEW ERRORS: ${added.length}` : 'OK';
        const note:string = (old ? '' : ' [no baseline yet]') + (c.no_node ? ' [checked without node types]' : '');
        const gone:string = fixed > 0 ? `, ${fixed} fixed` : '';
        console.log(`${c.app.padEnd(16)} ${status.padEnd(16)} (${c.errors.length} errors${gone}, ${c.seconds}s)${note}`);
        //
        //List the new errors, at most 10 per app, so the report stays readable
        for (const error of added.slice(0, 10)) console.log(`    ${error}`);
        if (added.length > 10) console.log(`    ... and ${added.length - 10} more`);
        if (added.length > 0) broken++;
    }
    //
    //Conclude, and fail if any app has new errors
    console.log(broken > 0 ? `\n${broken} app(s) have new errors.` : '\nNo new errors in any app.');
    process.exitCode = broken > 0 ? 1 : 0;
}
//
await main();
