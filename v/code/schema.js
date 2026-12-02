//Mechamism for schema to access the mutall library 
import { mutall, mymap } from "../../../schema/v/code/mutall.js";
import * as server from "./server.js";
//
//Re-export mutall error (for backward compatibility)
export { mymap };
//
//Re-export the Node.js root class, which now lives in mutall.ts so that Node
//can load it without the browser code this file imports, e.g., the socket app
//still imports {nodejs} from schema.js
export { nodejs } from "./mutall.js";
//
//The end of time date is the highest valid date that the relational 
//databases can accommodate
export const end_of_time = '9999-12-31';
//
//The name-indexed databases accessible through this schema. This typically
//comprises of the mutall_users database and any other database opened by
//an application.
export const databases = {};
//
//Open a database outside of a view instance.
export async function open_dbase(dbname) {
    //
    //Get the structure of the dbname; this will throw an exception if no such
    //database exist
    const Idbase = await server.exec('database', [dbname], 'export_structure', []);
    //
    //Construct the database; the parent is undefined
    const dbase = new database(Idbase, undefined);
    //
    //Add the database to the global collection
    databases[dbname] = dbase;
    //
    return dbase;
}
// The View class was originally designed as the root of all classes in the 
// Outlook library. This library contained client-side classes that provided 
// services to clients, in contrast to the Schema library, which focused on 
// server-side classes. Over time, the distinction between client-side and 
// server-side has become less significant, leading to the introduction of the 
// Mutall root class to better reflect this change.
export class view extends mutall {
    parent;
    options;
    //
    //Every view has a proxy -- a element that represents the view. The user
    //of this property is responsible for setting it. This is designed to be 
    //compatible with earlier view-derived classes
    proxy__;
    // 
    //This is used for indexing a view object to support implementation of the 
    //static 'current' property, as well as associating this view with a state
    //object in the management of sessions. It is set when this view is 
    //constructed. See onpopstate, where it is critically needed 
    key;
    // 
    //Lookup storage for all views created by this application. This is useful 
    // for retrieving children of a view, even when they are not explicity provided
    static lookup = new Map();
    // 
    //The current active view where the events (on a html page) are wired. E.g.
    //<button onclick=view.current.open_dbase()>Ok</button>
    static current;
    //
    //A view is associated with a win property. Typically it is the current
    //window, when the view is created. This variable is protected so that
    //it accessible only via getters and setters. This is important because
    //other derivatives of this class access the window property in different
    //ways. For instance, a baby page gets its window from its mother
    win__ = window;
    //
    //To support debug operations
    static debug;
    // 
    //These are getter and setter to access the protected win variable. See 
    //documention for propertu win__ above to appreciate the reason for using 
    //of getters and setters in derived classes   
    get win() { return this.win__; }
    set win(win) { this.win__ = win; }
    //
    //The document of a view is that of its the window
    get document() {
        return this.win.document;
    }
    //
    //A database in the mutall hierarchy referenced by one of the view options
    dbase;
    //
    //A database name in the view hierarchy
    dbname;
    //
    //The children nodes of the root document element of this page
    //to support restoring of this page in response to the on pop state event.
    //The ordinary programmer is not expected to interact with this property, 
    //so it is protected
    child_nodes = [];
    //
    //The end of time date is the highest valid date that the relational 
    //databases can accommodate
    static end_of_time = '9999-12-31';
    //
    //Support for data lists, indexed by a column id 
    datalists = new Map();
    //
    constructor(
    //
    //To implement the view has-a hierarchy. It is crucial for users to 
    //supply this data, even when it is undefined -- hence not optional
    parent, 
    //
    //The options for controlling a view
    options) {
        //
        //Initialize the parent evet target
        super();
        this.parent = parent;
        this.options = options;
        // 
        //Register this view identified by the last entry in the lookup table for views.
        // 
        //The view's key is the count of the number of keys in the lookup.
        this.key = view.lookup.size;
        view.lookup.set(this.key, this);
    }
    //
    //Complete the construction of this view, if asynchronous processes are 
    // involved. This default method does nothing. Users override this entry to 
    // implement their own versions
    async initialize() {
    }
    //
    //Returns the current working directory
    get_cwd() {
        //
        //Use the current window location to create a url. This is the location 
        // from where the hml was lauched using a browser
        const url = new URL(window.location.href);
        //
        //Extract the path
        const path = url.pathname;
        //
        //Return path, excluding the last /
        return path.substring(0, path.lastIndexOf('/'));
    }
    //
    //The error reporting for a web application is done by the special class
    //mutall_error class which is a specilaizaton of the Error class
    throw_error(msg, ...extras) {
        throw new mutall_error(msg, extras);
    }
    //
    //Work out the mutall application server's address from the page's own
    //address, e.g., "https://mutall.co.ke/app_server" for a page on
    //mutall.co.ke, and "http://localhost:3000" for one on this PC. Why two
    //forms: an https page may not call a plain http address, so a hosted
    //site's web server (nginx) passes /app_server on to port 3000; a page on
    //this PC, or on a phone on the same Wi-Fi, calls port 3000 directly. Why
    //not "localhost": on a phone, that is the phone itself
    static find_app_server() {
        //
        //A secure page calls the server through its own site, e.g.,
        //"https://mutall.co.ke" gives "https://mutall.co.ke/app_server"
        if (location.protocol === 'https:') {
            return `${location.origin}/app_server`;
        }
        //
        //Otherwise call port 3000 on the page's computer, e.g.,
        //"http://192.168.100.17/rentize/..." gives "http://192.168.100.17:3000"
        return `${location.protocol}//${location.hostname}:3000`;
    }
    //
    //Call a method of an app's class on the mutall application server and
    //return its result, e.g., call_server('rentize', 'sms_status', [12])
    //gives {id: 12, state: 'Delivered', ...}. Why a helper: every call is a
    //POST of the method's arguments, {margs}, that replies {ok, result}, as
    //with the PHP index.php; a failure throws the server's message. Why a
    //plain Error, not mutall_error: mutall_error alerts the user as it is
    //made, and the caller decides that, e.g., tracker only logs a failed
    //alert to the others, and Rentize shows its own message
    async call_server(app, method, margs) {
        //
        //Post the arguments to /<app>/<method>, e.g., /rentize/read
        const response = await fetch(`${view.find_app_server()}/${app}/${method}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ margs })
        });
        //
        //Read the reply. Why check the type first: a server that refuses the
        //request outright, e.g., a body over its size limit, answers with an
        //html page, not {ok, result}
        const type = response.headers.get('content-type') ?? '';
        if (!type.includes('application/json')) {
            throw new Error(`The application server refused ${app}/${method} (${response.status} ${response.statusText}).`);
        }
        const output = await response.json();
        //
        //Return the result, or throw the server's error, e.g., "Read a
        //statement first."
        if (!output.ok) {
            throw new Error(String(output.result));
        }
        return output.result;
    }
    //
    //Compares 2 aliases for equality
    //Two aliases are equal if their json string representations are equal
    static alias_are_equal(a, b) {
        return JSON.stringify(a) === JSON.stringify(b);
    }
    //
    //Type guard for testing the input as a basic value
    static is_basic_value(value) {
        //
        //Testing for a basic value
        const test = value === null
            || typeof value === 'string'
            || typeof value === 'number'
            || typeof value === 'boolean';
        return test;
    }
    //
    //The parents hierarchy for driving collection of available options. The only 
    // known case where a view has more than 1 parent is the grid cell. Note
    //the difference between parent and parents hierarchy
    get guardians() {
        //
        //If this view has no parent, then it has no guardians
        if (!this.parent)
            return [];
        //
        //By default, the parent is the only guarduan; under the cell circumstance
        //there can be 2 -- a horizontal and vertical guardian
        return [this.parent];
    }
    //
    //Tells us if this view is hidden or not, depending on whether the
    //hidden option is available (in the view hierarchy) or not. Tabulators 
    //overide this method to implement hidding by considering options in ticks and axes
    get hidden() {
        //
        //Get the hidden option
        const hidden = this.search_option('hidden');
        //
        //By default a view is visible, i.e., not hidden
        if (hidden === undefined)
            return false;
        //
        //Otherwise the user desired hidden status 
        return hidden;
    }
    //Retrieving the root view. It is the one that has no parent
    search_root_view() {
        //
        //This is the root view if it has no parent
        if (!this.parent)
            return this;
        //
        //The parent exist. Continue the search from there.
        return this.parent.search_root_view();
    }
    //Create a new element from  the given tagname and attributes 
    //we assume that the element has no children in this version.
    create_element(
    //
    //The element's tag name
    tagname, 
    //
    //The parent of the element to be created.
    anchor, 
    //
    //The attributes of the element
    attributes) {
        //
        //Create the element holder based on the td's owner document
        const element = this.document.createElement(tagname);
        //
        //Attach this element to the anchor, if the anchor is defined 
        if (anchor !== undefined)
            anchor.appendChild(element);
        //
        //Loop through all the keys to add the atributes, if they are defoned
        if (attributes !== undefined)
            for (let key in attributes) {
                const value = attributes[key];
                // 
                // JSX does not allow class as a valid name
                if (key === "className") {
                    // 
                    //Take care of multiple class values
                    const classes = value.split(" ");
                    classes.forEach(c => element.classList.add(c));
                }
                else if (key === "textContent") {
                    element.textContent = value;
                }
                else if (key.startsWith("on") && typeof attributes[key] === "function") {
                    element.addEventListener(key.substring(2), value);
                }
                else {
                    // <input disable />      { disable: true }
                    if (typeof value === "boolean" && value) {
                        element.setAttribute(key, "");
                    }
                    else {
                        //
                        // <input type="text" />  { type: "text"}
                        element.setAttribute(key, value);
                    }
                }
            }
        //
        //Rteurn the element
        return element;
    }
    //
    //Return the identified element, if it exists. If it does not, then throw an
    //exception 
    get_element(id) {
        //
        //Get the identified element from the current browser context.
        const element = this.document.getElementById(id);
        //
        //Check the element for a null value
        if (element === null)
            throw new mutall_error(`The element identified by #${id} not found`);
        //
        //Return (found) the element       
        return element;
    }
    //To capitalize the first letter of a word
    capitalize_first_letter(word) {
        //
        // Check if the input is not empty
        if (word.length === 0)
            return '';
        //  
        // Capitalize the first letter and concatenate with the rest of the word
        return word.charAt(0).toUpperCase() + word.slice(1);
    }
    //Returns the proxy element of this view.  proxy is definitely available for
    //all ios, but it may not be available to others. Proxy is a general element
    //so that we can take care of both html and svg elements
    get proxy() {
        //
        //Its a loud error if you try to get a proxy that is not set 
        if (!this.proxy__)
            throw new mutall_error(`Proxy of view not set`, this);
        return this.proxy__;
    }
    //Set the proxy element
    set proxy(e) {
        this.proxy__ = e;
    }
    //
    //Search and return the the only element selected by the gigen css
    //css selector; it is an error if more than 1 or none is found.
    query_selector(css) {
        //
        //Get the identified element from the current browser context.
        const elements = Array.from(this.document.querySelectorAll(css));
        //
        //If there is more than one element, warn the user
        if (elements.length > 1)
            throw new mutall_error(`There are ${elements.length} elements selected by ${css}`);
        //
        //Check the elements is empty
        if (elements.length === 0)
            throw new mutall_error(`The element with selector ${css} not found`);
        //
        //Return (the only found) the )HML) element       
        return elements[0];
    }
    //Returns todays date in the yyyy-mm-dd format suitable for feeding to mySQL
    //database, as well as to the value of a date input (without the time component)
    get_todays_date() {
        //
        // Create a new Date object for today's date
        const today = new Date();
        //
        //Standardise and todays date
        const formatted_date = this.standardise_date(today);
        //
        //Return the mysql standardised date
        return formatted_date;
    }
    //Use the Luxon library to return the date and time for now() formated in 
    //the way  MYsql expects it. 
    now() {
        //
        //Discontinue the lusxon library
        //return luxon.DateTime.now().toFormat('YYYY-MM-DD hh:mm:ss');
        //
        //se the alternative method to get a mysql-compatible date string for 
        //now();
        return this.standardise_date(new Date());
    }
    //
    //This is a general procedure for standardising conversion of dates to mySQL
    //compatible string format. I still have a problem importing from a node_modules
    //library that is not in my current folder. Js won't understand 
    //import * as y from "x" 
    //when the node_modules are in a different folder from the code. It only understands
    //paths of the form: "./x.js" "../x.js", "/a/b/c/x.js". Perhaps its time to
    //learn how to use webpack. For now, use the native Js method of converting the
    //date to a ISOstring, then replacing the T with a space and Z with nothing
    standardise_date(date) {
        //
        //Discontinue using the lucon libray
        //return luxon.DateTime.fromJSDate(date).toFormat('YYYY-MM-DD hh:mm:ss');
        //
        //Use the given date to bject and ...
        const str = date
            //
            //Convert the date ISO string, e.g., "2023-01-27T00:12:00.0000Z"
            .toISOString()
            //
            //Use the T to split the string into date and time components
            .split("T")
        //
        //Pick the date part
        [0];
        //
        //Return the result as, e.g. "2023-01-27"
        return str;
    }
    //
    //Given a fully qualified column name such as balansys.business.name:consumer
    //return a database column instance
    get_metadata_col(
    //
    //The original rich field name that has all the column components including
    // an alias for the entity, e.g., mutall_users.user.name:1
    fqname, 
    //
    //The table name, if available, that is associated with some metadata. It
    //is used as the default ename if the ename is not explicitly speciied in
    //the fname. Note that this name may be either a view or a table name 
    tname) {
        //
        //Separate the fully qualified column name alias from its alias name to 
        //get 2 components, e.g., mutall_users.user.name, 1
        const [fqcname, alias_name] = fqname.split(":");
        //
        //Compile the alias. If the alias name is defined, return an alias of 
        //one element; otherwise return an empty list
        const alias = alias_name ? [alias_name] : [];
        //
        //Convert the fully qualified column name to its dabase, entity and column
        //name parts, e.g., mutall_users.user.name => mutall_users, user, name
        //
        //Use the dot to split the field name into parts
        const parts = fqcname.split('.');
        //
        //Define the names of the 3 parts
        //
        //The database name
        let dbname;
        //
        //The entity name, taking care of a null tname from column metadata
        let ename;
        //
        //The column name
        let cname;
        //
        //The number of parts in the field name determines the resulting column. 
        switch (parts.length) {
            //
            //If only the one component is provided, it must be a `cname`. Use the 
            // give `tname` and the default database to resolve the ename database
            // component
            case 1:
                //
                //The only available part is a column name 
                cname = parts[0];
                //
                //The entity name must be the same as the given tname. If the 
                // tname is undefined, then assume cname is a primary key, in which
                //case it is the same as the cname
                ename = tname ?? cname;
                break;
            //
            //If the entity and column names are provided, then use the default its an error if 
            //they don't point to a valid column (of the default database)
            case 2:
                //
                //Set the available entity and column names
                ename = parts[0];
                cname = parts[1];
                break;
            //
            //When all the parts of a label are defined, then they must all be 
            //valid     
            case 3:
                //Set the name components
                dbname = parts[0];
                ename = parts[1];
                cname = parts[2];
                break;
            default:
                //
                //Its an error if the assumption about the structure of a field
                //name being e.g., dbname.ename.cname:1, is not valid, i.e., it
                //does not have at most 3 parts
                throw new mutall_error(`Invalid field name '${fqname}'. It has '${parts.length}' parts, which is 1, 2, or 3 parts`);
        }
        //
        //If the column name cannot be undefined at this level, then something is
        //not right.
        if (!cname)
            throw new mutall_error(`Unable to extract a column name from the fully qualified name ${fqname}`);
        //
        //If the entity is undefined, then the colum cannot be defined
        if (!ename)
            return [undefined, alias];
        //
        //Get the named database; it must exist
        const dbase = this.get_dbase(dbname);
        //
        //Get the named entity from the database
        const entity = dbase.entities?.[ename];
        //
        //If the entity is not defined, then the column cannot be defined.
        //Perhaps ename is a view, rather than a table
        if (!entity)
            return [undefined, []];
        //
        //Retrieve the named column; it may be undefined, implying that it is a
        //read only field
        const col = entity.columns?.[cname];
        // 
        //Return the desired result
        return [col, alias];
    }
    //
    // Resolves and returns the target database. If no name is specified, the method 
    // searches the view hierarchy for the nearest database, prioritizing:
    // 
    // 1. A database matching the closest `dbname`.
    // 2. The nearest available database in the hierarchy.
    //
    // Assumes all referenced databases are pre-opened. Failure to meet this 
    // requirement results in an error. To ensure consistency, the `mutall_users` 
    // database (if present) should be opened during `schema.ts`, i.e., this file 
    // loading, as it may be referenced indirectly via user-linked databases.
    get_dbase(dbname) {
        //
        //If a specified database name is provided, then search it in among the
        // opened databases
        if (dbname) {
            //
            //Look up the base in the opened pool of databases
            const dbase = databases[dbname];
            //
            //Its an error if the datanas is ot opned
            if (!dbase)
                throw new mutall_error(`Database ${dbname} is not opened`);
            //
            return dbase;
        }
        //
        //Search for a database in the view hierarchy
        //
        //Get a the nearest dabase name
        const dbname2 = this.search_option('dbname');
        //
        //If found, open it
        if (dbname2)
            return this.get_dbase(dbname2);
        //
        //Get nearest database name specified as a user option. Use the view 
        // hierarchy to search for an available database
        const dbase2 = this.search_dbase();
        //
        //Return the database if found
        if (dbase2)
            return dbase2;
        //
        //Unable to find an opened datanase
        throw new mutall_error(`Unable to find any database in the view hierarchy`);
    }
    //Search the view hierarchy for an available database
    search_dbase() {
        //
        //If a database is available at this level, return it
        if (this.dbase)
            return this.dbase;
        //
        //Use the parent of this view to repeat this search
        if (this.parent)
            return this.parent.search_dbase();
        //
        return undefined;
    }
    //
    //Returns the named database if it exists; if it does not, create one and return it
    async open_dbase(dbname) {
        //
        //Define the desired database
        let dbase;
        //
        //If the database is in the global collection, return it
        if (dbase = databases[dbname])
            return dbase;
        //
        //Otherwise construct one from first principles
        //
        //Get the structure of the dbname; this will throw an exception if no such
        //database exist
        const Idbase = await this.exec_php('database', [dbname], 'export_structure', []);
        //
        //Construct the database
        dbase = new database(Idbase, this);
        //
        //Add the database to the global collection
        databases[dbname] = dbase;
        //
        return dbase;
    }
    //Returns the column that matches the specified entity, database, 
    // and column names. The async design allows the method to open or construct the 
    // target database if it is not already available.
    async get_column(ename, cname, dbname) {
        //
        //Define the database to use. If the dbname is provided... 
        const dbase = dbname
            //
            //..then use it...
            ? await this.open_dbase(dbname)
            //
            //...otherwise, then search the database in the view hierarchy
            : this.get_dbase();
        //
        //Get the entity name; prepare for failure
        const column = dbase.entities[ename]?.columns?.[cname];
        //
        //Its an error if the attribute is not defined
        if (!column)
            throw new mutall_error(`Column '${ename}.${cname}' not found in database '${dbase.name}'`);
        //
        return column;
    }
    // 
    //
    //Report the errors at the appropriate place in teh current form
    report_error(id, msg) {
        //
        //Use the given id to get the general data field area where to report. 
        //It must be available
        const element = this.get_element(id);
        //
        //Get the  specific element where to report
        const report = element.querySelector('.error');
        //
        //If there is no place to report, then this is a badly designed form; alert the user
        if (report === null)
            throw new mutall_error(`No element for reporting errors for field '${id}'`);
        //
        //Now report the error message
        report.textContent = msg;
    }
    //Read the contents of the file at the given path. We assume that the path 
    //is to a file that may be specified in 3 ways:-
    //1. Absolutely absolute, e.g., d:/mutall_projects/samples/test.php
    //2. Relatively absolute, e.g., /sample/test.php
    //3. Relative, e.g., test.php
    //In case 2, the document root directory, d:/mutall_projects, is added  
    // to complete the path
    //In case 3, the current working directory is added to complete tha path 
    async get_file_contents(path) {
        //
        //The path is a file
        const is_file = true;
        //
        //Get the sql statement
        const sql = await this.exec_php(
        //
        //The php class 
        'path', 
        //
        //The constructor arguments for the php class
        [path, is_file], 
        //
        //The method to execute on the class
        'get_file_contents', 
        //
        //There are no arguments to getting file contents 
        []);
        //
        return sql;
    }
    //
    //Search for an option in this view area as well as in areas resulting 
    // from expanding the ticks and cells options
    search_option(key) {
        //
        //From the available options of this view, find the one that matches
        //the given key
        const option = this.available_options.find(option => option.key === key);
        //
        //If the search failed, return an undefined result
        if (!option)
            return undefined;
        //
        //Get the option's value
        const value = option.value;
        //
        //Return the option's value (casted into the expected return type)
        return value;
    }
    //
    //Get the element where the this view is to be anchored
    get anchor() {
        //
        //Serach for the anchor specification option
        const anchor = this.search_option('anchor');
        //
        //Use the document body if there is no user preferred anchoring element 
        if (!anchor)
            return this.document.body;
        //
        //If the anchor is an element, then retrn it
        if (anchor instanceof HTMLElement)
            return anchor;
        //
        //The anchor is a css string: query the document
        const element = this.document.querySelector(anchor);
        //
        //The element must be a valid
        if (element)
            return element;
        //
        throw new mutall_error(`No element found with css '${anchor}'`);
    }
    //
    //Get the available options from the complete parents hierarchy, for 
    // debugging and other purposes, e.g., collecting labels for cells from the 
    // tree hierarchy
    get available_options() {
        //
        //Use the guardian hierarchy to collect this, immediate and ancestral
        // views of this view
        const views = this.collect_guardian_views();
        //
        //Extract view options from these guardians
        const view_options = this.extract_options(views);
        //
        //Split the view options into the simpler versions
        const options = this.split_options(view_options);
        //
        //Simplify options
        const simple_options = this.simplify_options(options);
        //
        //Return the simple options
        return simple_options;
    }
    //
    //Extract options from the given views, discarding noises
    extract_options(sources) {
        //
        //Start with an empty result
        const result = [];
        //
        for (const source of sources) {
            //
            //Skip the source if it has no options
            if (!source.options)
                continue;
            //
            //Collect the options 
            result.push([source, source.options]);
        }
        //
        //Return the result
        return result;
    }
    //Split the view options into the simpler into key/value pairs
    split_options(view_options) {
        //
        //Start with an empty list of options
        const split_options = [];
        //
        //For each view option...
        for (const [source, view_option] of view_options) {
            //
            //Split the view option into keys and value entries
            for (const [key, value] of Object.entries(view_option)) {
                //
                //Discard the option if the value is undefined
                if (value === undefined)
                    continue;
                //
                //Collect the splitted option
                split_options.push({ key, value, source });
            }
        }
        //
        //Return the split options
        return split_options;
    }
    //Simplify complex options
    simplify_options(options_in) {
        //
        //Start with an empty list of options
        const options_out = [];
        //
        //Foreach potentially complex option
        for (const option of options_in) {
            //
            //Simplify the complex ones
            const simple_options = this.simplify_option(option);
            //
            //Save the simpler cases
            options_out.push(...simple_options);
        }
        //
        //Returm the simplified vetsion
        return options_out;
    }
    //
    // Convert complex options into their fundamental components.  
    // For example, ticks, axes, and cells should resolve to the basic options  
    // associated with their respective components.  
    // By default, this method returns the sinput as the output. However,  
    // it plays a crucial role in cases like cells, where multiple options  
    // correspond to different tabulators.  
    simplify_option(option) {
        //
        //By default return the same basic option as the input 
        return [option];
    }
    //Collect views in the guardian hierarchy, including this view
    collect_guardian_views() {
        //
        //Get the guardians of this view
        const guardians = this.guardians;
        //
        //Start with an empty list of ancestors
        const ancestors = [];
        //
        //For each guardian... 
        for (const guardian of guardians) {
            //
            //...collect the guardian's views and those of her ancestors
            const views = guardian.collect_guardian_views();
            //
            //Save them as the ancestors of this view
            ancestors.push(...views);
        }
        //
        //Assemble all the views gathered so far, starting with this one
        const result = [this, ...ancestors];
        //
        //Return the result
        return result;
    }
}
//
//Schema is the root class of objects derived from a database's information 
//schema. These are examples of such objects:-a database, an entitiy/table, an 
//index, a column, etc.. Its main functions are:-
//--to implement a common mechanism for handling errors arising from both the 
// PHP and TS namespaces
//--to act as a home for schema-related static methods that can be accessed 
//globally
//Schema is a view; this feature allows us to represent objects visually, e.g., 
// the metavisuo application
export class schema extends view {
    static_data;
    //
    //Tracking/Handling errors generated from both the server (in PHP) and client 
    //(Javascricpt) side of a mutall_data application
    errors;
    //
    //Define a globally accessible application url for supporting the working of
    //PHP class autoloaders. The url enables us to identify the starting folder 
    //for searching for PHP classes. Who sets it?
    static app_url;
    //
    //A private svg element that is used to support the svg getter
    __svg;
    //
    //That is the purposes of the
    //parent property. The To create a schema we require a unique identification also called a partial 
    //name described above. The default is no name
    constructor(
    //
    //The data imported from the server side (typically in PHP) needed for
    //construction a schema object. It holds the errors emanating from the 
    //PHP side
    static_data, 
    //
    //Schema elemets are chain in a has-a hierarchy. Currently database is 
    //at the root of such a hierarchy. In future, server will be the root.
    //What is the purpose of the hierarchy? 
    parent, options) {
        //
        //Initialize the view system
        super(parent, options);
        this.static_data = static_data;
        //
        //Offload all the properties in the given static structure. You may need 
        //to re-declare the important properties so that typescript can see them
        Object.assign(this, static_data);
        //
        //Convert php errors to javascript-comptible versions, if the static 
        //data is valid
        this.errors = static_data ? this.activate_errors(static_data.errors) : [];
    }
    //Activate errors using the static version, if it exist. This converts php 
    //to javascript-comptible version
    activate_errors(errors) {
        //
        //Convert a php error to myerror versions
        return errors.map(error => ({
            message: error._message,
            stack: error._stack
        }));
    }
}
//Is a mutall object that models a database class. Its key feature is the 
//collection of entities.
export class database extends schema {
    static_dbase;
    //
    //A collection of entities/tables for this database indexed by their names
    entities;
    //
    //Construct the database from the given static database structure imported
    //from PHP
    constructor(
    //
    //The static dbase that is used to create this database is derived from php
    //version. It is important when we need to extend a database 
    static_dbase, 
    //
    parent, options) {
        //
        //For his version, a database has no parent. In the next version, the
        //parent of a database will be a server.
        super(static_dbase, parent, options);
        this.static_dbase = static_dbase;
        //
        //Activate the entities, resulting in the collection of schema entities
        //indxed by entity name 
        this.entities = this.activate_entities();
        //
        //Register the database to global collection of databases
        databases[this.name] = this;
    }
    //
    //Activate the static collection of entities to active versions
    activate_entities() {
        //
        //start with an empty object
        const entities = {};
        //
        //Loop through all the static entities and activate each one of them 
        for (let ename in this.static_dbase.entities) {
            //
            //Create the active entity, passing this database as the parent
            const active_entity = new entity(this, ename);
            //
            //Replace the static with the active entity
            entities[ename] = active_entity;
        }
        //
        //Return the entities of this database
        return entities;
    }
    //
    //Returns the entity if is found; otherwise it throws an exception
    get_entity(ename) {
        //
        //Try to get the named entuty -- without crashing
        const entity = this.entities?.[ename];
        //
        //Take care of the undefined situations by throwing an exception
        //if the entity was not found
        if (!entity)
            throw new mutall_error(`Entity ${ename} is not found in database '${this.name}'`);
        //
        return entity;
    }
    // 
    //Retrive the user roles from this database. 
    //A role is an entity that has a foreign key that references the 
    //user table in mutall users database.
    //The key and value properties in the returned array represent the 
    //short and long version name of the roles.
    get_roles() {
        //
        //Get the list of entities that are in this database
        const list = Object.values(this.entities);
        //
        //Select from the list only those entities that refer to a user.
        const interest = list.filter(Entity => {
            //
            //Loop throuh all the columns of the entity, to see if there is any
            //that links the entity to the user. NB: Entity (in Pascal case) is 
            //a variable while entity (in Snake case) is a class name
            for (let cname in Entity.columns) {
                //
                //Get the named column 
                const col = Entity.columns[cname];
                //
                //Skip this column if it is not a foreign key
                if (!(col instanceof foreign))
                    continue;
                //
                //The foreign key column must reference the user table in the 
                //user database; otherwise skip it. NB. This comparsion below
                //does not give the same result as col.ref === entity.user. Even
                //the loose compasrison col.ref==entity.user does not give the
                //the expected results. Hence thos lonegr version
                if (col.ref.dbname !== entity.user.dbname)
                    continue;
                if (col.ref.ename !== entity.user.ename)
                    continue;
                //
                //The parent entity must be be serving the role function. D no more
                return true;
            }
            //
            //The entity cannot be a role one
            return false;
        });
        //
        //Map the entities of interest into outlook choices pairs.
        const roles = interest.map(entity => {
            //
            //Get teh name element
            const name = entity.name;
            //
            //Return the complete role structure
            return { name, value: name };
        });
        return roles;
    }
}
//An entity is a mutall object that models the table of a relational database
export class entity extends schema {
    dbase;
    //
    //Every entity has a collection of column immplemented as maps to ensure type integrity
    //since js does not support the indexed arrays and yet columns are identified using their 
    //names.
    //This property is optional because some of the entities eg view i.e selectors do not have 
    //columns in their construction  
    columns;
    // 
    //The long version of a name that is set from this entity's comment 
    title;
    //
    //Define the identification index fields in terms of column objects. This
    //cannot be done at construction time (because the order of building 
    //database entities is not guranteed to follow dependency). Hence its 
    //optional
    ids_;
    //
    //An estimate of the number of rows in this table
    rows;
    //
    //A reference to the user database (that is shared by all databases in this 
    //server)
    static user = { dbname: 'mutall_users', ename: 'user' };
    //
    //Store the static/inert version of this entity here
    //public static_entity:Ientity;
    //
    //Construct an entity using:-
    //a) the database to be its parent through a has-a relationship
    //b) the name of the entity in the database
    constructor(
    //
    //The parent of this entity which is the database establishing the reverse 
    //connection from the entity to its parent. it is protected to allow this 
    //entity to be json encoded. Find out if this makes any diference in js 
    //The datatype of this parent is a database since an entity can only have 
    //a database origin
    dbase, 
    //
    //The name of the entity
    name) {
        //Initialize the parent so thate we can access 'this' object
        super(dbase.static_dbase.entities[name], dbase);
        this.dbase = dbase;
        //
        //Use the static column data to activate them to javascript column objects
        this.columns = this.activate_columns();
    }
    //
    //An entoty is described as abstrac if it has no attributes
    get is_abstract() {
        //
        //Collect the columns of this entity
        const cols = Object.values(this.columns);
        //
        //Select attributes only
        const attributes = cols.filter(col => col instanceof attribute);
        //
        //This is an abstract entoty if it has no attributes
        return attributes.length === 0;
    }
    //
    //Pointers of this entity are forein key fields that reference this entity
    pointers__;
    get pointers() {
        //
        //If the pointers are initialized, return the result...
        if (this.pointers__)
            return this.pointers__;
        //
        //otherwise initialize the pointers
        this.pointers__ = [...this.collect_pointers()];
        //
        //Return the initialized pointers
        return this.pointers__;
    }
    //Activate the columns of this entity where the filds are treated just like 
    //attributes for display
    activate_columns() {
        //
        //Begin with an empty object collection
        let columns = {};
        //
        //Loop through all the static columns and activate each of them
        for (let cname in this.static_data.columns) {
            //
            //Get the static column
            let static_column = this.static_data.columns[cname];
            //
            switch (static_column.class_name) {
                //
                case "primary":
                    columns[cname] = new primary(this, static_column);
                    break;
                case "attribute":
                    columns[cname] = new attribute(this, static_column);
                    break;
                case "foreign":
                    columns[cname] = new foreign(this, static_column);
                    break;
                default:
                    throw new mutall_error(`Unknown column type 
                    '${static_column.class_name}' for ${this.name}.${cname}`);
            }
        }
        return columns;
    }
    //
    //Returns the structural columns of this entity. A structural column is one
    // which... 
    get_structural_cols() {
        //
        const cols = Object.values(this.columns).filter(col => 
        //
        //...is either mandatory or is used used an identifier
        (col.is_nullable === 'NO' || col.is_id())
            //
            //...and is not primary
            && (!(col instanceof primary)));
        return cols;
    }
    //Returns the named column of this entity; otherwise it cratches
    get_col(cname) {
        //
        //Retrieve the named column
        const col = this.columns?.[cname];
        //
        //Report eror if column not found
        if (!col)
            throw new mutall_error(`Column '${cname}' is not found in entoty '${this.name}'`);
        //
        return col;
    }
    //Defines the identification columns for this entity as an array of columns this 
    //process can not be done durring the creation of the entity since we are not sure 
    //about the if thses column are set. hence this function is a getter  
    get ids() {
        //
        //Return a copy if the ides are already avaible
        if (this.ids_ !== undefined)
            return this.ids_;
        //
        //Define ids from first principles
        //
        //Use the first index of this entity. The static index imported from 
        //the server has the following format:-
        //{ixname1:[fname1, ...], ixname1:[....], ...} 
        //We cont know the name of the first index, so we cannot access directly
        //Convert the indices to an array, ignoring the keys as index name is 
        //not important; then pick the first set of index fields
        if (this.indices === undefined) {
            return undefined;
        }
        //
        //Take the first index by position. Why not this.indices[0]: the server
        //sends the indices keyed by name, e.g., {id:['patient', 'date']}, so
        //[0] was always undefined and every canvas page failed to open
        const fnames = Object.values(this.indices)[0];
        //
        //If there are no indexes save the ids to null and return the null
        if (fnames === undefined || fnames.length === 0) {
            return undefined;
        }
        //
        //Activate these indexes to those from the static object structure to the 
        //id datatype that is required in javascript 
        // 
        //begin with an empty array
        let ids = [];
        // 
        //
        fnames.forEach(name => {
            //
            //Get the column of this index
            const col = this.columns[name];
            if (col === undefined) { }
            else {
                ids.push(col);
            }
        });
        return ids;
    }
    //Returns the relational dependency of this entity based on foreign keys
    get dependency() {
        //
        //Test if we already know the dependency. If we do just return it...
        if (this.depth !== undefined)
            return this.depth;
        //
        //only continue if there are no errors 
        if (this.errors.length > 0) {
            return undefined;
        }
        //...otherwise calculate it from 1st principles.
        //
        //Destructure the identification indices. They have the following format:-
        //[{[xname]:[...ixcnames]}, ...]
        //Get the foreign key column names used for identification.
        //
        //we can not get the ddependecy of an entity if the entity has no ids 
        if (this.ids === undefined) {
            return undefined;
        }
        //
        //filter the id columns that are foreigners
        let columns = [];
        this.ids.forEach(col => { if (col instanceof foreign) {
            columns.push(col);
        } });
        //
        //Test if there are no foreign key columns, return 0.
        if (columns.length === 0) {
            return 0;
        }
        else {
            //Map cname's entity with its dependency. 
            const dependencies = columns.map(column => {
                //
                //Get the referenced entity name
                const ename = column.ref.ename;
                //
                //Get the actual entity
                const entity = this.dbase.get_entity(ename);
                //
                //Get the referenced entity's dependency.
                return entity.dependency;
            });
            //
            //remove the nulls
            const valids = dependencies.filter(dep => { return dep !== null; });
            //
            //Get the foreign key entity with the maximum dependency, x.
            const max_dependency = Math.max(...valids);
            //
            //Set the dependency
            this.depth = max_dependency;
        }
        //
        //The dependency to return is x+1
        return this.depth;
    }
    //The toString() method of an entity returnsthe fully spcified, fully quoted name, fit
    //for partcipatin in an sql. E.g., `mutall_users`.`intern`
    toString() {
        return '`' + this.dbase.name + '`' + "." + '`' + this.name + '`';
    }
    //Collect pointers to this entity from all the available databases
    *collect_pointers() {
        //
        //For each registered database....
        for (const dbname in databases) {
            //
            //Get the named database
            const dbase = databases[dbname];
            //
            //Loop through all the entity (names) of the database
            for (const ename in dbase.entities) {
                //
                //Loop through all the columns of entity
                for (const cname in dbase.entities[ename].columns) {
                    //
                    //Get the named column
                    const col = dbase.entities[ename].columns[cname];
                    //
                    //Only foreign keys are considered
                    if (!(col instanceof foreign))
                        continue;
                    //
                    //The column's reference must match the given subject
                    if (col.ref.dbname !== this.dbase.name)
                        continue;
                    if (col.ref.ename !== this.name)
                        continue;
                    //
                    //Collect this column
                    yield col;
                }
            }
        }
    }
}
//Modelling the column of a table. This is an abstract class, so that all columns
//must be explicily defined: primary, attrobute and foreign. Is pointer a column?
//This class is the home of all metadata for a column read-off the information
//schema 
export class column extends schema {
    entity;
    //
    //Boolean that tests if this column is primary 
    is_primary;
    // 
    //This is the descriptive name of this column 
    //derived from the comment 
    title;
    //
    //The construction details of the column includes the following
    //That are derived from the information schema  and assigned 
    //to this column;- 
    //
    //Metadata container for this column is stored as a structure (i.e., it
    //is not offloaded) since we require to access it in its original form
    comment;
    //
    //The database default value for this column 
    default;
    //
    //The acceptable datatype for this column e.g the text, number, autonumber etc 
    data_type;
    //
    //Determines if this column is optional or not.  if nullable, i.e., optional 
    //the value is "YES"; if mandatory, i.e., not nullable, the value is 
    //"NO"
    is_nullable;
    // 
    //The maximum character length
    length;
    //
    //The column type holds data that is important for extracting the choices
    //of an enumerated type
    type;
    // 
    //The following properties are assigned from the comments  field;
    // 
    //This property is assigned for read only columns 
    read_only;
    //
    //These are the multiple choice options as an array of key value 
    //pairs. 
    select;
    //
    //The value of a column 
    value;
    //
    ordinal_position;
    //
    //The class constructor that has entity parent and the json data input 
    //needed for defining it. Typically this will have come from a server.
    constructor(entity, static_column) {
        //
        //Initialize the parent so that we can access 'this' object
        super(static_column, entity);
        this.entity = entity;
        //
        //Primary keys are special; we neeed to identify them. By default a column
        //is not a primary key
        this.is_primary = false;
        //
        //This part was originally written using the Object.asign() method which
        //did not work at the schema level
        //Object.assign(this, static_column);
        this.title = static_column.title;
        this.comment = static_column.comment;
        this.default = static_column.default;
        this.is_nullable = static_column.is_nullable;
        this.data_type = static_column.data_type;
        this.length = static_column.length;
        this.type = static_column.type;
        this.ordinal_position = static_column.ordinal_position;
    }
    //A unique name formed by concatennating the database, entity and column names
    //aeparetd with an underbar to for a unique name used for e.g., identifying 
    //data lists
    get id() {
        return `${this.entity.dbase.name}_${this.entity.name}_${this.name}`;
    }
    //Returns true if this column is used by any identification index; 
    //otherwise it returns false. Identification columns are part of what is
    //known as structural columns. This is important for he questinnaire system.
    is_id() {
        //
        //Get the indices of the parent entity 
        const indices = this.entity.indices;
        //
        //Test if this column is used as an index. 
        for (const name in indices) {
            //
            //Get the named index
            const cnames = indices[name];
            //
            //An index consists of column names; test if the name of this column
            //is included. If its , then this colum is used for identification. 
            if (cnames.includes(this.name))
                return true;
        }
        //This column is not used for identification
        return false;
    }
    //
    //The string version of a column is used for supporting sql expressions
    toString() {
        //
        //Database name quoted with backticks
        const dbname = '`' + this.entity.dbase.name + '`';
        //
        //Backtik quoted entity name
        const ename = '`' + this.entity.name + '`';
        //
        //The backkicked column name;
        const cname = '`' + this.name + '`';
        //
        //The complete column name
        return `${dbname}.${ename}.${cname}`;
    }
    //
    //The alias string version of a column is used for supporting sql expressions
    //e.g., business.name as `business.name`
    get alias() {
        return `\`${this.entity.name}.${this.name}\``;
    }
    //
    //Returns a string expression fit for use in the field list of an sql 
    // statement, e.g., tracker.intern.name as 'intern.name'
    get clause() {
        return `${this} as ${this.alias} `;
    }
    //
    //The expresion of a field is the same as the strng version
    get exp() {
        return this.toString();
    }
}
//Modelling the non user-inputable primary key field
export class primary extends column {
    //
    //The class contructor must contain the name, the parent entity and the
    // data (json) input 
    constructor(parent, data) {
        //
        //The parent colum constructor
        super(parent, data);
        //
        //This is a primary key; we need to specially identify it. Why cannot
        //instanceof do?
        this.is_primary = true;
    }
}
//Modellig foreign key field as an inputabble column.
export class foreign extends column {
    //
    //The reference that shows the relation data of the foreign key. It comprises
    //of the referenced database and table names
    ref;
    //
    //Construct a foreign key field using :-
    //a) the parent entity to allow navigation through has-a hierarchy
    //b) the static (data) object containing field/value, typically obtained
    //from the server side scriptig using e.g., PHP.
    constructor(parent, static_column) {
        //
        //Save the parent entity and the column properties
        super(parent, static_column);
        //
        //Extract the reference details from the static data
        this.ref = {
            ename: static_column.ref.table_name,
            dbname: static_column.ref.db_name,
            constraint_name: static_column.ref.constraint_name
        };
    }
    //Link is a clause which expresses this foreign key field as a part of
    // the join clause. For instance, the link of foreign key field
    // balansys.consumer.business 
    // is
    // balansys.consumer.business = balansys.business.business
    //A link is typically used in the formulation of a join clause
    get link() {
        //
        //Get the left hand component of the link
        const left = this.toString();
        //
        //Get the right hand component of the link
        //
        //Get the referenced entity
        const ref = this.get_ref_entity();
        //
        //Get the primary key column of the referemced entity
        const primarycol = ref.columns[ref.name];
        //
        //Convert the column to a string
        const right = primarycol.toString();
        //
        //Formulate and retun the link
        return `${left} = ${right}`;
    }
    //       
    //Returns the referenced entity of a this foreing key field.
    get_ref_entity() {
        //
        //Destructure the reference property
        const { dbname, ename } = this.ref;
        //
        //Get the named database
        const dbase = this.get_dbase(dbname);
        //
        //Get the named entity from the datanase
        const entity = dbase.get_entity(ename);
        //
        //Return the referenced entity using the has-hierarchy
        return entity;
    }
    //Tests if this foreign key is hierarchical or not
    is_hierarchical() {
        //
        //A foreign key represents a hierarchical relationship if the reference...
        //
        return (
        //...database and the current one are the same
        this.entity.dbase.name === this.ref.dbname
            //
            //...entity and the current one are the same
            && this.entity.name === this.ref.ename);
    }
}
//Its instance contains all (inputable) the columns of type attribute 
export class attribute extends column {
    //
    //The column must have a name, a parent column and the data the json
    // data input 
    constructor(parent, static_column) {
        //
        //The parent constructor
        super(parent, static_column);
    }
}
//
//A custom alert (to replace the normal js version) using dialog technology. 
//You may attach extra data to be shown in the console log
export function myalert(message, ...extra) {
    //
    //Create a dialog element that is used to serve the message
    const dlg = document.createElement("dialog");
    //
    //Append the dialog to the current document body...step 2. This will be
    //undone in step 5 below 
    document.body.appendChild(dlg);
    //
    //Append the message to the dialog with the assumption that it is html
    //formated
    dlg.innerHTML = message;
    //
    //Create an OK button, which closes the dialog. Why OK, not Cancel: an
    //alert only informs, so there is nothing to cancel, e.g., "This device
    //will now be alerted..." read as if Cancel would undo the subscription
    const ok = document.createElement("button");
    ok.textContent = "OK";
    //
    //Assign onclick listener, that removes the dialog completely -- the
    //opposite of step 2 above....step 5
    ok.onclick = () => {
        document.body.removeChild(dlg);
    };
    //
    //Append the OK button to the dialog
    dlg.appendChild(ok);
    //
    //Alert the user to any variables logged
    if (extra.length > 0) {
        //
        //Log the extra data
        console.log('extra error data', ...extra);
        //
        //Modify dialog box with the alert
        const p = document.createElement('p');
        p.textContent = 'See console.log for further details';
        dlg.appendChild(p);
    }
    //
    //Finally show the created dialog box in a modal version
    dlg.showModal();
}
//
//This class extends the normal Javascript error object by alerting the user
// before logging the same error, stack trace details and other user defined 
//variables values to the console.
export class mutall_error extends Error {
    //
    //Every error has an error message. The extra information is optional. If
    //present, it is displayed in the console log, and the user is alerted to this
    //fact. Typically, the extra is a a complex object, where we can use the 
    //console log to inspect it.
    constructor(msg, ...extra) {
        //
        //Use the message to initialize the parent error object
        super(msg);
        //
        //If the extra is available, then console log it asfirst
        if (extra.length > 0)
            console.log(extra);
        //
        //Compile the console log invitation
        const invitation = extra.length > 0 ? "" : 'See the user  messages in the console.log for further details';
        //
        //Alert the user with the error message, expanded with console 
        //invitation.
        myalert(`${msg}<br/><br/>${invitation}`);
    }
}
//
//A quiz extends a view in that it is used for obtaining data from a user. The
//class parameter tells us about the type of data to be inputed and outputed. The
//input contains the position of the quiz and any other user defined data provided 
// during the administration
export class quiz extends view {
    portal;
    //
    //Inputs required by the administrator
    input;
    // 
    //These are the results collected by this quiz; the same results that are 
    // returned by administer. 
    result;
    //
    //
    //Elements for painting this quiz view
    elements;
    //
    constructor(portal, parent, options) {
        super(parent, options);
        this.portal = portal;
        //
        //Read (from the portal's anchoring point) or construct the painting elements:
        //ok, cancel or paint on admin 
        this.elements = this.read_elements() ?? this.create_elements();
    }
    //
    //Read elements (ok, cancl and paint) rooted in the portal anchor
    read_elements() {
        //
        //Search for the name of the ok button in the view hierarrchy. If none assume 'ok'
        const option = this.search_option('ok') ?? 'ok';
        //
        // Check if the ok/cancel button actually exists or not
        //
        //Get the identified button
        const ok = this.portal.anchor.querySelector(option);
        //
        //If the button does not exist clear the anchor of any painting and 
        // return undefined
        if (!ok) {
            //
            //Clear the anchor of any other inputs, so we can start afresh
            this.portal.anchor.innerHTML = '';
            //
            return undefined;
        }
        //
        //The ok button is found in the input. Assume thet cancel and paint are
        //also defined. Its an error if this is not the case
        //
        //Get the cancel button
        const cancel = this.get_button('cancel');
        //
        //It is an error if it is not defined
        if (!cancel)
            throw new mutall_error(`Cancel button not found`);
        //
        //Get the paint button
        const paint = this.get_button('paint');
        //
        //It is an error if it is not defined
        if (!paint)
            throw new mutall_error(`Paint button not found`);
        //
        return { ok, cancel, paint };
    }
    //
    //Get the paintk or cancel button, if defined. If not return undefined
    get_button(id) {
        //
        //
        //Search for the paint/cancel buton in the view hierarcrchy
        const option = this.search_option(id) ?? id;
        //
        // Check if the cancel/cancel button was provided or not
        const button = this.portal.anchor.querySelector(option);
        //
        return button ?? undefined;
    }
    //
    //Create the elements to support painting of this quiz
    create_elements() {
        //
        //Define the anchoring point. It must be known
        const anchor = this.portal.anchor;
        //
        //Create the paint element
        const paint = this.create_element('div', anchor, { id: 'paint' });
        //
        //Create the ok element
        const ok = this.create_element('button', anchor, { textContent: 'Ok' });
        //
        //Create the cancel element
        const cancel = this.create_element('button', anchor, { textContent: 'Cancel' });
        //
        return { ok, cancel, paint };
    }
    //
    //To administer a (quiz) page is to  manage all the operations from 
    //the  moment a view becomes visisble to when a result is returned and the
    //page closed. If successful a response (of the user defined type) is 
    //returned, otherwise it is undefined.
    async administer(input) {
        //
        //Save the input so we can re-access it later within this class
        this.input = input;
        //
        //Open the portal to make it visible.
        await this.portal.open();
        //
        //Ensure that the window of this class matches that of the portal. This
        //is critically important for popups as the default and popu windows are
        // different. Note that we are doing this when we are sure that the 
        // portal has been opened
        this.win = this.portal.win;
        //
        //Paint the quiz in any user desiored way, basd on the inputs
        await this.paint();
        //
        //Make the logical page visible and wait for the user to
        //succesfully capture some data or abort the process.
        //If aborted the result is undefined.
        const result = await this.wait_for_input();
        //
        return result;
    }
    //
    //This is the process which makes the page visible, waits for 
    //user to respond and returns the expected response, if not aborted. NB. The 
    //return data type is parametric
    async wait_for_input() {
        //
        //Wait for the user to ok or cancel this quiz, if the buttons are 
        //provided
        const response = await new Promise((resolve, reject) => {
            //
            //Listen to the ok button
            //
            //Collect the result on clicking the Ok/go button.
            this.elements.ok.onclick = async () => {
                //
                //Check the user inputs for errors. If there is
                //any, do not continue the process...
                if (!await this.check())
                    return;
                //
                //..otherwise get the resolve results (and save it locally in case
                //you want to access it afterwards)
                this.result = await this.get_result();
                //
                //Resolve to the result only when the result is error free
                resolve(this.result);
            };
            //
            //Listen to the cancel button
            // 
            //Discard the result on Cancel (by returning an undefined value).
            //
            // Discard the page unconditionnaly
            this.elements.cancel.onclick = () => resolve(undefined);
            //
            //Listen to the user closing the portal (without goung through ok or 
            // cancel buttons). By default, this does nothing. In a popup 
            // windiw the closing is confirmed, resolving if it is so
            this.portal.onclose(resolve, reject);
        });
        //
        //Remove the popup window from the view (and wait for the mother to be 
        //rebuilt)
        this.portal.close();
        //
        //Return the promised result.
        return response;
    }
    //
    //Search for an option in this view area as well as in areas resulting 
    // from expanding the ticks and cells options
    search_option(key) {
        //
        //Return the option's value (casted into the expected return type)
        return super.search_option(key);
    }
    //
    //Paint the page just before we wait for the user to respond. Use the input to
    //position the quiz 
    async paint() {
        //
        //Get the input position, if defined. Remember the input of a quiz extends position
        const position = this.input;
        //
        //If defined use it; otherwise discontinue
        if (!position)
            return;
        //
        //Position the achor point of this portal. It must be known by now
        const anchor = this.portal.anchor;
        //
        //Use styling to position the anchor to the desired position. Ensure that
        //an ancestor of this quiz is positioned relatively
        anchor.style.left = `${position.x}px`;
        anchor.style.top = `${position.y}px`;
    }
    ;
}
//
//This is a generalised portal for making selections from multiple choices  
//The choices are provided as a list of key/value pairs and the output is 
//a either a single choice or a list of them.  
export class selector extends quiz {
    choices;
    type;
    id;
    //
    constructor(
    //
    //The portal to use, dialogbox or popup window. The portal also defines the
    //achoring point for this view
    portal, 
    // 
    //The option/term pairs that are to be painted as checkboxes
    //when we show the panel. 
    choices, 
    //
    //Indicate whether multiple or single choices are expected
    type, 
    // 
    //This is a short code that is used as a name for the choice (checkbox
    //or radio) buttons
    id = 'Select_Node_Operation', 
    // 
    //The css that retrieves the element on this page where 
    //the content of this page is to be painted. If this css 
    //is not set the content will be painted at the body by default 
    parent, 
    //
    //The identifiers of the ok and cancel buttons  
    ok, cancel) {
        const options = { ok, cancel };
        super(portal, parent, options);
        this.choices = choices;
        this.type = type;
        this.id = id;
    }
    //
    //Check that the user has selected  at least one of the choices
    async check() {
        //
        //Get the user selections as array indices (of type text)
        const indices = this.get_input_choices(this.id);
        //
        //It's a user error if there is no choice made
        if (indices.length === 0) {
            alert(`Please select at least one ${this.id}`);
            return false;
        } //
        //
        //Set the global property result, depending on this type specified in
        //the constructor
        switch (this.type) {
            //
            //For single choices, return i 
            case 'single':
                //
                //Its a system error if more than one choice is made
                if (indices.length !== 1)
                    throw new mutall_error('A single selection cannot be more than one');
                //
                //Set the result. (The constraining was suggested by Typescript)
                this.result = this.choices[+indices[0]].value;
                break;
            //
            //For multiple choices, return an array of i
            case 'multiple':
                //
                this.result = indices.map(index => this.choices[+index].value);
                break;
            default:
                //Ensure the check is exhaustive
                const _ = this.type;
                throw new mutall_error(`Unknown type ${this.type}`);
        }
        //
        //The selection was successful
        return true;
    }
    //Returns the values of the currently selected inputs 
    //from a list of named ones 
    get_input_choices(name) {
        //
        //Collect the named radio/checked inputs
        const radios = Array.from(this.document.querySelectorAll(`input[name="${name}"]:checked`));
        //
        //Map the selected inputs to their values and return the collection
        return radios.map(r => r.value);
    }
    //
    //Retrive the choices that the user has filled from the form
    async get_result() {
        //
        //Throw an exception if the result is not set
        if (this.result === undefined)
            throw new mutall_error('You forgot to set the result');
        //
        return this.result;
    }
    //
    //Overide the show panels method by painting the css referenced element or 
    //body of this window with the inputs that were used to create this page 
    async initialize() {
        //
        //Get the element where this page should paint its content, 
        const panel = this.elements.paint;
        //
        // Use radio buttons for single choices and checkbox for multiple 
        // choices
        const choice_type = this.type === 'single' ? "radio" : "checkbox";
        //
        //Create a field set to contain the options, anchored in the panel
        const fs = this.create_element('fieldset', panel);
        //
        //Add the legend
        this.create_element('legend', fs, { textContent: this.id });
        //
        //Attach the choices as the children of the field set
        this.choices.forEach((option, index) => {
            //
            // Compile the HTML option element
            const label = this.create_element('label', fs, {
                textContent: `${option.name}`,
            });
            //Attach the checkbox/radio button to the label
            this.create_element('input', label, {
                type: choice_type,
                value: String(index),
                name: this.id
            });
        });
    }
}
//
//The UI interface to use for quizing; this is the base class for a dialog boxes 
// and pop windows
export class portal extends view {
    //
    //The anchor associatd with a portal us the hook element
    get anchor() { return this.hook; }
    //
    constructor(parent, options) {
        super(parent, options);
    }
    //
    //Listen to user closing a portal (not via ok or cancel button. The is more 
    // relevant for windows than dilaogs. By default, it does nothing
    onclose(resolve, reject) {
    }
}
//
//This class represents the popup page that the user uses for collecting
//inputs
export class popup extends portal {
    url;
    specs;
    //
    //Where to anchor elements in this portal. This is cannot be determined until
    // a window is opened
    hook;
    //
    constructor(
    //
    //Url to a HTML file that has the content for pasting into the popup
    url, parent, 
    //
    options, specs) {
        super(parent, options);
        this.url = url;
        this.specs = specs;
    }
    //
    //Open the window
    async open() {
        //
        //Use the window size and location specification if available.
        const specs = this.specs ?? this.get_specs();
        //
        //Open the page to let the server interpret the html 
        //page for us.  
        const win = window.open(this.url, "", specs);
        //
        //Inform user if the window openinf failed
        if (!win)
            throw new mutall_error(`Window '${this.url}' not found`);
        //
        //Wait for the window to load before the parent initialization
        await new Promise(resolve => win.onload = () => resolve('ok'));
        //
        //Set the win property
        this.win = win;
        //
        //Set the anchor element, now that win has been set
        this.hook = this.document.body;
    }
    //
    //Get the specifications that can center the page as a modal popup
    //Overide this method if you want different layout
    get_specs() {
        //
        //Specify the pop up window dimensions.
        //width
        const w = 500;
        //height
        const h = 500;
        //
        //Specify the pop up window position
        const left = screen.width / 2 - w / 2;
        const top = screen.height / 2 - h / 2;
        //
        //Compile the window specifictaions
        return `width=${w}, height=${h}, top=${top}, left=${left}`;
    }
    //Close this popup window 
    async close() { this.win.close(); }
    //
    //Listen to window closing. Resolve to undefined if the user confirms; 
    // otherwise abort the closing 
    onclose(resolve, reject) {
        //
        //Before closing a window...
        this.win.onbeforeunload = (evt) => {
            //
            //...let teh user confirm
            if (this.win.confirm('Do you really want to close?'))
                resolve(undefined);
        };
    }
}
//
//The dialog portal (as opposed to the window popup portal)
export class dialog extends portal {
    //
    //The native dialog element which serves as the anchroing element for this portal
    hook;
    //
    //The dialog box need to be identified
    constructor(id, parent, options) {
        super(parent, options);
        //
        //Remove the earlier, closed dialogs of the same id, e.g., the tree's
        // "menu" from its last use. Why: a new dialog is made each time, e.g.,
        // each time a node's menu is opened, so closed ones piled up in the
        // page, all with the same id. An open one is left alone
        for (const old of Array.from(this.document.querySelectorAll(`dialog[id="${id}"]`))) {
            if (!old.open)
                old.remove();
        }
        //
        //Set the native dialog element
        this.hook = this.create_element('dialog', this.document.body, { id });
    }
    //
    //Opening a dialogbox in a modeless form so we can take control of positioning
    async open() {
        //
        this.hook.show();
    }
    //
    //Closing a dialog box
    close() {
        this.hook.close();
    }
}
