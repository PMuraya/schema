// Mutall is the root class for all classes defined in the `schema` and `outlook` 
// namespaces. This class was introduced after the development of the `schema` 
// and `outlook` classes, with the goal of integrating them under a single 
// common root. Currently, it mainly serve as a container for static utility 
// methods that are used across both namespaces.  (Bring in ideas asbout nodejs and
//js for browser)
export class mutall {
    //
    constructor() { }
    //
    //A type guard for basic values
    static is_basic_value(x) {
        //
        if (typeof x === 'string')
            return true;
        //
        if (typeof x === 'number')
            return true;
        //
        if (typeof x === 'boolean')
            return true;
        //
        if (x === null)
            true;
        //
        return false;
    }
    //
    //Merge 2 pieces of any inputs of the same type to get a similar output.
    //If merging is not possible then return the 2 different inputs
    static merge(a, b) {
        //
        //If both a and b are undefined return undefined
        //if (!a && !b) return undefined;
        //
        //If the 2 inputs are equal the result is one of them
        if (!a && b)
            return { type: 'merged', value: b };
        //
        //If b is not defined, and a is defined, retirn a
        if (!b && a)
            return { type: 'merged', value: a };
        //
        //If a is not defined and is defined, return b
        if (!a && b)
            return { type: 'merged', value: b };
        //
        //Return the 2 defined but different inputs
        if (a && b && a !== b)
            return { type: 'difference', values: [a, b] };
        //
        //If both a and be are undefined, retir undefined (ratjer than equal)
        return undefined;
    }
    //
    //This behaves like the merge, except that if merging is not possible 
    //then an exception is thrown
    static merge_with_failure(a, b) {
        //Do the preliminary merge
        const result = this.merge(a, b);
        //
        //If the result is undefined, return undefined
        if (!result)
            return result;
        //
        //Merging is not possible because the 2 values are different.
        //Throw  an exception
        if (result.type === 'difference') {
            //
            //Destructure the result
            const [a, b] = result.values;
            //
            //Report
            throw new Error(`Unable to merge 2 inputs` + a + b);
        }
        //
        //On success, return the result
        return result;
    }
    //
    /**
     * Compares two arrays for equality.
     * @param arr1 - The first array to compare.
     * @param arr2 - The second array to compare.
     * @returns True if the arrays are equal, otherwise false.
     */
    static arrays_are_equal(arr1, arr2) {
        //
        // Check if the arrays have the same length
        if (arr1.length !== arr2.length) {
            return false;
        }
        //
        // Compare each element in the arrays
        for (let i = 0; i < arr1.length; i++) {
            if (arr1[i] !== arr2[i]) {
                return false;
            }
        }
        //
        // If all elements match, return true
        return true;
    }
    //
    //Fetch all names of databases read from the MYSQL information schema
    async get_dbnames() {
        //
        //Extract all database names  except mysql, performance_schema,phpmyadmin
        //sys, and information schema
        const sql = `
            select 
                schema_name as dbname 
            from 
                information_schema.schemata
            where
                schema_name not in (
                    'mysql',
                    'performance_schema', 
                    'sys',
                    'information_schema',
                    'phpmyadmin'
                )
            order by schema_name    
            `;
        //
        //Retrieve the names
        const dbases = await this.exec_php('database', ['information_schema'], 'get_sql_data', [sql]);
        //
        //Compile and return the list
        return dbases.map((db) => db.dbname);
    }
    //Execute a php class method from javascript (using parametrization to 
    //implement type checks)
    //This method simplifies the windows equivalent fetch method with the following 
    //behaviour.
    //If the fetch was successful, we return the result; otherwise the fetch 
    //fails with an exception.
    //partcular static methods are specifed static:true....
    //It returns the same as result as the method  in php 
    async exec_php(
    //
    //The class of the php class to execute.
    Class_name, 
    //
    Cargs, 
    //
    Method_name, 
    //
    Margs) {
        //
        //Call the non parametric form of exec
        return await this.exec_php_nonparam(Class_name, Method_name, Margs, Cargs);
    }
    //
    //This is the non-parametric version of exec useful for calling both the static
    //and object version of the given php class
    async exec_php_nonparam(
    //
    //This is the name of the php class to create
    class_name, 
    //
    //The method to execute on the php class
    method_name, 
    //
    //The arguements of the method
    margs, 
    //
    //If defined, this parameter represents the constructor arguements for the 
    //php class. It is undefined for static methods.
    cargs = null) {
        //
        //Prepare to collect the data to send to the server
        const formdata = new FormData();
        //
        //Get the current working directory
        const cwd = this.get_cwd();
        //
        //Add the current working directory, if available. This will replace the
        //need for reading the app_url from a setup file
        formdata.append("cwd", cwd);
        //
        //Add to the form, the class to create objects on the server
        formdata.append('class', class_name);
        //
        //Add the class constructor arguments if they are defined
        if (cargs === null) {
            //
            //The method on the php class is static
            formdata.append('is_static', 'true');
        }
        else {
            //
            //The method on the php class is an object method
            formdata.append('cargs', JSON.stringify(cargs));
        }
        //
        //Add the method to execute on the class
        formdata.append('method', method_name);
        //
        //Add the method parameters 
        formdata.append('margs', JSON.stringify(margs));
        //
        //Prepare  to fetch using a post
        const init = {
            method: 'post',
            body: formdata
        };
        //
        //Construct the correct path for the index file
        //
        //The default location of the index file
        const default_path = '/schema/v/code/index.php';
        //
        //The correct path for the indexing file using the current working
        //directory
        const path = `${cwd}/../../..${default_path}`;
        //
        //Fetch and wait for the response, using the (shared) export file
        const response = await fetch(path, init);
        //
        //Get the text from the response. This can never fail
        const text = await response.text();
        //
        //The output is expected to be a json string that has the following 
        //pattern: {ok:boolean, result:any, html:string}. If ok, the 
        //result is that of executing the requested php method; otherise it
        //is an error message. htm is any buffered warnings.
        let output;
        //
        //The json might fail (for some reason, e.g., an Exception durinh PHP execution)
        try {
            //Try to convert the text into json
            output = JSON.parse(text);
        }
        //
        //Invalid json; ignore the json error. Report the text as it is. It may
        //give clues to the error
        catch (ex) {
            //
            this.throw_error(text, ex);
        }
        //
        //The json is valid.
        // 
        //Test if the requested method ran successfully or not
        if (output.ok)
            return output.result;
        //
        //The method failed. Report the method specific errors. The result
        //must be an error message string
        const msg = output.result;
        // 
        //Report the error and log the result. 
        this.throw_error(msg, output.result);
    }
}
//A utility designed to override the get of a Map so that it throws a
// mutal error, rather than return an undefined
export class mymap extends Map {
    descriptor;
    //
    //Do the usual construction. Note how our constructor is more string then the
    //one we are overriding 
    constructor(descriptor, iterable) {
        super(iterable);
        this.descriptor = descriptor;
    }
    //
    //Override the get method
    get(key) {
        //
        //Do the normal get -- the one being overriden
        const result = super.get(key);
        //
        //If the key was found return it...
        if (result)
            return result;
        //
        //...otherwise throw an excption
        throw new Error(`'${this.descriptor}' '${key}' is not found`);
    }
}
//
//The root of classes that run in Node.js (as view is the root of those that
//run in the browser), e.g., the mutall application server in schema/v/server.
//Why here, not in schema.ts: schema.ts loads browser-only code (io, zone) that
//would crash Node, whereas this file has no imports that run
export class nodejs extends mutall {
    //
    //The root folder of all mutall projects, i.e., Apache's document root, with
    //forward slashes, e.g., "D:/mutall_projects"
    static root_dir = 'D:/mutall_projects';
    //
    constructor() {
        super();
    }
    //
    //Return the current working directory as a path under the document root,
    //in the same form as the browser's view.get_cwd(), because the PHP server
    //resolves it against its document root, e.g., the process folder
    //D:\mutall_projects\uphill\v\code gives "/uphill/v/code"
    get_cwd() {
        //
        //Get the process folder with forward slashes, e.g.,
        //"D:/mutall_projects/uphill/v/code"
        const raw_dir = process.cwd().replace(/\\/g, '/');
        //
        //Make sure the folder is inside the document root. Why compare in lower
        //case: Windows drive letters may come as d: or D:
        const root_dir = nodejs.root_dir;
        if (!raw_dir.toLowerCase().startsWith(root_dir.toLowerCase())) {
            throw new Error(`Path '${raw_dir}' is outside document root '${root_dir}'`);
        }
        //
        //Return the part after the root, e.g., "/uphill/v/code"
        return raw_dir.substring(root_dir.length);
    }
    //
    //Log the extras to the console, then throw the message, because Node has no
    //page on which to show them, e.g., throw_error('No user', {id:3})
    throw_error(msg, ...extras) {
        //
        //Log the extras, if any
        if (extras.length > 0) {
            console.log(...extras);
        }
        //
        //Throw the error message
        throw new Error(msg);
    }
}
