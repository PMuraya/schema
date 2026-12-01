// 
import { view, mutall_error, primary, column, entity, foreign, attribute, myalert } from "../../../schema/v/code/schema.js";
import { io, radio } from "../../../schema/v/io/io.js";
//
//The direction of an axis, 0 means vertical direction, 1 means horizontal.
//In a coordinate, dim can be used to denote which of the componets you wish to
//refer to: 0=row component, 1=column componnet 
//type dim = 0|1;
//The error handling system allows us to tabulate as a far as possible, 
//collecting errors if they occur, rather than stopping. Hopefully the
//partially constructed table will provide better error context than otherwise
export var error;
(function (error_1) {
    //
    //The error handler class is the home of the current error handler object
    class handler extends view {
        //
        //Tabulation runtime errors
        errors = [];
        //
        //Counter of all error events, starting from 0
        counter = 0;
        //
        //The current handler
        static current;
        //The error button that appears in the first cell of a zone
        button;
        //
        constructor(zone) {
            super(zone);
        }
        //Save an error type, once only, for reporting later
        save(err1) {
            //
            //Raise the error couner
            this.counter++;
            //
            //Locate the error type
            const found = this.errors.find(err2 => err2.type === err1.type && String(err1) === String(err2));
            //
            //Save it if it is new
            if (!found)
                this.errors.push(err1);
        }
        //Report tabulation errors if there are any
        report(myzone) {
            //
            //There is nothing to report if the error counter is 0
            if (this.counter === 0)
                return;
            //
            //Create a button at the top right corner of the zone, a cell
            //exist
            //
            //Get the html table of the zone
            const table = myzone.table.element;
            //
            //Get the first td in the zone; if there is an issue with the cell,
            //then use the body of zone as the anchor for the error
            const td1 = table.rows?.[0].cells?.[0];
            //
            //Use the current document body for error reporting if the table is empty
            const td = td1 ?? this.document.body;
            //
            //Use the td to home the button
            this.button = this.create_element('button', td, {
                //
                //Flag the dialog with error appearance 
                className: 'error',
                //
                //Show the error count and saved types
                textContent: `Click to see ${this.counter} errors,  ${this.errors.length} error type(s)`,
                //
                //Attach a show_report event on click. Present  this click from
                //propagating to the zone
                onclick: (evt) => { evt.stopPropagation(); this.show_errors(); }
            });
        }
        //Show the collected tabulator errors
        show_errors() {
            //
            //Create a dialog for displaying errors
            const dlg = this.create_element('dialog', this.button, {
                //
                //Stop any clicks from propagating to the cells
                onclick: (evt) => evt.stopPropagation()
            });
            //
            //Show the errors as a list arranged in details/summary format
            for (const error of this.errors) {
                //
                //Create a details tag
                const details = this.create_element('details', dlg);
                //
                //Put a summary element inside teh details
                this.create_element('summary', details, {
                    textContent: `${error.type}: ${error.err}`
                });
                //
                //Show the error messages as the rest of the details children   
                //
                //Convert error to message to detail children
                const msg = this.get_msg(error);
                //
                //Insert the message as an inner html
                details.innerHTML = details.innerHTML + msg;
                //
                //Add an on-toggle even to show the tabulators if in open mode
                details.ontoggle = () => {
                    //
                    //If in open mode, mark the tabulators and re-throw the 
                    //original error
                    if (details.open) {
                        this.mark_tabulators(error, true);
                        //
                        //Throw the exception so that we can see excatly where
                        //in the code the error came from
                        throw error.err;
                    }
                    else
                        this.mark_tabulators(error, false);
                };
            }
            //Add a close button to the dialog
            const button = this.create_element('button', dlg, {
                textContent: 'close',
                //
                //Stop this click from propagating
                onclick: (evt) => { evt.stopPropagation(); dlg.close(); }
            });
            //
            //Display the dialog box
            dlg.show();
        }
        //Convert given error to a message
        get_msg(error) {
            //
            //Depending on the error type....
            switch (error.type) {
                //
                //Indexed cells/data structure mistamatch during display
                case 'display_data':
                    //
                    //Destructure the display-data error type
                    const { homozone, coord, err } = error;
                    //
                    //Convert data source coordindates (if available) to string 
                    const coord_str = coord ? `coord:${JSON.stringify(coord)}` : '';
                    //
                    //Compile and return the full error message
                    return `
                        ${err.message}<br/>
                        homozone:'${homozone.id}'<br/>
                        ${coord_str}
                    `;
                //
                //User-caused ambiguity     
                case 'ambiguity':
                    return error.err.message;
                //    
                //Unexpected ambiguity. Report details about the duplicate seeds
                case '2 non-basics':
                    //
                    //Get the offending seeds
                    const seeds = error.seeds;
                    //
                    //Convert the seeds to strings
                    const seed_str = seeds.map(seed => seed.toString()).join('<br/>');
                    //
                    return `
                    When 2 seeds that have non-basic ovules are 
                    encountered. It means that our pollination process is 
                    producing duplicates!. The 2 seeds are:-<br/>${seed_str}`;
                //
                //Duplicate seeds
                case 'duplicates':
                    //
                    //Convert the duplicates to an error message.
                    const result = [];
                    //
                    for (const dup of error.dups) {
                        //
                        //Cdestructure the dup compact
                        const { sperm: pollen, seeds } = dup;
                        //
                        //Destructure pollen
                        const { col, alias } = pollen;
                        //
                        //Stringify pollen
                        const pollenstr = `${col.toString()} ${JSON.stringify(alias)}`;
                        //
                        //Stringify seeds
                        const seedstr = seeds.map(seed => JSON.stringify(seed.label));
                        //
                        result.push(`${pollenstr}:${seedstr}`);
                    }
                    //
                    //Compile and return the complete message
                    return `${error.err.message}<br/>${result.join('<br/>')}`;
            }
        }
        //Show tabulators associated with the given error
        mark_tabulators(error, yes) {
            //
            //Depending on the error type....
            switch (error.type) {
                case 'display_data':
                    //
                    //Destructure error
                    const { homozone, coord, err } = error;
                    //
                    //Mark the erroneous homozone
                    homozone.mark(yes);
            }
        }
    }
    error_1.handler = handler;
})(error || (error = {}));
//A seed is tabulation object that associates some data with database column 
//and alias. Seeds are used for generating questionnaire labels needed for 
//writing data to a database, hence they are equivalent to active labels.
export class seed extends view {
    type;
    ovule;
    pollen;
    ref;
    //
    constructor(
    //
    //The type of seed, depending on where the seed is harvested 
    type, 
    //
    //The ovule of a seed can be a basic value, or a much richer cell,
    //a html element (from which its value or textContent can be derived)
    ovule, 
    //
    //The pollen used for pollinating this seed
    pollen, 
    //
    //The reference cell needed for calculating distance betwen seeds.
    ref) {
        //
        //The parent is the genesis of the pollen, this allowing a seed to be
        //part of the view
        super(pollen.genesis);
        this.type = type;
        this.ovule = ovule;
        this.pollen = pollen;
        this.ref = ref;
    }
    //
    //Resolve this seed (which has a foreign key column that is not hierarchical)
    //to one that has a primary key, with the same alias
    resolve_foreigner() {
        //
        //If the seed's colummn is not a foreign key, then return it as it is
        if (!(this.col instanceof foreign))
            return;
        //
        //If the key is a foreign key that is hierarchical return it as it is. 
        //It will be resolved in the next phase
        if (this.col instanceof foreign && this.col.is_hierarchical())
            return;
        //
        //Attend to a key that is foreign and not hierarchical by resolving the
        //foreign key to the referenced primary.
        //
        //Resolve to primary, unconditionallly
        this.resolve_2_primary(this.col);
    }
    //
    //Resolve the given foreign key column of this sed  to the referenced primary, 
    // unconditionallly
    resolve_2_primary(col) {
        //
        //Get the referenced entity and dbname
        const { ename, dbname } = col.ref;
        //
        //Get the referenced database
        const dbase = this.get_dbase(dbname);
        //
        //Get the referenced entity
        const entity = dbase.entities[ename];
        //
        //Extract the primary key
        const primary = entity.columns[ename];
        //
        //Update the seeds column to the primary one
        this.col = primary;
    }
    //
    //Direct access to pollen components
    get col() { return this.pollen.col; }
    set col(c) { this.pollen.col = c; }
    get alias() { return this.pollen.alias; }
    set alias(a) { this.pollen.alias = a; }
    //Convert a seed to a string for debugging purposes
    toString() {
        //
        //Extract the ovule, so we can replace it with a more detailed one
        const [ovule, ...rest] = this.label;
        //
        //Replace the ovule with a string version
        const result = [this.ovule, ...rest];
        //
        //Return a string as the result
        return String(result);
    }
    //Compares two seeds for equality. They are not if any of the key properties 
    // of a seed are not equal
    is_equal_to(seed) {
        //
        //Two seeds are not equal if thier columns are different
        if (this.col !== seed.col)
            return false;
        //
        //Two seeds are not equal if thier aliases are not equal
        //Take care of comparing arrays. A simple !== will not do.
        if (!view.alias_are_equal(this.alias, seed.alias))
            return false;
        //
        //To seeds are not equal if their values are different
        if (this.ovule !== seed.ovule)
            return false;
        //
        //2 seed are unequal if they were generated using different methods
        if (this.parent !== seed.parent)
            return false;
        //
        //Otherwise they are equal
        return true;
    }
    //
    // Returns true if this seed is viable.
    //
    // A viable seed is one whose ovule expression is meaningful.
    // While most null expressions are meaningless, certain domain
    // cases treat null as semantically significant.
    is_viable() {
        //
        // Any seed with a non-null expression is viable
        if (this.exp !== null)
            return true;
        //
        // A hierarchical foreign key with no alias and a null expression
        // refers to the parent of a root record, which does not exist
        if (this.col instanceof foreign
            && this.col.is_hierarchical()
            //
            //Only positive arrays are considered; alias expressions are not 
            && Array.isArray(this.alias)
            && this.alias.length === 0)
            return false;
        //
        // Null expressions are meaningful for primary keys, as they
        // force abstract entities to be included in a write session
        if (this.col instanceof primary)
            return true;
        //
        // Null expressions are also meaningful for attribute values
        // that were previously non-null and have been explicitly
        // cleared by the user. This is giving me problems with 
        //'left side of an instanceof...' error 
        /*
        if (
            //
            // Only cell-based ovules are considered in this version
            this.ovule instanceof grid
            //
            // The original value must be available
            && this.ovule.io?.original_value !== undefined
            //
            // The original value must have been non-null
            && this.ovule.io.original_value !== null
        ) return true;
         */
        //
        // All remaining null expressions are considered meaningless
        return false;
    }
    ;
    //
    //Get the longest distance between this seed's parent and the reference
    // cell
    get distance() {
        //
        //Get the first node as the parent of this seed. If there is no parent,
        //then return this seed.
        const node1 = this.parent ?? this;
        //
        //Get the 2nd node as the reference cell used for formualting the seed
        const node2 = this.ref;
        //
        //Calculate the longest distance between the nodes, using the inter-node 
        //distance calculator derived from ChatGPT. (The shorter paths may
        //be shortcuts arising from, e.g., an axis not being available. They
        //are therefore not suitable for calculating real distances)
        const Distance = this.distance_calculate_longest_between_nodes(node1, node2);
        //
        return Distance;
    }
    //Returns the expression (in [exp, ename, cname, dbname, alias]) that is 
    //used for converting this seed to a questionnaire label
    get exp() {
        //
        //Convert this seeds ovule to a basic version
        const value = field.convert_ovule_2_value(this.ovule);
        //
        //Standardise null values
        const exp = (value === '') ? null : value;
        //
        return exp;
    }
    //Convert from a computation seed to the questionniare version label.
    get label() {
        //
        //Compile the questionnaire seed
        const qseed = [
            this.exp,
            this.col.entity.name,
            this.col.name,
            this.alias,
            this.col.entity.dbase.name
        ];
        //
        //Return the questionnaire seed
        return qseed;
    }
    // Encapsulate the distance between tabulation nodes calculation logic. This code
    // was obtained from ChatGPT by successive refinements then copy  pasted. Here
    //is the link:-
    //https://chatgpt.com/share/61443904-c387-45cf-9953-241aee316143
    //It has not been tested.
    //
    // Find all paths from a node to the root.
    distance_find_all_paths_to_root(node) {
        //
        // Start with an empty list of paths.
        const paths = [];
        //
        // Base case: If the node has no ancestors, it's the root.
        if (node.guardians.length === 0) {
            return [[node]];
        }
        //
        // Recursive case: Traverse each parent and build paths.
        // Since the node has one or more parents, we need to find all the paths 
        // from this node to the root by recursively exploring each parent node.
        for (const parent_node of node.guardians) {
            //
            // Recursively find all paths from the parent node to the root.
            // This step involves calling `find_all_paths_to_root` on each parent node.
            // The result is a list of paths where each path is an array of nodes
            // from the current parent to the root.
            const parent_paths = this.distance_find_all_paths_to_root(parent_node);
            //
            // Prepend the current node to each path obtained from the parent.
            // For each path found in `parent_paths`, we add the current node 
            // to the beginning of that path. This effectively extends the path
            // from the parent to include the current node, thus creating a path
            // from the current node to the root.
            for (const path of parent_paths) {
                paths.push([node, ...path]);
            }
        }
        //
        // After all parent paths have been processed, return the full list of paths 
        // that lead from the current node to the root.
        return paths;
    }
    //
    // Find the longest common ancestor (LCA) path between two paths, given 2 
    // collections of paths.
    distance_find_longest_common_path(paths1, paths2) {
        //
        // Start by assuming an LCA of 0, adjusting accordingly.
        let max_distance = 0;
        //
        // Compare each pair of paths, avoiding redundant comparisons.
        for (const path1 of paths1) {
            for (const path2 of paths2) {
                //
                // Initialize pointers at the end of both paths.
                let i = path1.length - 1;
                let j = path2.length - 1;
                //
                // Move both pointers up the paths until they no longer match.
                // Explanation: Starting from the end of the paths, 
                // which represent nodes closest to the root, we compare nodes
                // at corresponding positions. The loop continues until we find 
                // the first pair of nodes that are different, indicating where 
                // the paths diverge. This point marks the end of the shared 
                // ancestor path between the two nodes.
                while (i >= 0 && j >= 0 && path1[i] === path2[j]) {
                    i--;
                    j--;
                }
                //
                // Calculate the distance for this pair of paths based on 
                // the position where they diverged.
                const distance = (i + 1) + (j + 1);
                //
                // Adjust the result if this distance is the largest found so far.
                max_distance = Math.max(max_distance, distance);
            }
        }
        //
        return max_distance;
    }
    //
    // Calculate the longest distance between two nodes.
    distance_calculate_longest_between_nodes(node1, node2) {
        //
        // Find all paths from node1 to the root.
        const paths1 = this.distance_find_all_paths_to_root(node1);
        //
        // Find all paths from node2 to the root.
        const paths2 = this.distance_find_all_paths_to_root(node2);
        //
        // Find the longest distance by comparing all pairs of paths.
        return this.distance_find_longest_common_path(paths1, paths2);
    }
}
//
//The Tabulator is the base class for all tabulation objects, e.g., cell, axis, homozone, 
//heterozone etc 
export class tabulator extends view {
    //
    constructor(parent, options) {
        //
        super(parent, options);
    }
    //
    //Use the view hierarchy to get the nearest panel to this tabulator
    get_nearest_panel(ref) {
        //
        //If the reference view is a panel, return it
        if (ref instanceof panel)
            return ref;
        //
        //Get the parent of the ref 
        const parent = ref.parent;
        //
        //If the parent is undefined, then return undefined
        if (!parent)
            return undefined;
        //
        //Use the parent as the new reference and continue the search
        return this.get_nearest_panel(parent);
    }
    //
    //Use the view hierarchy to get the nearest visual entity to this tabulator
    get_nearest_ventity(ref) {
        //
        //If the reference view is a visual entity, then return it
        if (ref instanceof ventity)
            return ref;
        //
        //Get the parent of the reference view 
        const parent = ref.parent;
        //
        //If the parent is undefined, then return undefined
        if (!parent)
            return undefined;
        //
        //Conontinuethe searach using the parent as the new referemce
        return this.get_nearest_ventity(parent);
    }
    //Convert a tick option into simple options. This methid is ued by by the
    //simplify ticks method of tick and cell tabulatpr
    simplify_tick_option(tick_option, source) {
        //
        //Destructure the tick option
        const [_mark, table_options, ...labels] = tick_option;
        //
        //Compile an option to be associated with the labels
        const label_option = { key: 'labels', value: labels, source };
        //
        //Package the table options into a view_option/source pair
        const view_options = [[source, table_options]];
        //
        //Split the table_options into the simpler options. This tick is the 
        //reference view
        const simple_options = source.split_options(view_options);
        //
        //
        //Return the simplified options plus the explicit tick labels
        return [...simple_options, label_option];
    }
    //
    //Collect the transpose option occurrences in the view hierarchy
    *collect_transposed_options() {
        //
        //Yield the transposed option if it is defined at in this view
        if (this.options?.transposed)
            yield 1;
        //
        //If this tabulator has a parent, then continue the search
        if (this.parent && this.parent instanceof tabulator)
            yield* this.parent.collect_transposed_options();
    }
    //
    //Transpose the given object by determining the row and column axes, then 
    //using them to step through object and recompile it by interchanging 
    //coordinates 
    transpose_obj(obj) {
        //
        //Get the axes of the object
        const axes = this.extract_axes(obj);
        //
        //Destructuure the axes
        const [rows, cols] = axes;
        //
        //Start with an empty result
        const result = {};
        //
        //Step through the column axis (rather than row) as rows
        for (const row of cols) {
            //
            //Create an empty object of row values
            result[row] = {};
            //
            //Loop through all the rows as columns of this driver
            for (const col of rows) {
                //
                //Ignore cells that dont have any data 
                try {
                    result[row][col] = obj[col][row];
                }
                catch (err) { }
            }
        }
        return result;
    }
    //
    //Extract the axis from an object of cell values
    //We assume that the columns are not balanced, i.e., you have to visit all
    //the column keys in the matrix
    extract_axes(matrix) {
        //
        //Map the matrix keys to an array of basic values. 
        const rows = Object.keys(matrix).map(value => value);
        //
        //If the basic value is empty, then return an empty tuple
        if (rows.length === 0)
            return [[], []];
        //
        //Get the column values; they are formed from the keys of all the rows
        //if the data is not balanced. Otherwise use the first row to prpvide 
        //the keys.
        //
        //Define the column keys
        let cols;
        //
        //By default, data will be assumed to be balanced, so that imbalanced
        //is a special case
        if (!this.search_option('unbalanced')) {
            //
            //Get the key of the first row
            const key = rows[0];
            //
            //Get all the keys of the firs row
            cols = Object.keys(matrix[key]);
        }
        //
        //For the unbalancd case
        else {
            //Start with an empty set of column strings, to ensure that the result
            //is unique
            const colset = new Set();
            //
            //Loop thru the rows keys
            for (const r in matrix) {
                //
                //Loop thru the column keys
                for (const c in matrix[r]) {
                    //
                    colset.add(c);
                }
            }
            //
            //Map the column values (from a Set) to get (an array of) strings 
            cols = [...colset].map(value => value);
        }
        //
        return [rows, cols];
    }
    //
    //Remove  duplicate seed resulting from expanding the data model
    remove_duplicates(inputs, seed_new) {
        //
        //Find a seed from the inputs that matches the new one
        const found = inputs.find(seed_old => 
        //
        //The columns must be equal
        seed_new.col === seed_old.col
            //
            //The aliases must be equal
            && view.alias_are_equal(seed_new.alias, seed_old.alias)
            //
            //The expression must be loosely equal. Why loosely? Because 6 is the
            //same as '6' even though the data types are different
            && seed_new.exp == seed_old.exp);
        //
        //Skip the seed if it is a duplicate
        if (found)
            return inputs;
        //
        //Add the new seed to the list
        inputs.push(seed_new);
        //
        //Return the expanded list 
        return inputs;
    }
    //
    //Returns the row and column values needed for retrieving a cell from a 
    // homozone, irrespective of the transposition in place, given a cordinatesome reference of 
    // type i and its 
    orientate(ref, mark2) {
        //
        //Destructure the reference mark
        const [mark, dim] = ref;
        //
        //If the reference dimension is 0, then mark represents the row and mark2 
        //the column; if the reference dimension is 1, the roles are reversed
        return dim === 0 ? [mark, mark2] : [mark2, mark];
    }
    //Switch the coordinates if necessary, assuming that value 0 is 
    //parallel to dim
    switch(dim, values) {
        //
        //Destructure values
        const [a, b] = values;
        //
        //Do teh sitching
        return dim === 0 ? [a, b] : [b, a];
    }
    //
    //Redefine the search to search the table option interface
    search_option(key) {
        //
        return super.search_option(key);
    }
    //
    //Returns the asymmetric difference between 2 sets as a tuple of
    //members of a that are not in b, and members of b that are not a 
    get_difference(setA, setB) {
        //
        //Define members of a that are not in b 
        const diffa = new Set();
        //
        //Loop through all members of a; 
        for (const elem of setA)
            //
            //Collect the member if it is not in b
            if (!setB.has(elem))
                diffa.add(elem);
        //
        //Define members of b that are not in a
        const diffb = new Set();
        //
        //Loop througall the members of b
        for (const elem of setB)
            //
            //Collect members of b that are not in a
            if (!setA.has(elem))
                diffb.add(elem);
        return [diffa, diffb];
    }
}
//Drivers of homozones are the sources of data that is tabulated
export var drivers;
(function (drivers) {
    //
    //Modelling the source of data that drives a homozone. The key feature of
    //a source is that it is the home of all the coding related to conversion
    //of driver source specification to a data object and its axes. Drivers are 
    //part of the tabulation hierarchy, so that it is capable of managing pollinators.
    //They are also organized in another hierarchy that shows how one driver is derived 
    //from another?????? Is this still valid?
    class driver extends tabulator {
        //
        //The source of axes that fit data from this driver
        axes_source;
        //
        //The axes of this driver, derived from the usedr defined axis sources or 
        //driver specific deducntion 
        axes;
        //
        //The actual data to be tabulated (before it is loaded to the cells)
        data;
        //
        //The cycle of this driver. Is this the same as that of the underlying homozome
        get cycle() {
            return this.parent.cycle;
        }
        //
        //The base of a driver is the homozone from which the data and axes of 
        // this one are derived. The driver_axis class particularly needs it. It
        //is needed for computinh homozone dependencies
        base;
        //
        constructor(parent) {
            //
            //Initialize the tabulation
            super(parent);
        }
        //
        //Creating/compiling a data source from user specification
        static create(ds, parent) {
            //
            //A basic value is a scalar tensor
            if (tensor.is_basic_value(ds))
                return new tensor({ rank: 0, scalar: ds }, parent);
            //
            //An array of basic values is a vector tensor
            if (tensor.is_vector(ds))
                return new tensor({ rank: 1, vector: ds }, parent);
            //
            //A double array of basic values is a matrix tensor
            if (tensor.is_matrix(ds))
                return new tensor({ rank: 2, matrix: ds }, parent);
            //
            //The data source must have a type. It js an error if not
            if (ds.type === undefined)
                throw new mutall_error(`The driver source for homozone '${parent.id}' is not valid`, ds);
            //
            //The data source is of the (complex) named  type. Use the type to guide
            //the processing
            switch (ds.type) {
                //    
                //Modelling data generated by executing a query (using the 
                //get_sql_data route)     
                case 'sql':
                    //
                    //Destructure the data source
                    //type sql.fuel = {sql, row_index, dbname}  
                    return new drivers.sql_fuel(ds.sql, ds.row_index, parent, ds.dbname);
                //
                //Another sql source that produces data in a long format. The names refer
                //to the columns of the query which provide:-
                //-the array of values that form the row axis
                //-the array of values that form the column axis
                //-the (measurement) values to be tabulated
                //This kind of data is the our motivation for tabulation as it is not ver
                //easy to sport the underlying patterns
                //{type:'long', source:source, row:cname, col:cname, measurement:cname}
                case 'sql.long':
                    //Destructure the source
                    const { sql, row, col, basic_value, dbname } = ds;
                    return new drivers.sql_long(sql, row, col, basic_value, parent, dbname);
                //
                //Read the data from a the named entity. Entities recognise foreign and
                //primary keys    
                case 'ename': return new entity_driver(ds.ename, ds.dbname, parent);
                //
                //Convert a simple array of basic values, i.e., Array<basic_value>, 
                //to a driver, i.e., obj<basic_value, which expands to 
                //{[row:string]:{[col:string]:basic}} where row is set row 'null' and
                //as the  vertical indexer. This is a special case of the indices being
                //are the same  as the array values
                case 'indexed_array': return new indexed_array(ds.values, parent, ds.index);
                //
                //
                //A specification that says that the data of this zone is a matrix
                //that is indexed in both the row and column axis.
                case 'obj': return new driver_obj(ds.obj, parent);
                //
                //
                //Returns a driver data source derived from the given axis of a homozone
                case 'axis': return new driver_axis(ds.dim, ds.base, parent);
            }
        }
        //
        //Set the source of this driver's axes. Drivers override this method to
        //provide their own versions of initialization. NB. Setting the driver's
        // data is not part of this initialization. It is a seperate process 
        // done when the data is needed
        async deduce_axes_sources() {
            //
            //Set the sources of axes for this driver
            return [
                await this.deduce_axis_source(0),
                await this.deduce_axis_source(1)
            ];
        }
        //
        //Initializing the driver is about setting the axes
        async init() {
            //
            //Get the directly specified  axes sources from the options
            const direct = [
                this.parent.options?.axes?.[0]?.source,
                this.parent.options?.axes?.[1]?.source,
            ];
            //
            //Deduces the axes sources from the nature of the driver
            const indirect = await this.deduce_axes_sources();
            //
            //Select the direct over the indirect source  of axes
            this.axes_source = [
                direct[0] ?? indirect[0],
                direct[1] ?? indirect[1]
            ];
            //
            //Use the sources ato create the axes
            const axes2 = await this.create_axes(this.axes_source);
            //
            //Definitize the raw axes, thus fully resolving undefined ones to the
            // default version 
            const axes3 = [
                this.parent.definitise_axis(0, axes2[0]),
                this.parent.definitise_axis(1, axes2[1])
            ];
            //
            this.axes = axes3;
        }
        //Get the sources of axes from either the user directly via the options 
        // or indirectly from the nature of the driver
        async get_axis_sources(dim) {
            //
            //Get the direct axis source from user specs options in the options that
            //match this dimension.
            const direct = this.options?.axes?.[dim]?.source;
            //
            //Return it, if it s defined.
            if (direct)
                return direct;
            //
            //Otherwise deduce it from the natire of the driver
            return this.deduce_axis_source(dim);
        }
        //
        //Create axes from their sources
        async create_axes(source) {
            //
            //Create teh axis in one direction
            //
            //Use the source to create an axis. The construction parameters are:-
            // (dim:0|1, source:axis_source, parent:zone)
            const Axis0 = await homo.axis.create(0, source[0], this.parent);
            //
            //Initialize the axis if defined
            if (Axis0)
                await Axis0.init();
            //
            //Create the axis in the other direction
            //
            //Use the source to create an axis. The construction parameters are:-
            // (dim:0|1, source:axis_source, parent:zone)
            const Axis1 = await homo.axis.create(1, source[1], this.parent);
            //
            //Initialize the axis if defined
            if (Axis1)
                await Axis1.init();
            //
            //Compile the axes pair and return it
            return [Axis0, Axis1];
        }
        //
        //Retrives data  from a database (not just the simple fuel)
        //assuming the fuel to be single json string that can be casted to the user
        //defined type. NB. In cases where we expected an empty object {}, mysql 
        //returned null instead. Hence the null option
        async retrieve_data(sql, dbname_in) {
            //
            //Get thr dbname
            const dbname = dbname_in ?? (await this.get_dbase()).name;
            //
            //Execute the sql to get the usual fuel
            const fuels = await this.exec_php('database', 
            //
            //Create the (incomplete, i.e., false parameter) database and execute 
            //the sql to return the data
            [dbname, false], 'get_sql_data', [sql]);
            //
            //The expected fuel is an array of one element only 
            if (fuels.length !== 1)
                throw new mutall_error(`Expected 1 row of data. '${fuels.length}' found `);
            //
            //Get the array of values of the one row
            const values = Object.values(fuels[0]);
            //
            //Only 1 value is expected
            if (values.length !== 1)
                throw new mutall_error(`Expected 1 column of values; '${values.length}' found`);
            //
            //Get the only value
            const value = values[0];
            //
            //It is possible that the value is null; if so return it
            if (value === null)
                return null;
            //
            //The value must be a (json) string
            if (typeof value !== 'string')
                throw new mutall_error(`String value is expected. '${typeof value}' found`);
            //
            //Decode the json string. What if it is not? This will crash
            const result = JSON.parse(value);
            //
            //Cast the json into the desired shape. (You are on your own here)
            return result;
        }
    }
    drivers.driver = driver;
    //
    //This class borrows ideas from linear algebra concepts of scalars, vectors 
    //and matrices -- all generalized in into rank-n tensors, where scalars are
    //rank-0 
    class tensor extends driver {
        type;
        //
        constructor(type, parent) {
            super(parent);
            this.type = type;
        }
        //Type guard that tests value for a vector
        static is_vector(value) {
            //
            //An empty array is considered a vector
            if (Array.isArray(value) && value.length === 0)
                return true;
            //
            return Array.isArray(value) && this.is_basic_value(value[0]);
        }
        //Type guard for a matrix that tests if value is a matrix
        static is_matrix(value) {
            //
            return Array.isArray(value) && Array.isArray(value[0]);
        }
        //Returns the axis source of a tensor by first getting its object data
        // then using the object driver to deduce the axes
        async deduce_axis_source(dim) {
            //
            //Get the data in object format
            const objdata = await this.get_data();
            //
            //Use the data to create a new driver of object
            const ds = { type: 'obj', obj: objdata };
            //
            //Use the data to create a new driver of object
            const driver_obj = drivers.driver.create(ds, this.parent);
            //
            //Return the desired data source
            const source = await driver_obj.deduce_axis_source(dim);
            //
            //Adjust the axis for default axis situations
            const adjusted_source = this.adjust_axis_source(dim, source);
            //
            return adjusted_source;
        }
        //Adjust the axis for default axis situations
        adjust_axis_source(dim, source) {
            //
            //Depending on the rank of this tensor...
            switch (this.type.rank) {
                //
                //Both axis of a scalar are associated with an undefined axis source
                case 0: return undefined;
                //
                //The row side of a row vector is undefined; otherwise we return
                //the unadjusted source 
                case 1: return dim === 0 ? undefined : source;
                //
                //The axis of a matrix need no adjustment
                case 2: return source;
            }
        }
        //Construct the driver data object depending on the rank of this tensor
        async get_data() {
            //
            //Define the desired output
            let matrix;
            //
            //Compile output, depending on the rank of the tensor
            switch (this.type.rank) {
                //
                //For scalars...
                case 0: return { 'null': { 'null': this.type.scalar } };
                //
                //For roe vectors....
                case 1:
                    //
                    //Compile the matrix object of values, starting with an empty first row
                    matrix = { 'null': {} };
                    //
                    //Fill the the first row of the matrix with indexed values
                    this.type.vector.forEach((value, i) => matrix['null'][String(i)] = value);
                    //
                    return matrix;
                //
                //For matrices....    
                case 2:
                    //
                    //Start with an empty matrix
                    matrix = {};
                    //
                    //Get the double array of values
                    const valuess = this.type.matrix;
                    //
                    //Loop through the input to construct the desired matrix
                    valuess.forEach((values, i) => {
                        //
                        //Create an empty row, at the i'th index
                        matrix[String(i)] = {};
                        //
                        //Save the value at the i,j'th indices
                        values.forEach((value, j) => matrix[String(i)][String(j)] = value);
                    });
                    //
                    //Start with an  empty pair of axis
                    const values = [[], []];
                    //
                    //Fill up the row axis
                    valuess.forEach((_, i) => values[0].push(String(i)));
                    //
                    //Use the balance assumption and the first row to fill up the column axis
                    valuess[0].forEach((_, j) => values[1].push(String(j)));
                    //
                    return matrix;
            }
        }
    }
    drivers.tensor = tensor;
    //    
    //The idea of an indexed array is borrowed from PHP. This is a special case 
    //of the column indices of this source being the same as the array values
    class indexed_array extends driver {
        values;
        label;
        //
        constructor(values, 
        //
        parent, 
        //
        //Optional index field associated with the values
        label) {
            super(parent);
            this.values = values;
            this.label = label;
        }
        //Convert an array of basic values to an object matrix. For example:-
        //['a', 'b', 'c']
        //converts to
        //{student:{a:'a', b:'b', c:'c'}}
        //where student is the name of the indexing field
        async get_data() {
            // 
            // Get the row index;  it  is the same as the of the current index
            const row = this.label.name;
            //
            //Start with a result that has only one entry indexed by the field name
            const result = { [row]: {} };
            //
            //Loop thru the vector values and add each one of them to the result.
            for (const value of this.values) {
                //
                //The column index is the string version of the value
                const col = String(value);
                //
                //Save the value in the result 
                result[row][col] = value;
            }
            //
            //Return the result    
            return result;
        }
        //The row axis of a indexed array has a mark of 0. The column axes comprises
        //of the row values -- all belonging to the same subject
        async deduce_axis_source(dim) {
            //
            //An indexed array has an undefined row axis
            if (dim === 0)
                return undefined;
            //
            //An indexed array is similar to an ordinary array, except that the indices
            //of the colum axis are the array values themselves, rather than the 
            //position derived numeric indices
            return { type: 'values', label: this.label, values: this.values };
        }
    }
    drivers.indexed_array = indexed_array;
    //
    ////The source models data that matches the obj<basic_value> format a plus a 
    //pair of axis that assumes that the columns are not balanced, i.e., you 
    //have to visit all the column keys in the matrix
    class driver_obj extends driver {
        data;
        constructor(data, parent) {
            super(parent);
            this.data = data;
        }
        //
        //The driver matrix of a this data source is ready
        async get_data() { return this.data; }
        //The row axis of obj data matches the keys of the matrix; those of the
        //column axis are extracetd by visiting all the keys in the matrix
        async deduce_axis_source(dim) {
            //
            //The field for labeling the value sof this axis is named null
            const label = new field('null', [], this);
            //
            if (dim === 0) {
                //
                //The values of teh row axis are the keys of the driver
                const values = Object.keys(this.data);
                //
                //Compile an axis of values without the indexing field
                return { type: 'values', label, values };
            }
            //
            //Get the column seeds; they are formed from the keys of all the rows. 
            //
            //Start with an empty set of column strings, to ensure that the result
            //is unique
            const colset = new Set();
            //
            //Loop thru the rows keys of the driver
            for (const r in this.data) {
                //
                //Loop thru the column keys of each row
                for (const c in this.data[r]) {
                    //
                    //Add the name to the set of columns (without repetition)
                    colset.add(c);
                }
            }
            //
            //Convert the set of basic values to an array
            const values = [...colset];
            //
            //Return the row axis source as a list of values with no subject
            return { type: 'values', label, values };
        }
    }
    drivers.driver_obj = driver_obj;
    //
    //A driver data source derived from the axis of a homozone. This source is 
    //important for drawing margin zones such as creators and reviewers of a homozone
    class driver_axis extends driver {
        dim;
        //
        //NB. Homozone is the one whose axes are being considered. The parent
        // is a view that allows this driver to participates in the view hierarchy
        constructor(dim, base, parent) {
            super(parent);
            this.dim = dim;
            this.base = base;
        }
        //
        //Use the underlying homozone to return the source of axis for this 
        // homozone driver
        async deduce_axis_source(dim) {
            //
            //Get the source of the axis for the underlying homozone
            const hsource = this.base.driver.axes_source[dim];
            //
            //If the requested dimension matches that of this axis then 
            // return the axis of the underlying homozone's driver. NB. The past
            // procedure of initializing the underlying homozone then retrieving 
            // its source of axes was found to be a problem during pagination
            if (dim === this.dim)
                return hsource;
            //
            //..otherwise create an axis orthogonal to dim; it has 1 null tick 
            // mark and shares the same label as this axis
            //
            //Get the label field to be associated with this driver's axis
            const label = await this.extract_label(hsource);
            //
            //Compile the desired null tick marked axis
            const result = { type: 'values', values: [null], label };
            //
            //Return the source
            return result;
        }
        //
        //Extract the label from an axis source. Only the axis of values, seeds 
        // and driver axis are useful for this exercise
        async extract_label(source) {
            //
            //If the source type is a not defined, then the label is undefined
            if (!source)
                return;
            //
            //If the source is an array (of basic values) then the label is undefined
            if (Array.isArray(source))
                return undefined;
            //
            //Depending on the type of source...
            switch (source.type) {
                //
                //If the source is an axis of values or seeds, then return the label 
                case 'values':
                case 'seeds': return source.label;
                //
                //If the source is that of an another axis, then extract the
                //label from the underlying source
                case 'axis':
                    //
                    //Get the axis source of the underlying homozone
                    const source2 = source.base.driver.axes_source[source.dim];
                    //
                    //Extract and return the label from the new source 
                    return this.extract_label(source2);
            }
        }
        //
        //Convert the values of the underlying axis to a matrix object
        async get_data() {
            //
            //Get the base drivers axis source
            const axis = this.base.driver.axes[this.dim];
            //
            //Return an empty object if there is no data
            if (!axis)
                return {};
            //
            //Get the matrix associated with the axis 
            const matrix = await axis.get_matrix();
            //
            //Ordinarily the resulting data is a row vector. If the dimension of
            // this driver is 0 then thh data should be transposed
            return this.dim === 0 ? this.transpose_obj(matrix) : matrix;
        }
    }
    drivers.driver_axis = driver_axis;
    //
    //This data source is the root of all other sql-derived souces 
    class sql_driver extends driver {
        sql_stmt;
        row_index_cname;
        dbname;
        //
        //The sql string of this driver before without taking pagination into 
        //account
        sql;
        //
        // SQL column data, derived from SQL metadata, used for constructing the 
        // column axis.
        fields;
        //
        constructor(
        //
        //The sql statement
        sql_stmt, 
        //
        //The name of the column used for indexing the row axis
        row_index_cname, parent, dbname) {
            super(parent);
            this.sql_stmt = sql_stmt;
            this.row_index_cname = row_index_cname;
            this.dbname = dbname;
            //
            //Add the dbname to the driver optopns so that it is vsible in the
            // view hierarchy. NB. The constructor driver options override the 
            // dbname
            this.options = { dbname, ...this.options };
        }
        //
        //Override the default driver initialization to build metadata that is 
        //needed for constructing the column axis
        async deduce_axes_sources() {
            //
            //Get the sql string by compiling the that statement for this driver
            this.sql = this.compile_sql_stmt();
            //
            //If a dbname is available, then use it to initialize a sql driver 
            //database
            if (this.dbname)
                this.dbase = await this.open_dbase(this.dbname);
            //
            //Use the metadata set the fields
            this.fields = await this.init_fields();
            //
            //Continue with the default initialization of the data and axes 
            // sources
            const source = await super.deduce_axes_sources();
            //
            //Update the driver options, so that we can access column metadata
            //via search options
            this.options = {
                //
                //The database name
                dbname: this.dbname,
                //
                //The tick options
                ticks: this.fields.map(metadata => metadata.tick_option()),
                //
                //The options passed via the driver constructor (overwriting any
                //other existing ones)
                ...this.options
            };
            return source;
        }
        //
        //Returns the sql statement of this driver as a string
        compile_sql_stmt() {
            //
            //Get the driver statement
            const stmt = this.sql_stmt;
            //
            //If the statement is a ready string, return it
            if (typeof stmt === 'string')
                return stmt;
            //
            //If the statement is a select object then return its string version
            //assuming the select is already initialized
            if (stmt instanceof sql.select)
                return stmt.toString();
            //
            //At this point this must be an unknown statement
            throw new mutall_error(`The sql statement type '${typeof stmt}' is unknown`);
        }
        //
        //Returns the collection of fields associated with the given sql
        async init_fields() {
            //
            //Get the database for this query, directly or indirectly
            const dbname = this.get_dbase().name;
            //
            //Get the raw sql column metadata; it is the data needed for constructing 
            //the column axis
            const result = await this.exec_php('database', [dbname, false], 'get_column_metadata', [this.sql]);
            //
            //Check that required  columns for constructing drivers and axes are
            //indeed found in the metadata
            for (const cname of this.required_columns()) {
                if (result.find(metas => metas.name === cname))
                    continue;
                else
                    throw new mutall_error(`Column name '${cname}' is not found in the sql '${this.sql}'`);
            }
            //
            // Convert an array of metadata interfaces into class instances.  
            // This process asynchronously transforms column names into actual 
            // database columns, so direct array mapping cannot be used.
            //
            //Start with an empty list  
            const fields = [];
            //
            //For each metadata interface produce add a class to the list
            for (const metadata_interface of result) {
                //
                //Deduce a database column from the metadata
                const Metadata = await field.parse(metadata_interface, this);
                //
                //Save the column
                fields.push(Metadata);
            }
            //
            //Return the metadaa clases
            return fields;
        }
        //
        //Use the given column name to formulate a query for returning the 
        //axis values
        async get_axis_values(cname) {
            //
            //Use the given sql to formulate a sub-sql for retrieving the unique 
            //values of the given column
            const sql2 = `select distinct \`${cname}\` from (${this.sql}) as mysql`;
            //
            //Compile the axis values
            //
            //Search for the database in this context
            const dbname = this.get_dbase().name;
            //
            //Execute the sub-query to retrieve the values for the axis
            const fuels = await this.exec_php('database', [dbname, false], 'get_sql_data', [sql2]);
            //
            //Now map the fuels to the values
            const values = fuels.map(fuel => fuel[cname]);
            //
            //Return the values
            return values;
        }
        //Returns the options to be associated with a values-based axis of an sql
        //based driver
        get_axis_options(cname) {
            //
            //Start by finding the field of this sql that matches the named 
            //column
            const field = this.fields?.find(field => field.name === cname);
            //
            //It is an error if the indexing field cannot be found
            if (!field)
                throw new mutall_error(`Field named '${cname}' is not found`);
            //
            //Compile the axis options, starting with the subject
            const axis_options = { labels: field.labels };
            //
            //Add the field options, if any, to those of the axis
            if (field.options)
                Object.assign(axis_options, field.options);
            //
            //Return the axis options
            return axis_options;
        }
        //
        //Convert fuel to, obj<basic_value>, the data that drives a homozone. The 
        //row indices come from the given field and the column indices are already 
        //part of the fuel. The row_index coumn is not part of the output 
        //object....this has been repealed. You can hide teh indexing column if 
        //you dont want it
        convert_fuel_2_obj(fuels, row_index) {
            //
            //Start with an empty result object
            const result = {};
            //
            //Loop thru all the rows of the fuels to create driver rows
            for (const fuel of fuels) {
                //
                //Destructure the fuel type
                //type fuel = Array<{[cname:string]:basic_value}>;
                //
                //Create an empty driver row
                const r = {};
                //
                //Loop thru all the key columns of the row
                for (let col in fuel) {
                    //
                    //Ignore the column that matches the row index. 
                    if (col === row_index)
                        continue;
                    //
                    //Get the column's value
                    const bvalue = fuel[col];
                    //
                    //Extract the actual basic value, in case bvalue is a friend
                    const value = this.extract_value(col, bvalue);
                    //
                    //Save the cell value
                    r[col] = value;
                }
                //
                //Get the name of the given field to get a row index key
                const value = fuel[row_index];
                //
                //Its an error if  the indexed column is not found
                if (value === undefined)
                    return new mutall_error(`No value found for row index '${row_index}'`);
                //
                //Convert the basic value to a string key, so we can use it for indexing 
                //purposes
                const key = String(value);
                //
                //Use the key to save the new row, r, into the result
                result[key] = r;
            }
            //
            return result;
        }
        //Extracting a value from a basic value is important for entities. They
        //overide this method to take care of friends, i.e., values that are 
        //[pk. friend] pairs. By default, this method does nothing
        extract_value(cname, value) {
            return value;
        }
    }
    drivers.sql_driver = sql_driver;
    //
    //Modelling data genetayed by executing an sql via the get_sql_data method
    class sql_fuel extends sql_driver {
        row_index0;
        //
        constructor(
        //
        //The sql of fuel  can be left undefined until initializetiontime
        sql_input, 
        // 
        //If the row index is undefined, then the first column of the sql
        //input statement will be assumed to be the row index
        row_index0, parent, dbname) {
            //The column used for formulating the row axis is provided
            super(sql_input, row_index0, parent, dbname);
            this.row_index0 = row_index0;
        }
        // Returns the name of the column to be used as the row index.
        // This is either the user-supplied value (if provided) or the first field
        // in the SQL statement by default.
        get row_index() {
            //
            // Return the explicit row index provided via the constructor.
            if (this.row_index0)
                return this.row_index0;
            //
            // Otherwise, use the name of the first field in the SQL statement.
            return this.fields[0].name;
        }
        ///
        // Convert the row index name into its corresponding database column.
        //
        // Maintain a private cache for the resolved row index column to 
        // avoid recalculating it on subsequent accesses.
        #row_index_col;
        //
        // Retrieve the row index column, either from the cache (private storage) 
        // or by computing it from metadata.
        get row_index_col() {
            //
            // If the column is already cached, return it.
            if (this.#row_index_col)
                return this.#row_index_col;
            //
            // Compute the column from metadata.
            //
            // Resolve the column and its alias from the row index name.
            // No default table is assumed. Ignore the alias.
            const [col, alias] = this.get_metadata_col(this.row_index);
            //
            // Cache the resolved column and return it.
            return this.#row_index_col = col;
        }
        //
        //The row index column, if explicily provided, must be available in the
        // fuel sql; otherwise it will be derived from the first column of the sql
        required_columns() {
            return this.row_index0 ? [this.row_index0] : [];
        }
        //Modelling data generated by executing a query (using the get_sql_data method)
        //The data matrix is obtained by converting the fuel to obj<basic_value>; the
        //column axis is derived from metadata; the row from the named row index column
        async get_data() {
            //
            //Search the neighbourhood for a database
            const dbname = this.get_dbase().name;
            //
            //Add limit and offset to the current sql if pagination is on
            const sql = this.get_paginated_sql();
            //
            //Execute the sql to get the fuels, i.e., data to be tabulated
            const fuels = await this.exec_php('database', [dbname, false], 'get_sql_data', [sql]);
            //
            //Convert the fuels from array to obj of type basic
            const matrix = this.convert_fuel_2_obj(fuels, this.row_index);
            //
            if (matrix instanceof mutall_error)
                throw new mutall_error(`${matrix.message} in source ${this.constructor.name}`, this.sql);
            //
            return matrix;
        }
        //
        //Add limit and offset to the current sql if pagination is required; 
        // otherwise we return the raw sql
        get_paginated_sql() {
            //
            //Get the raw sql. It mut be defined by this time
            const sql = this.sql;
            //
            //Get the pagination option, e.g., {size: 50, pages: 3}
            const pagination = this.parent.options?.paginated;
            //
            //If pagination is not required, then return the raw sql
            if (!pagination)
                return sql;
            //
            //The rows the parent homozone keeps, if it scrolls both ways, e.g.,
            //{start: 50, rows: 150} for visits 51 to 200
            const window = this.parent.window;
            //
            //Where they start, e.g., 50; the first row if there is no window
            const start = window?.start ?? 0;
            //
            //Whether a page is being added below the rows loaded (a more cycle)
            const adding = this.parent.cycle.type === 'more';
            //
            //Get the sql limit: the rows the window keeps when it is redrawn,
            //e.g., 150; otherwise a page, e.g., 50
            const limit = !adding && window ? window.rows : pagination.size;
            //
            //Get the sql offset: when adding a page, the first row after those
            //loaded, counted from the window's start, e.g., 50 + 150 = 200 for
            //the page after visits 51 to 200; otherwise the window's start
            const offset = adding
                ? start + this.parent.effective_size[this.parent.orientation]
                : start;
            //
            //Use the limit and offset to constrain the sql
            return `
                select
                    x.*
                from
                    (${sql}) as x
                limit ${limit}
                offset ${offset}        
            `;
        }
        //
        // Override the SQL version to handle undefined SQL statements. Under
        //what circumstances is the sql_stmt not defined? Ans: When e.g., we are
        //paginating, the limits of the sql may not be known  
        compile_sql_stmt() {
            //
            // If the SQL statement is undefined, return a query that uses the
            // row index to construct an SQL statement that produces an empty
            // result.
            if (this.sql_stmt === undefined)
                return `
                select 
                    # The row index column (eventually hidden)
                    ${this.row_index} as \`${this.row_index}\`, 
                    #
                    # The only output column will contain a null value    
                    null
                from
                    ${this.row_index_col.entity}    
                where false`;
            //
            // Otherwise, return the SQL based on the driver's statement.
            return super.compile_sql_stmt();
        }
        //
        //Get the axis source of an sql driver, depending on the given direction
        //and the orienttaion of tehparent homozone 
        async deduce_axis_source(dim) {
            //
            //Isolate the row index field from the others
            const [index, remainder] = this.isolate_row_index_field();
            //
            //If this is the header axis, then the return the seed axis, 
            //excluding the indexing field -- unless explicitly requested
            if (dim === 1) {
                //
                //Remove the row index field from the display if there is no resquest
                // to show it
                const fields = 
                //
                //If the row indexing column is explicitly requested...
                this.parent.options?.show_row_index
                    //
                    //...then include it in the seeded axis
                    ? this.fields
                    //
                    //...otherwise exclude it
                    : remainder;
                //
                //Return the seeded axis; there is no labeling field    
                return { type: 'seeds', index, label: undefined, fields: fields };
            }
            //
            //dim ===0    
            //
            //Compile and return the values-based axis row axis
            //
            //The row axis values are obtained from executing a query based on
            //the row_index property
            const values = await this.get_axis_values(this.row_index);
            //
            //Get the axis options are read from the sql metadata
            const options = this.get_axis_options(this.row_index);
            //
            //Compile the values axis. The labeling field is the same as the the
            //indexing one
            return { type: 'values', label: index, values, options };
        }
        //
        //Isolate the row indexing field from the rest of the sql metadata
        isolate_row_index_field() {
            //
            //Use the row index column name to find the required metadata
            const i = this.fields.findIndex(field => field.name === this.row_index);
            //
            //The row index name must be part of the sql's metadata
            if (i === -1)
                throw new mutall_error(`Field named '${this.row_index}' is not found`);
            //
            //Get the row indexing field
            const field = this.fields[i];
            //
            //Extract the remaining fields
            const remainder = [...this.fields.slice(0, i), ...this.fields.slice(i + 1)];
            //
            //Return the result
            return [field, remainder];
        }
        //
        //Use the given column name to formulate a query for returning the 
        //axis values
        async get_axis_values(cname) {
            //
            //Use the given sql to formulate a sub-sql for retrieving the unique 
            //values of the given column
            const sql2 = `select \`${cname}\` from (${this.get_paginated_sql()}) as mysql`;
            //
            //Compile the axis values
            //
            //Search for the database in this context
            const dbname = this.get_dbase().name;
            //
            //Execute the sub-query to retrieve the values for the axis
            const fuels = await this.exec_php('database', [dbname, false], 'get_sql_data', [sql2]);
            //
            //Now map the fuels to the values
            const values = fuels.map(fuel => fuel[cname]);
            //
            //Return the values
            return values;
        }
    }
    drivers.sql_fuel = sql_fuel;
    //
    //This source is associated with a database entity. The column axis 
    //comprises of database columns and the row axis is formulated from the 
    //primary key values. NB. The editor query drives this data matrix
    class entity_driver extends sql_fuel {
        ename;
        //
        //The database entity that matches this source 
        schema_entity;
        //
        constructor(ename, dbname, parent) {
            //   
            //The sql of the sql_fuel is not known until later
            /*
             public sql:string|undefined,
             public row_index:cname,
             parent:homozone,
             source:driver_source,
             dbname?:string
            */
            //The row index is the primary key
            const row_index = ename;
            //
            const sql = `select * from ${ename}`;
            // 
            super(sql, row_index, parent, dbname);
            this.ename = ename;
        }
        //Override the normal driver initialization to obtain and set an sql 
        // tailored to handle foreign and primary keys
        async deduce_axes_sources() {
            //
            //Open the named database; this will throw an exception if the database
            //does not exist
            const dbase = await this.open_dbase(this.dbname);
            //
            //Extract the named entity
            this.schema_entity = dbase.entities[this.ename];
            //
            //Use the referenced table to obtain constructor parameters such as 
            // the editor sql and related options
            const [sql, options] = await this.get_editor_parameters();
            //
            //Save the options and the sql;
            this.sql = sql;
            //
            //Expand the parent homozone options, so that the are found in the 
            //view hierarchy. NB. The incoming options take precedence
            this.options = { ...options, ...this.options };
            //
            //Now do the general initialization
            return await super.deduce_axes_sources();
        }
        //
        //Get the sql based on the referenced table to support editing of this
        //foreign key
        async get_editor_parameters() {
            //
            //Describe the given entity, focusiing on the resulting sql
            const result = await this.exec_php('editor', [this.ename, this.dbname], 'describe', []);
            //
            //The desired sql is the 3rd parameter
            const sql1 = result[2];
            //
            //Modify the sql to make it suitable to drive the editor
            const sql = this.modify_sql(result[1], sql1);
            //
            //Collect the options to support writing the data generated by the sql to
            //a database
            const options = this.get_options(result[1]);
            //
            //Return teh modified version of the sqql
            return [sql, options];
        }
        ;
        //Modify the sql resulting from an editore description to make it fit for
        //driving a foreign key editor. In particular, the primary key column will
        //be split into 2 parts: the real primary key and a friend
        modify_sql(cnames, sql_in) {
            //
            //Destructure the column names to obtain the primary key colun and the rest
            const [ename, ...rest] = cnames;
            //
            //The primary key expression is the first componnet of the primary field
            //in the sql. The field has a tuple such as [4,' kaps/4/2023']  
            const pk = `${ename}->>'$[0]' as ${ename}`;
            //
            //The friend is the second component
            const friend = `${ename}->>'$[1]' as ${ename}_friend`;
            //
            //The rest of the fields remain teh same
            const others = rest.join(', ');
            //
            const sql_out = `
            with 
                editor as (
                    ${sql_in}
                )
                select 
                    ${pk}, 
                    ${friend}, 
                    ${others}
                from
                    editor        

        `;
            //
            //Return the resulting sql
            return sql_out;
        }
        //Collect the options to support writing the data generated by the sql to
        //a database
        get_options(cnames) {
            //
            //Destructure the column names to obtain the primary key column and the 
            // rest
            const [ename, ...rest] = cnames;
            //
            //Collect the tick options
            //
            //Define the tick option for hiding the friend
            const hide_friend = [`${ename}_friend`, { hidden: true }];
            //
            //Collect the primary key tick label
            const primary_label = [ename, {}, [undefined, ename, ename]];
            //
            //Map the rest of the columns to their matching labels
            const other_labels = rest.map(cname => this.map_cname_2_label(cname));
            //
            //Use the ticks option to collect labels to be associated with the
            //colummn names
            const options = {
                ticks: [
                    hide_friend,
                    primary_label,
                    ...other_labels
                ]
            };
            //
            return options;
        }
        //Map a column name to its matching label; foreign keys should be mapped to
        //their corresponding referenced entities
        map_cname_2_label(cname) {
            //
            //Get the named column
            const col = this.schema_entity.columns[cname];
            //
            //Prepare to collect a zone label (not questionnaire)
            let label;
            //
            //If the column is foreign the its ename is that of the referenced table
            //Take care of looped relations
            if (col instanceof foreign) {
                //
                //Destructure the referenced table
                const { ename, dbname } = col.ref;
                //
                //If the column is hierarchical, then provide an alias
                const alias = col.is_hierarchical() ? [0] : [];
                //
                //NB. The column is the primary key of the referenced table
                label = [undefined, ename, ename, dbname, alias];
            }
            //
            // This is an attribute. Primary keys must have been taken care of earlier
            else {
                label = [undefined, cname, this.ename, this.dbname, []];
            }
            //
            //Compile the tick option
            const tick_option = [cname, {}, label];
            //
            return tick_option;
        }
        //Initialize the aliased columns:a collection of aliased columns, 
        //indexed by column mname
        async init_fields() {
            //
            //Start with an empty list off aliased columns
            const result = [];
            //
            //Build the aliased columns
            for (const cname in this.schema_entity.columns) {
                //
                //Get the named column
                const col = this.schema_entity.columns[cname];
                //
                //Get the name of a column
                const fname = col.name;
                //
                //Compile the raw materials needed for making pollen from this column
                const Ipollen = { col, alias: [], glue: undefined, genesis: this };
                //
                //Compile the fields
                const Field = new field(fname, [Ipollen], this, {});
                //
                //Add the column to the list
                result.push(Field);
            }
            ;
            //
            //Derive the metadata for the primary key friend.
            const pkfriend = new field(`${this.schema_entity.name}_friend`, [], this, {});
            //
            //Add the new primary key friend
            result.push(pkfriend);
            //
            //Return the metadata result
            return result;
        }
    }
    drivers.entity_driver = entity_driver;
    //This kind of data was the motivation for tabulation as it is not very
    //easy to sport the underlying patterns
    class sql_long extends sql_driver {
        row_index;
        col_index;
        basic_values;
        //
        //The parameter names refer to the columns of the query which provide:-
        //-the array of values that form the row axis
        //-the array of values that form the column axis
        //-the (basic) values to be tabulated
        constructor(sql_input, row_index, col_index, 
        //
        //Field name used for associateing the intersects of a this sql with fields
        basic_values, 
        //
        parent, dbname) {
            //The row index of the query is the column named row
            super(sql_input, row_index, parent, dbname);
            this.row_index = row_index;
            this.col_index = col_index;
            this.basic_values = basic_values;
        }
        //Override the initialization process so we can set the intersect field
        //of the underlying homozone, using the basic_value column
        async deduce_axes_sources() {
            //
            //Perform the default initialization
            const source = await super.deduce_axes_sources();
            //
            //Get the basic field
            const intersect = this.fields?.find(field => field.name === this.basic_values);
            //
            //It is an error if the basic field is undefined
            if (!intersect)
                throw new mutall_error(`The field of basic values, '${this.basic_values}', is not found`);
            //
            //Set the intersect of the underlying homozone
            this.parent.intersect = intersect;
            //
            return source;
        }
        //The following columns are required for defining the driver and axes source
        //of a long sql
        required_columns() {
            return [this.row_index, this.col_index, this.basic_values];
        }
        //Convert raw column metadata to processed versions columns. This would have
        //been a simple mapping were it not for the asynchronous question
        async convert_metadata_2_fields(raws) {
            //
            //Start with an empty list of processed metadata
            const result = [];
            //
            //Loop through all the metadata, conveting them to aliased columns
            for (const raw of raws) {
                //
                //Parse the raw metadata
                const Metadata = await field.parse(raw, this);
                //
                //Add the processed metadata to the result
                result.push(Metadata);
            }
            //
            //Return the result
            return result;
        }
        //
        //Get the data matrix from an sql that produces data in a long format, as a 
        //cross tabulation of basic values by row and column names. The names refer
        //to the columns of the query which provide:-
        //-the array of values that form the row axis
        //-the array of values that form the column axis
        //-the (basic) values to be tabulated
        async get_data() {
            //
            //Change the input sql to one that fits the 'sql.obj' format
            const sql = `
            with
                #Wrap the incoming sql as a CTE
                sql_in as (
                    ${this.sql}
                ),
                #Group by rows using the column name for indexing
                myrows as(
                    select
                        \`${this.row_index}\`,
                        json_objectagg(\`${this.col_index}\`, \`${this.basic_values}\`) as measurement
                    from
                        sql_in
                    group by
                        \`${this.row_index}\`

                )
            #
            #Group by everything using the row name for indexing 
            select
                json_objectagg(\`${this.row_index}\`, measurement)
            from 
                myrows
            `;
            //
            //Get the matrix component of driver for the source and discard the axes
            const matrix = await this.retrieve_data(sql, this.dbname);
            //
            //Standardise the result; if the get_data retirns null, return an empty 
            //object
            return matrix ?? {};
        }
        //
        //The source of data for axes of a long sql are distinct values with 
        //common subjects. The axis options are determined by the row and column
        //indexing names and the metadata for the sql 
        async deduce_axis_source(dim) {
            //
            //Select the column name (of distinct values) to select, depending 
            //on the orientation of the axis
            const cname = dim === 0 ? this.row_index : this.col_index;
            //
            //Get the labeling  field
            const label = this.fields?.find(field => field.name === cname);
            //
            //The indexing field is expected to be among the available fields
            if (!label)
                throw new mutall_error(`Field named ${cname} is not found; its needed for labeling purposes`);
            //
            //The values for the axis are obtained from executing a query based
            // on the named column
            const values = await this.get_axis_values(cname);
            //
            //Get the axis options are read from the sql metadata
            const options = this.get_axis_options(cname);
            //
            //Define the axis source of type values
            const source = { type: 'values', label, values, options };
            //
            //Return the axis source
            return source;
        }
    }
    drivers.sql_long = sql_long;
})(drivers || (drivers = {}));
export var root;
(function (root) {
    //Zone is a key tabulation component.
    class zone extends tabulator {
        //
        //The origin of this zone
        origin;
        //
        //Collection of all zones created by this application so that we can 
        // reference it later, e.g., during collection of seeded values, or other 
        // user defined processing when we need to access all the zones defined in
        //this application
        static collection = [];
        //
        //Which type of review: inital, repeat or more data from pagination
        cycle__;
        //
        //Is this zone transposed or not.
        transposed;
        //
        //The intersection observer to support pagination
        observer;
        //
        //Called after the observer has loaded (and shown) a further page of data.
        //Why: the zone that loads the page (a panel's organizer) is not the one
        //that knows about selections (the panel), so the panel needs a way to act
        //on new rows, e.g., to mark green the newly loaded patients of a ticked
        //clinic (without it, only the first 50 were marked)
        onmore;
        //
        //Whether the user has typed into this zone since it was last reviewed.
        //Why: a popup holding a zone, e.g., the tree view's node editor, checks it
        //before closing, so that unsaved inputs are written, not lost. The zone's
        //wrapper sets it on any input; a review resets it
        input_has_changed = false;
        //
        //A root zone has children, that are all homozones (in this version). A 
        // homozone has only itself as the child. A heterozone has many -- depending
        // on its plan. The children of a heterozone can be presented
        //in 2 sorting orders: by position in the plan and by the depth of dependency
        //The case for sorting by dependency is critial in a panel, where, if you recall, 
        // a panel is a homozone organized as a heterozone where the panel is part of the 
        // heterozone's layout. Some operations require the dependency sorting so 
        // that margins that epend on the panel are evaluated after the panel -- even 
        // though positionwise they come before the panel.
        children;
        //
        //Sentinel for supporting scrolling
        sentinel;
        //
        //The sentinel at the top of the table, e.g., of the visit panel. It loads
        //earlier rows when it comes into view, as the bottom one loads later rows
        //(see init_observer). Why: rows dropped as the window moved down are
        //needed again as the user scrolls back up
        sentinel_top;
        //
        //Whether a page is being loaded, or the window moved. Why: the observer
        //would otherwise start another load before the last one ends, e.g., while
        //the user keeps scrolling
        busy = false;
        //
        constructor(
        //
        // The parent view in the view hierarchy.
        // Required for resolving unknown variables and linking into the visual structure.
        parent, 
        //
        options) {
            //
            super(parent, options);
            //
            //Respect the users wish of whether this zone is transposed or not.
            // It is, if the th user so says, via the transposed option; otherwise it
            //is not
            this.transposed = options?.transposed ?? false;
            //
            //Initialize the current error handler
            error.handler.current = new error.handler(this);
            //
            //Save this zone in the collection
            root.zone.collection.push(this);
        }
        //
        //The current  pagination confulation
        pagination;
        //The string version of a zone is its id
        toString() { return this.id; }
        //
        //Review/Show this zone; the default cycle is the 'initial' one
        async review(cycle = { type: 'initial' }) {
            //
            //Reset the input change flag, as the zone now shows saved data, e.g.,
            //after the tree view's editor writes a new node
            this.input_has_changed = false;
            //
            // Initialize the tabulation system with the current data source.
            // This includes compiling options and setting up structures necessary 
            // for rendering the data correctly.
            await this.init(cycle);
            //
            // Transfer display data from the homozone drivers to the tabulation cells.
            // Each cell receives:
            // - `value`: to preserve the original (unmodified) state.
            // - `io.value`: to reflect the potentially edited state.
            // Data edits can be detected by comparing these two values.
            await this.display_data();
            //
            //Restore the state that was there before this zone was reviewed, for instance
            //selected cells before refresh show as selected cells after the refresh
            this.restore_state();
            //
            // If any errors occurred during the display process, report them.
            error.handler.current.report(this);
            //
            //After a redraw from outside the observer, e.g., a search or a tick,
            //look again at the sentinels, in case one is already in view
            if (cycle.type === 'repeat' && !this.busy)
                this.recheck();
        }
        //
        //Clear the table element that hard way, i.e., by detaching it frombody the 
        // anchor. In contrast, the soft way is to truncate the tBody section
        remove_table() {
            //
            //Get the anchor element
            const anchor = this.anchor;
            //
            //Assume there is a table  marked as a zone
            const table = anchor.querySelector('table.zone');
            //
            //Remove the table element, if it exists
            if (table)
                table.parentElement?.removeChild(table);
        }
        ///
        // Removes the given class name from all the elements of this zone's html table
        remove_class_name(class_name) {
            //
            // Select all elements that have the given class.
            const elements_nodes = this.table.element.querySelectorAll('.' + class_name);
            //
            // Convert the NodeList into an array for iteration.
            const elements = Array.from(elements_nodes);
            //
            // Remove the class from each element in the array.
            for (const element of elements)
                element.classList.remove(class_name);
        }
        //Initialize the zone system using the given data source if any. This 
        // parameter is definitely absent for heterozones. For homozones, it may or
        //may not be defined
        async init(cycle = { type: 'initial' }) {
            //
            //Save current cycle
            this.cycle__ = cycle;
            //
            //Initialize the children of a zone. NB. A homozone by definition has 
            //no children. In a heterozone, the child homozone specified in a plan 
            //are liked to the hetero zone via position property; the children property 
            // of the hetero zone  is also set
            if (this.cycle.type === 'initial')
                await this.init_children();
            //
            //Initialize the sources of this zone's drivers. Drivers are needed for 
            //deriving the data and axes of this zone. The  pagination requirements
            //are taken care of by a driver. In the case of sql_fuel, the driver
            //source sql is modified with a limit clause
            await this.init_driver();
            //
            //Initialize the raw axes sub-system. This creates and initializes the axes
            //and their ticks, so that we have the necessary information to compute
            //the zone sizes. In the pagination cycle, some axes are elongated
            await this.init_axes();
            //
            //Initialize the data in the various drivers. This step comes after axes
            //intialization as the data for some drives might come from the axes 
            await this.init_data();
            //
            //Initialize the zone effective sizes, based on their axes, so they dont 
            //chauring a phase
            this.effective_size = this.init_size();
            //
            //Initialize the zone origins using the zone sizes and assuming that the
            //first zone's origin is 0,0. Take pagination into account
            this.init_origins();
            //
            //Create a table to be associated with this zone and populate it with 
            // the rows and columns
            this.init_table();
            //
            //Initialize the pagination observer for the HTML table if the cycle is initial.
            //NB. The sentinel used for initiating pagination is placed after the table
            //has been drawn. Hence the placement of the pagination code here.
            if (this.cycle.type === 'initial')
                this.init_pagination();
            //
            //Initialize the pollination system
            await this.init_pollen();
            //
            //Create the zone cells indexing them using relative numbers and indexing
            //keys and map them to the HTML table cels. i.e., the tds. 
            await this.init_cells();
        }
        //
        //Initialize the pagination properties
        async init_pagination() {
            //
            //Set the pagination configurations
            this.pagination = this.get_pagination();
            //
            //Set which homozones are paginated. By default, a homozone is not paginated
            this.set_pagination();
            //
            //Set th intersection observer, if needed
            this.init_observer();
        }
        //
        // Tests whether two cycles are semantically equal
        are_cycles_equal(a, b) {
            //
            // If either cycle is undefined, they are equal only if both are undefined
            if (a === undefined || b === undefined) {
                return a === b;
            }
            //
            // Cycles of different kinds can never be equal
            if (a.type !== b.type) {
                return false;
            }
            //
            // The only cycle variant that carries additional state
            if (a.type === 'more') {
                //
                // Both a and b are guaranteed to be of type 'more' here
                return a.page_no === b.page_no;
            }
            //
            // 'initial' and 'repeat' cycles have no additional state
            return true;
        }
        //
        //Initialize the pagination observer, which loads rows as the user
        //scrolls. Why: a panel draws a page of rows at a time, e.g., 50 visits,
        //and the observer loads the others when they are needed:
        //- the bottom sentinel coming into view adds the next page or, once the
        //  zone keeps all the pages it may (see paginated.pages), moves the window
        //  down a page
        //- the top sentinel coming into view moves the window up a page, unless it
        //  starts at the first row
        //e.g., with pages of 50 and 3 kept, scrolling down shows visits 1-150, then
        //51-200; scrolling back up shows 1-150 again
        init_observer() {
            //
            //Without pagination there is nothing to observe
            if (!this.pagination)
                return;
            //
            //Load rows as the sentinels come into view
            this.observer = new IntersectionObserver(async (entries) => {
                //
                //The sentinels that have come into view, if any
                const seen = entries
                    .filter((entry) => entry.isIntersecting)
                    .map((entry) => entry.target);
                if (seen.length === 0)
                    return;
                //
                //Load one page at a time. Why: the user may keep scrolling while a
                //page loads, and two loads at once would mix their rows
                if (this.busy)
                    return;
                this.busy = true;
                //
                //Whether the rows change; they do not at the end or at the top
                let changed = false;
                try {
                    //
                    //The bottom sentinel loads later rows...
                    if (seen.includes(this.sentinel)) {
                        changed = await this.page_down();
                    }
                    //
                    //...and the top one earlier rows
                    else if (this.sentinel_top && seen.includes(this.sentinel_top)) {
                        changed = await this.page_up();
                    }
                }
                finally {
                    //
                    //Allow the next load, even if this one failed
                    this.busy = false;
                }
                //
                //If rows changed, look again: a sentinel still in view, e.g., in
                //a short panel, then loads more without the user scrolling. Why
                //only then: at the end of the rows, or at the top, it would
                //otherwise look again for ever
                if (changed)
                    this.recheck();
            }, {
                //
                //Use the viewport as the root, and react as soon as a sentinel is
                //20% visible
                root: null,
                threshold: 0.2
            });
            //
            //Watch the bottom sentinel; it must be available by now
            this.observer.observe(this.sentinel);
            //
            //Watch the top sentinel too, if any; transposed zones have none
            if (this.sentinel_top)
                this.observer.observe(this.sentinel_top);
        }
        //
        //Look again at whether the sentinels are in view, e.g., after a search
        //leaves the bottom sentinel of the visit panel in view. Why: the observer
        //only reports a sentinel coming into view, not one that is already there;
        //watching a sentinel afresh makes it report where the sentinel is now
        recheck() {
            //
            //Without an observer there is nothing to look at
            if (!this.observer)
                return;
            //
            //Watch each sentinel afresh...
            for (const sentinel of [this.sentinel, this.sentinel_top]) {
                //
                //...skipping a missing one, e.g., the top one of a transposed zone
                if (!sentinel)
                    continue;
                //
                //Stop and start watching it, which makes the observer report it
                this.observer.unobserve(sentinel);
                this.observer.observe(sentinel);
            }
        }
        //
        //The homozone whose rows are paginated, e.g., a panel's body (the
        //ventity) rather than its margins. Why: the window and the page size
        //belong to that homozone, while the observer belongs to its organizer
        get paged_zone() {
            return this.children?.by_position.find((zone) => Boolean(zone.options?.paginated));
        }
        //
        //Load the rows below those shown: add the next page until the window is
        //full, then move the window down a page, e.g., from visits 1-150 to
        //51-200. Why both: adding fetches only the new rows, while moving keeps
        //the panel to the window's size. Transposed zones, and zones that keep no
        //window (no paginated.pages), only add pages. Returns whether the rows
        //changed; they do not at the end of the rows
        async page_down() {
            //
            //The paginated zone and its paging, e.g., {size: 50, pages: 3}
            const zone = this.paged_zone;
            const paging = zone?.options?.paginated;
            //
            //Without a window, only add a page, as pagination always did
            if (!zone || !paging?.pages || zone.transposed) {
                return await this.add_page();
            }
            //
            //The rows loaded, and the most the window keeps, e.g., 100 and 150
            const loaded = zone.effective_size[zone.orientation];
            const most = paging.size * paging.pages;
            //
            //Add a page while the window is not full
            if (loaded < most) {
                return await this.add_page();
            }
            //
            //Otherwise move the window down a page, e.g., from start 0 to 50
            await this.slide((zone.window?.start ?? 0) + paging.size);
            //
            //The rows have changed
            return true;
        }
        //
        //Add the next page below the rows shown, then let the owner act on it,
        //e.g., mark its related rows green (see onmore). Returns whether rows were
        //added, e.g., true for visits 101-150, false past the last visit. Why: at
        //the end of the rows the observer must stop looking (see init_observer)
        async add_page() {
            //
            //The rows loaded so far, if paginated, e.g., 100
            const zone = this.paged_zone;
            const before = zone?.effective_size?.[zone.orientation] ?? 0;
            //
            //The next page number: one more than this zone's last one, if it has
            //added pages; otherwise the first
            const page_no = this.cycle.type === 'more' ? this.cycle.page_no + 1 : 1;
            //
            //Load the page
            await this.review({ type: 'more', page_no });
            //
            //Let the owner act on it, e.g., mark its related rows green
            await this.onmore?.();
            //
            //The rows loaded now, e.g., 150
            const after = zone?.effective_size?.[zone.orientation] ?? 0;
            //
            //Whether rows were added
            return after > before;
        }
        //
        //Load the rows above those shown, by moving the window up a page, e.g.,
        //from visits 51-200 to 1-150. Why: the rows dropped as the window moved
        //down are needed again as the user scrolls back up. Returns whether the
        //rows changed; they do not at the first row
        async page_up() {
            //
            //The paginated zone; without one there is no window
            const zone = this.paged_zone;
            if (!zone)
                return false;
            //
            //Its page size, e.g., 50; without one it is not paginated
            const size = zone.options?.paginated?.size;
            if (!size)
                return false;
            //
            //Where the window starts; at the first row there is nothing above
            const start = zone.window?.start ?? 0;
            if (start === 0)
                return false;
            //
            //Move the window up a page, but not above the first row
            await this.slide(Math.max(0, start - size));
            //
            //The rows have changed
            return true;
        }
        //
        //Show the rows from the given start, as many as the window keeps, with
        //the record at the top of the view kept in place, e.g., slide(50) shows
        //visits 51-200, and the visit that was at the top is still there. Why a
        //redraw rather than adding and dropping rows: zone numbers its rows,
        //cells and ticks from the first row shown, and a redraw rebuilds them all
        async slide(start) {
            //
            //The paginated zone; without one there is no window
            const zone = this.paged_zone;
            if (!zone)
                return;
            //
            //Its paging, e.g., {size: 50, pages: 3}; without it there is no window
            const paging = zone.options?.paginated;
            if (!paging)
                return;
            //
            //Hold the busy flag while the window moves, unless the caller holds it
            //already, e.g., the observer. Why: while the rows are replaced, the
            //sentinels report on the old rows, and their reports must be ignored
            const holds = !this.busy;
            this.busy = true;
            try {
                //
                //Note the record at the top of the view, and where it is. Why
                //before the redraw: the redraw replaces the rows
                const anchor = this.view_anchor(zone);
                //
                //Set the new window: from the given start, as many rows as the
                //pages kept, e.g., {start: 50, rows: 150}
                zone.window = { start, rows: paging.size * (paging.pages ?? 1) };
                //
                //Redraw the rows of the new window
                await this.review({ type: 'repeat' });
                //
                //Act on them, e.g., mark the related rows green
                await this.onmore?.();
                //
                //Put the noted record back where it was, if it is still drawn
                if (anchor)
                    this.restore_view(zone, anchor);
            }
            finally {
                //
                //Release the flag, if this call took it
                if (holds)
                    this.busy = false;
            }
        }
        //
        //The record at the top of the given zone's view, and its distance from the
        //top of the view, e.g., {key: '848', offset: -12}. Why: after the window
        //moves, the view is scrolled so that this record is where it was
        view_anchor(zone) {
            //
            //The top of the element that scrolls the rows, e.g., the panel
            const top = this.scroller().getBoundingClientRect().top;
            //
            //The highest record whose row ends below the top of the view. Why look
            //at every record: they are keyed by primary key, not in the order shown
            let best = undefined;
            for (const [key, row] of Object.entries(zone.cells_indexed ?? {})) {
                //
                //Where the record's row is; skip it if it is not drawn
                const box = Object.values(row)[0]?.td.parentElement?.getBoundingClientRect();
                if (!box)
                    continue;
                //
                //Skip a row that ends above the top of the view
                if (box.bottom <= top)
                    continue;
                //
                //Keep the highest row so far
                if (!best || box.top - top < best.offset)
                    best = { key, offset: box.top - top };
            }
            //
            //Return the record found, if any
            return best;
        }
        //
        //Scroll the view so that the noted record is again at the same distance
        //from its top, e.g., after visits 1-50 are dropped above it. Why: without
        //it, the rows would jump under the user as the window moves
        restore_view(zone, anchor) {
            //
            //The element that scrolls the rows, e.g., the panel
            const view = this.scroller();
            //
            //Where the noted record's row is now; nothing to do if it is not drawn
            const box = Object.values(zone.cells_indexed?.[anchor.key] ?? {})[0]?.td.parentElement?.getBoundingClientRect();
            if (!box)
                return;
            //
            //Scroll by how far the row has moved, e.g., by the height of the 50
            //rows added above it
            view.scrollTop += (box.top - view.getBoundingClientRect().top) - anchor.offset;
        }
        //
        //The element that scrolls this zone's rows: the nearest enclosing element
        //that scrolls vertically, e.g., the panel, otherwise the page. Why: the
        //view is measured and scrolled on it when the window moves
        scroller() {
            //
            //Look up from the sentinels' wrapper...
            let element = this.sentinel?.parentElement ?? null;
            while (element) {
                //
                //...for an element whose content scrolls vertically
                const overflow = getComputedStyle(element).overflowY;
                const scrolls = (overflow === 'auto' || overflow === 'scroll') && element.scrollHeight > element.clientHeight;
                if (scrolls)
                    return element;
                //
                //Otherwise try its parent
                element = element.parentElement;
            }
            //
            //Otherwise the page scrolls
            return this.document.scrollingElement ?? this.document.documentElement;
        }
        //
        //Sets the size of a zone, based on the (merged) axes
        effective_size;
        //
        // Reference to the local table instance.
        // This property is marked as `protected` to ensure controlled access.
        // External classes should interact with it only through the designated
        // getter and setter methods.
        table__;
        //
        // Create a HTML table and attach scrolling sentinels using
        // a stable, table-sized positioning context
        create_table() {
            //
            // Get the anchor element
            const anchor = this.anchor;
            //
            // Create a wrapper that defines the positioning context
            // and shrink-wraps the table
            const wrapper = this.create_element('div', anchor, {
                className: 'zone-wrapper'
            });
            //
            //Flag any typing in the table, e.g., a new node's name, so that a popup
            //holding this zone knows there are unsaved inputs
            wrapper.oninput = () => { this.input_has_changed = true; };
            //
            // Create the table inside the wrapper
            const table = this.create_element('table', wrapper, {
                className: 'zone'
            });
            //
            // Ensure tbody exists
            if (!table.tBodies[0]) {
                this.create_element('tbody', table);
            }
            //
            // Apply table layout if specified
            let layout;
            if (layout = this.search_option('table_layout')) {
                table.style.tableLayout = layout;
            }
            //
            // Create the sentinel inside the wrapper
            this.sentinel =
                this.create_element('div', wrapper, {
                    id: 'sentinel',
                    className: this.transposed ? 'horizontal' : 'vertical'
                });
            //
            //Create the top sentinel too, for loading earlier rows as the user
            //scrolls up (see init_observer). Transposed zones page by columns and
            //only add pages, so they have none
            if (!this.transposed) {
                this.sentinel_top = this.create_element('div', wrapper, { className: 'sentinel top' });
            }
            //
            return table;
        }
        //
        //Get the element where the table is to be anchored
        get anchor() {
            //
            //Use the document body if there is no user preferred anchoring element 
            if (!this.options?.anchor)
                return this.document.body;
            //
            //If the anchor is an element, then retrn it
            if (this.options.anchor instanceof HTMLElement)
                return this.options.anchor;
            //
            //The anchor is a css string: query the document
            const element = this.document.querySelector(this.options.anchor);
            //
            //The element must be a valid
            if (element)
                return element;
            //
            throw new mutall_error(`No element found with css '${this.options.anchor}'`);
        }
        //
        //Initialize the HTML table rows (tr) and columns(td)
        init_table() {
            //
            //Create the html table
            switch (this.cycle.type) {
                //
                //The traditional version..
                case 'initial':
                    //
                    //Clear the old remnants of a previous show
                    this.remove_table();
                    //
                    //Create a fresh zone table
                    this.table__ = { element: this.create_table(), zone: this };
                    break;
                case 'repeat':
                    //
                    // Get the table element used for representing this zone. It must exist
                    const element = this.table.element;
                    //
                    //For this version only the first `<tbody>` is used for the zone project
                    //Get it; It might not exist if this is the first time we are using it
                    const tbody = element?.tBodies?.[0];
                    //
                    // Clear the first tbody element if it exists.
                    if (tbody)
                        tbody.innerHTML = '';
                    break;
                case 'more':
                //
                //Leave the html table alone for the pagination case
            }
            //
            //Populate the html table. Take pagination into account
            switch (this.cycle.type) {
                //
                //The traditional version of puplating a table withut caring about
                // pagination.
                case 'initial':
                case 'repeat':
                    //
                    //Get the size of the table's zone; it must be known by bow
                    const size = this.effective_size;
                    //
                    //Destructure the size
                    const [rmax, cmax] = size;
                    //
                    //Define a tr for the table
                    let tr;
                    //
                    //Loop through all the rows to create rows and tds
                    for (let r = 0; r < rmax; r++) {
                        //
                        //Use the html element to create a table row, tr
                        tr = this.table.element.tBodies[0].insertRow();
                        //
                        //Insert as many tds as suggested by the size of columns
                        for (let c = 0; c < cmax; c++)
                            tr.insertCell();
                    }
                    break;
                case 'more': this.expand_table();
            }
        }
        //
        //Expand the table to take care of pagination in the appropriate dimension 
        expand_table() {
            //
            //Get the pagination configuration
            const { size, orientation, pos } = this.pagination;
            //
            //Get any homozone that is paginated
            const pages = this.children.by_position.filter(child => child.options?.paginated !== undefined);
            const page0 = pages[0];
            //
            //Get the ;ast size of the page
            const last_size = page0.last_size__[orientation];
            //
            //Calculate the orgin of the new table to be inserted
            const origin = last_size + page0.origin[orientation];
            //
            //Now expand the given table
            this.expand_table_contd(orientation, origin);
        }
        //
        //Expand the given table give the orientation and the origin  of the new table
        expand_table_contd(dim, origin) {
            //
            //Elogate the table, by adding more rows at the bottom
            if (dim === 0) {
                //
                //Define tthe tr to be observed
                let tr;
                //
                for (let r = origin; r < this.effective_size[0]; r++) {
                    //
                    //Inset a table row after r
                    tr = this.table.element.insertRow(r);
                    //
                    //Loop through all the zone columns and insert a cell
                    for (let c = 0; c < this.effective_size[1]; c++)
                        tr.insertCell();
                }
            }
            //
            //Widen the table, by adding columns to existing rows
            else {
                for (let r = 0; r < this.effective_size[0]; r++) {
                    //
                    //Get the tr matching the c'th column 
                    const tr = this.table.element.rows[r];
                    //
                    //Loop throw all the columns 
                    for (let c = origin; c < this.effective_size[1]; c++) {
                        //
                        tr.insertCell(c);
                    }
                }
            }
        }
    }
    root.zone = zone;
    //The axes of a zone
    class axis extends tabulator {
        dim;
        //
        constructor(
        //
        //The direction/alignment of the axis: 0=vertical/rowsise; 1 = horizontal/col
        dim, 
        //
        //The parent of a axis is a zone
        parent, 
        //
        options) {
            super(parent, options);
            this.dim = dim;
        }
    }
    root.axis = axis;
    //
    //A tick is a marker used for an axis. This idea is adapted from the away a 
    //graph is labeled with marks on the x-y axes which is similar to the way a table
    //is labeled (with row and column markers). 
    class tick extends tabulator {
        value;
        //
        //The string version of a tick depends on its mark
        get mark() { return String(this.value); }
        //    
        constructor(
        //
        //The identifier of a tick is a basic value, depending on the source
        //of the base axis
        value, 
        //
        //Ticks apply to both homo and hetero axes
        parent, options) {
            super(parent, options);
            this.value = value;
        }
    }
    root.tick = tick;
})(root || (root = {}));
//
//This class models a homogenous set of cells that can be accessed via a
//string-based coordinate system. NB. The zone is fully named, even though the
//namespace makes it unnceccasary, to give better debugging experience. A homozone
//can pollinate cells 
export class homozone extends root.zone {
    //
    //The source of data that drives this homozone cannot be determined at 
    // construction time as it needs to be compiled from a data source .
    driver;
    //
    //The raw row and column axes of this homozone. They are derived from either
    //explicit axes source or from the implied data source. Initially, they are 
    //the undefined
    axes_raw;
    //
    //The default axis is useful when this homozone is a html table owner, i.e., it
    //is not part of a heterozone plan, has no data and has no axis source, so 
    //a raw axis cannot be deduced. In that case this axis becomes handy.
    //Remember to initialize it when the axes are initialized.
    axes_default = [new homo.axis_default(0, this), new homo.axis_default(1, this)];
    //
    //A homozone is a set of cells indexed by a row and column id. Cell is a
    //panel that has a td element minimum. NB. The data of a homozone shares 
    //the same indexing system as the cells. See populate_shell_cells methods. 
    cells_indexed;
    //
    //The cells can alternatively be accessed using a numeric indexing system.
    //This allows us to access the cells by their row and column positions, e.g.,
    //when searching for seeds along axes
    cells_relative;
    //
    //A field containing pollinators that are associated with all the cells of
    //this homozone, typically initialized from an sql of type long. 
    intersect;
    //
    //Pollen (of this pollinator) created from compiling label options at this 
    // homozone level
    pollen = undefined;
    //
    //Home for shared methods of the Ipollinator interface
    pollinator = new pollinator(this);
    //
    // The current cell selection for this pane, used to support zone traversal.
    selection;
    //
    // This property is set when a homozone is incorporated into a heterozone, not
    //when we create a zone.
    position;
    //
    //Last size of this homozone, before it is elonaged for pagination purposes
    last_size__;
    //
    //Indicates whether this zone is paginated.  The default is that it is not
    is_paginated = false;
    //
    //The rows this homozone keeps, if it is paginated both ways: where they
    //start and how many, e.g., {start: 50, rows: 150} for visits 51 to 200.
    //Undefined means from the first row (see root.zone.slide). Why: a panel
    //scrolled far down then holds those rows only, not every row
    window;
    //
    //The name of this pollination agent, as required by the Ipollinator interface
    name = 'homozone';
    //
    // A homozone without a data source, parent, or options is referred to as a "glade".
    constructor(
    //
    // The source of data that drives this homozone. It may be incomplete, 
    //e.g., an sql_fuel without swl, but it must be known
    // If undefined (as in a glade), the it is assumed its null
    data_source = null, 
    //
    // The parent view in the view hierarchy.
    // Required for resolving unknown variables and linking into the visual structure.
    parent, 
    //
    // Optional configuration settings for the homozone's table behavior.
    options) {
        //
        // Initialize the base zone with the given parent, data source, and options.
        super(parent, options);
        //
        // Create the driver from the data source 
        this.driver = drivers.driver.create(data_source, this);
        //
        // Merge the driver's options into this homozone's options.
        // If both the homozone and driver define the same option, 
        // the homozone's value takes precedence.
        this.options = { ...this.driver.options, ...this.options };
    }
    //
    //Returns teh configulation settings of a root homozones
    get_pagination() {
        //
        //If the paginated option does not exist, then this zone has configuration 
        // settings
        if (!this.options?.paginated)
            return undefined;
        //
        //Com[ile and retirn the pagination settings
        return {
            size: this.options.paginated.size,
            //
            orientation: this.orientation,
            //
            //Put any number here; it does not matter
            pos: 1
        };
    }
    //
    //Set which homozones are paginated. By default, a homozone is not paginated
    set_pagination() {
        //
        //This root zone is paginated if there are configuration settings defined
        //at this level
        this.is_paginated = this.pagination ? true : false;
    }
    //
    //The extent to which this homozone depends on another. The higher the number
    //the more the dependency. This us important for sorting the children of a
    //heterozone, so that the least dependent ones are initialized first
    get dependency() {
        //
        //Get the base of this homozone's driver
        const base = this.driver.base;
        //
        //If the base is not defined, return 0;
        if (!base)
            return 0;
        //
        //Otherwise get the dependency of the base
        const d = base.dependency;
        //
        //Then add 1 and return the result
        return d + 1;
    }
    //Derived from the cycle__ property.
    get cycle() {
        //
        //For homozones with position, it is the cycle__ of the parent heterozone
        const cycle = this.position ? this.position.heterozone.cycle__ : this.cycle__;
        //
        //If the cycle is undefined, then it is then this is the initial phase
        return cycle ?? { type: 'initial' };
    }
    //
    // Retrieves the current table instance.
    // If not available locally, the lookup continues up the position hierarchy.
    get table() {
        //
        // If the table is defined at this level, return it immediately.
        if (this.table__)
            return this.table__;
        //
        // If no position is defined, the table cannot be resolved anywhere.
        if (!this.position)
            throw new mutall_error('No table is found in the position hierarchy');
        //
        // Destructure the position to extract the parent heterozone
        // and its coordinate data (coord is not used for table retrieval).
        const { heterozone, coord } = this.position;
        //
        // Delegate table retrieval to the parent heterozone.
        return heterozone.table;
    }
    //
    //Restore the state that was before this homozone was reviewed. Different 
    // homozones restore their own state by overriding this method
    restore_state() { }
    //
    //Higglight the requested row, thus simulating a click event on a cell
    //in this panel
    select_row(index) {
        //
        //Get the first visible column of this homozone.
        const cname = this.selection_cname;
        //
        //Get the row column index
        const [r, c] = this.orientate([index, this.orientation], cname);
        //
        //Retrieve the indexed cell
        const cell = this.cells_indexed?.[r]?.[c];
        //
        //The cell must be found
        if (!cell)
            throw new mutall_error(`Cell not found`);
        //
        this.onclick(cell);
    }
    //
    //Create pollen for this himozone from 2 sources:-
    // 1. user defined labels from the available options of this homozone pollinator. 
    // 2. the intersect field (if any) of the underlying long sql driver
    // This method is called at homozone initialization
    async create_pollen() {
        //
        //Create pollen from the user defined labels of this homozone agent
        const labels = await this.pollinator.create_udf_pollen();
        //
        //Create pollen from the intersect field, if any. Typically this field
        // is set by a data source of type sql long
        const intersects = this.intersect?.create_pollen(this);
        //
        //Combine the 2 sets of pollen
        return [...labels, ...intersects ?? []];
    }
    //
    //The ovule that a homozone pollinator selects for pollination is the reference
    //cell itself
    select_ovule(ref) { return ref; }
    ;
    //
    //Collect this as the only homozone of the homozone collection 
    *collect_homozones() {
        //
        yield this;
    }
    // 
    //Returns the first tick mark value on the axis that is orthogonal to that
    // of this homozone's orientation. That is the selection column.  homozone
    //must have at least one visible column. So this method must raeturn a value 
    get selection_cname() {
        //
        //Get the axis that is perpendicular to that of this homozone
        //
        //Get the orthogonal dim (orientation)
        const dimortho = this.axes[this.orientation].ortho;
        //
        //Get the orthogonal axis
        const axisortho = this.axes[dimortho];
        //
        //Return the first tick mark of the axis that is not hidden
        const mark = axisortho.get_1st_mark();
        //
        //The mark mark must exist
        if (mark === undefined)
            throw new mutall_error(`A homzone must have at least one visible column`);
        //
        return mark;
    }
    //
    //Collect cells for some specified record
    *collect_record_cells(record) {
        //
        //Get the axis that is orthogonal to the one of this record. That is the
        //one whose cells we should trace
        const orthoaxis = this.axes[record.axis.ortho];
        //
        //Loop through the ticks of the axis
        for (const tick of orthoaxis.ticks) {
            //
            //Get the cell that is at the intersection of a path through this cell
            //and the given tick
            const [row, col] = this.orientate([record.mark, record.dim], tick.mark);
            const cell = this.cells_indexed?.[row]?.[col];
            //
            //For debugging purposes, throw an error if the cell is not defined
            if (!cell)
                throw new mutall_error(`The cell at '${this.id}[${row}][${col}]' is not defined`);
            //
            //Collect the cell 
            yield cell;
        }
    }
    //
    //If a panel is not transposed then its natural orientation is row wise, i,e,
    //dim===0. This is important for retrieving the correct value to be associated
    // with the row indexing column. Panel interactions depend on these 2 quanties 
    // to formulate a selection condition to show selections on other sibling panels
    get orientation() {
        //
        //Get the transposed status
        const is_transposed = this.transposed;
        //
        //Return the rowwise orientation if the homozone is not transposed
        return !is_transposed ? 0 : 1;
    }
    //
    //The onclick event causes this cell to be selected as the default behaviour. 
    async onclick(cell, evt) {
        //
        //The user can override the onclick behaviour using a table option
        const override = this.search_option('onclick');
        if (override) {
            override(cell, evt);
            return;
        }
        //
        //Select the cell and its associated row; the associated column selection 
        // will be added in future
        cell.select();
    }
    //
    //Show the context menu on the clicked cell
    async oncontext_menu(cell, evt) {
        //
        //The user can override the context menu behaviour using an table option
        const override = this.search_option('oncontext_menu');
        if (override) {
            override(cell, evt);
            return;
        }
        //
        //Create a choices popup
        //
        //Administer to get a menu choice
        //
        //For now though...
        //
        //Log the cell itself
        console.log('cell=', cell);
        //
        //Log the given cell's signture that allows us to debug it. Copy and paste
        //this log and use it for conditional breaking 
        console.log('this.signature===', `'${cell.signature}'`);
        //
        //Log the available choices
        console.log('available_options=', this.available_options);
    }
    //    
    // On double-click, the default behavior sets this cell as the only active 
    // one on the page, allowing it to enter edit mode. This method also enables 
    // users to customize the event listener. 
    async ondblclick(cell, evt) {
        //
        //The user can also override the double click behaviour using a table option
        const override = this.search_option('ondblclick');
        if (override) {
            override(cell, evt);
            return;
        }
        //
        //Change the active cell. There is only one in the entire document
        //
        //Get the active from the this document
        const currents = this.document.querySelectorAll('.current');
        //
        //Clear the active cell highlight 
        currents.forEach(s => s.classList.remove('current'));
        //
        //Mark the given cell as active, thus opening it in edit mode
        cell.td.classList.add('current');
        //
        //Select the cell and its associated row
        cell.select();
        //
        //Transfer focus to the cell's io, if the io is defined
        if (cell.io)
            cell.io.focus();
    }
    //
    //Returns the definite axes of a homozone, if this is a standfalone homozone
    // Otherwise it retirns the net axis from the underlying heterozone
    get axes() {
        //
        //If this is a standalone homozone, then return its raw axes
        if (!this.position)
            return this.axes_raw;
        //
        //Destructure position to get the underlying heyerozone and the zone's
        //plan coordinates
        const { coord, heterozone } = this.position;
        //
        //Get the merged axes of this heterozone; must be defined by this time. 
        const axes_merged = heterozone.axes_merged;
        //
        //Extract the pair of axes that matches the reference homozone. That depends 
        //on her position in this parent plan. 
        const [r, c] = coord;
        //
        //Extract the desired axes from the merged versions
        const hetero_axes = [axes_merged[0][r], axes_merged[1][c]];
        //
        //Get the net homo axes from the hetero versions
        const net_axes = [hetero_axes[0].net, hetero_axes[1].net];
        //
        //Return the net homo-axes as the effective ones
        return net_axes;
    }
    //
    //To definitise an axis is to ensure that if the axis is not defined, the
    //the default one null tick version is returned instead.
    definitise_axis(dim, axis) {
        //
        //If the axis is definite, return it
        if (axis)
            return axis;
        //
        //..otherwise return the default version -- an axis of 1 null value
        return this.axes_default[dim];
    }
    //
    //Returns the effective size of a homozone as the number of ticks in the 
    // (effective) axes 
    init_size() {
        //
        //Assuming the ticks are already set
        return [
            //
            this.axes[0].ticks.length,
            this.axes[1].ticks.length
        ];
    }
    //
    //Returns the local size of a homozone as the number of ticks in the
    //local raw axis; it is useful when the effective size cannot be computed
    get local_size() {
        //
        //Assuming the ticks are already set
        return [
            //
            this.axes_raw[0].ticks.length,
            this.axes_raw[1].ticks.length
        ];
    }
    //
    // Initialize the driver source of this homozone by compiling the data source 
    // specifications and transposing them if requested.
    async init_driver() {
        //
        //Ignore unpaginated homozones in pagination mode, as they are not affected
        //by pagination
        if (!this.is_paginated && this.cycle.type === 'more')
            return;
        //
        // Initialize the driver's structural configuration—particularly its axes.
        await this.driver.init();
    }
    //
    //To initialize the children of a homozone... zone are iself
    async init_children() {
        //
        //The children of a homozone are itself, by by depedemdy and by position 
        this.children = { by_dependency: [this], by_position: [this] };
    }
    //
    // Initialize the axes of this zone. This applies only when the zone is 
    // standalone (not part of a heterozone).
    async init_axes() {
        //
        // Axis initialisation is driven by the cycle.
        switch (this.cycle.type) {
            //
            // For initial or repeat cycles, derive the raw axes. Then definitise them
            case 'initial':
            case 'repeat':
                //
                //Set the raw axes by using the axes source specifications
                //of either this homozone or its driver  
                this.axes_raw = await this.get_axes_raw();
                break;
            //
            // For the 'more' cycle (new page) case, elongate the appropriate 
            // raw axis.
            case 'more':
                //
                //Only paginated homozones should be considered
                if (!this.is_paginated)
                    return;
                //
                //Track the last zone size before elongating the axis
                this.last_size__ = this.effective_size;
                //
                //
                //Now elongate the axis parallel to the orientation
                await this.axes_raw[this.orientation].elongate(this);
                break;
        }
    }
    //
    //Computes the raw axes of a homozone and post process them
    async get_axes_raw() {
        //
        //Use the homozones driver to get the axes. They must be defined
        const axes1 = this.driver.axes;
        //
        //Transpose the axes, if need be.
        //
        //Define the new axes
        let axes2;
        //
        //If the axes need to be transposed....
        if (this.transposed) {
            //
            //Inter chaage the row and column components
            axes2 = [axes1[1], axes1[0]];
            //
            //Update the axes dimensions, after interchanging the components
            axes2[0].dim = 0;
            axes2[1].dim = 1;
        }
        else
            axes2 = axes1;
        //
        //Return the result 
        return axes2;
    }
    //
    //Use the driver to initialize the data in this homozone, if the driver is 
    // defined. It may not be (like the case of a glade). This step is independent
    //of the current cycle
    async init_data() {
        //
        //Ignore unpaginated homozones in pagination mode
        if (!this.is_paginated && this.cycle.type === 'more')
            return;
        //
        //Discontinue if the driver is not defined as there can be no data to 
        // initialize
        if (this.driver === undefined)
            return;
        //
        //Use the driver to get its data and save it locally. It will be
        //transferred to the cell values of this homozone in the next step
        const data = await this.driver.get_data();
        //
        //Transpose the data if required
        this.driver.data = this.transposed ? this.transpose_obj(data) : data;
    }
    //     
    //Returns the header/leftie margins of this homozone as new homozones; the
    //options allow us to customise a margin independent of the underlying 
    //homozone
    get_header(options) { return this.get_margin(1, options); }
    get_leftie(options) { return this.get_margin(0, options); }
    //Returns a margin homozone, derived from axes tick marks
    get_margin(dim, options) {
        //
        //Compile the margin zone
        return new margins.margin(dim, this, options);
    }
    //
    //Override the id of a homozone, if it is provided
    get id() {
        //
        //Let i be the id provided during construction of this zone
        const i = this.options?.class_name;
        //
        //Return i if available; otherwise use the default version
        if (i)
            return i;
        //
        //Compute the id from that of a parent and its position;
        //
        //If a homozone has a position, use it (and the id of its perent) to 
        //formulate an id
        if (this.position) {
            //
            //Destrucure position
            const { coord, heterozone } = this.position;
            //
            //Compile the homozone expression id
            const exp = `${heterozone.id}[${coord[0]}, ${coord[1]}]`;
            //
            return exp;
        }
        //
        //At this point, Im anable to determine the id of the homozone. Its 
        //probably the only one in the shstem. Return its constructor name
        return this.constructor.name;
    }
    //
    //Collect homozones encountered when the given cell traverses this zone in 
    //in the given direction. Heterozne should override this for a richer
    //experience 
    *traverse(cell, dim) {
        //
        //The cell must be in this homozone.
        if (cell.parent !== this)
            throw new mutall_error(`Cell expected in this homozone`, cell, this);
        //
        //This method is only valid for homozones
        yield { homozone: this, i: 0 };
    }
    //
    //Initialize the pollination system by creating the pollen for this pollinator
    async init_pollen() {
        //
        //Ignore unpaginated homozones in pagination mode
        if (!this.is_paginated && this.cycle.type === 'more')
            return;
        //
        this.pollen = await this.create_pollen();
    }
    // Initialize the two-dimensional origin coordinates of this zone.
    init_origins() {
        //
        //Ignore unpaginated homozones in pagination mode
        if (!this.is_paginated && this.cycle.type === 'more')
            return;
        //
        // Compute the origin as a 2-element tuple representing the start position 
        // of this zone in each dimension (row and column).
        this.origin = [this.init_origin(0), this.init_origin(1)];
    }
    //
    // Compute the origin component of this zone in the specified dimension (0 for row, 1 for column).
    // The origin is calculated as the neighbor's origin plus its size.
    init_origin(dim) {
        //
        // Get the immediate older neighbor in the specified direction (above or to the left).
        const zone = this.init_origin_get_neighbor(dim);
        //
        // If there is no neighbor (i.e., this zone is the first in that direction), 
        // the origin defaults to 0.
        if (!zone)
            return 0;
        //
        // Retrieve the neighbor's origin in the specified dimension.
        // This must exist since the neighbor is initialized earlier.
        const origin0 = zone.origin[dim];
        //
        // Retrieve the neighbor's size in the same dimension.
        const size = zone.effective_size[dim];
        //
        // Compute this zone's origin as the end of the neighbor's zone.
        return origin0 + size;
    }
    //
    // Returns the immediate neighbor of this zone in the specified dimension 
    // (0: above, 1: left), if such a neighbor exists and this zone is not the HTML
    // table owner
    init_origin_get_neighbor(dim) {
        //
        //Get the position of this homozone in a heterozone's layout plan
        const heterozone = this.position?.heterozone;
        //
        // If this homozone is a not part pf a heterone, then it has no neighbor
        if (!heterozone)
            return undefined;
        //
        // Get this zone’s coordinate in the specified dimension.
        const i = this.position.coord[dim];
        //
        // If this zone is the first in the layout along that dimension, it has no neighbor.
        if (i === 0)
            return undefined;
        //
        // Create a copy of this zone's current position to avoid mutating the original reference.
        const p = [this.position.coord[0], this.position.coord[1]];
        //
        // Move one step back in the specified dimension to locate the neighbor.
        p[dim] = i - 1;
        //
        // Destructure the modified coordinates.
        const [r, c] = p;
        //
        // Use the parent layout plan to retrieve the neighbor zone.
        const zone = heterozone.plan[r][c];
        return zone;
    }
    //
    //Create this homozone's content cells and map them to the tds of the HTML 
    //table element. Two structures are initialized simultaneously:
    //- cells indexed by text keys borrowed from the axis marks
    //- cells indexed by numeric values, so that they can be accessed using
    //a numeric row/column coordinate system   
    async init_cells() {
        //
        //Ignore unpaginated homozones in pagination mode
        if (!this.is_paginated && this.cycle.type === 'more')
            return;
        //
        //Start with empty cells (for relative and indexed) scenarios, if the cycle
        //is not pagination.
        if (this.cycle.type !== 'more') {
            this.cells_indexed = {};
            this.cells_relative = [];
        }
        //
        //Loop through all the rows of this homozone, starting  from teh last index
        for (let r = this.last_size[0]; r < this.effective_size[0]; r++) {
            //
            //Get the row index that matches position r in the axis. The
            //axes and ticks must be known by now
            const row = this.axes[0].ticks[r].mark;
            //
            //Create a new row
            this.cells_indexed[row] = {};
            this.cells_relative[r] = [];
            //
            //Loop through all the columns of this homozone to build the 
            //cell for the current row/col, starting from the last index
            for (let c = this.last_size[1]; c < this.effective_size[1]; c++) {
                //
                //Get the column index that matches position c in the axis tick marks
                //(The ticks must be known by now)
                const col = this.axes[1].ticks[c].mark;
                //
                //Create the cell using both numeric and string indices
                const cell = await this.create_cell([r, c], [row, col]);
                //
                //Save the cell into the result
                this.cells_indexed[row][col] = cell;
                this.cells_relative[r][c] = cell;
                //
                //Initialize the cell such that users can override the process 
                //from a homozone view point.
                await this.init_cell(cell);
            }
        }
    }
    //
    //Returns the last size of this homozone before it was elongated or widened
    //to support pagination. This is defined as a getter sowe can inspect it
    //during debugging 
    get last_size() {
        //
        //Let the desired result be:-
        const result = [0, 0];
        //
        switch (this.cycle.type) {
            //
            //For the initial and repeat cases the desired result holds
            case 'initial':
            case 'repeat': return [0, 0];
            //
            //The last size of a homozone before a pagination was saved depend
            // on whether we are looking at the changinmg orientation side
            // or not. If we are, then it mujst update it to the last saved
            // size
            case 'more':
                //
                //Consider the orientataion of this homozones
                const dim = this.orientation;
                //
                //Update the result component, setting the oriention component to 
                // the matching value in the saved last size 
                result[dim] = this.last_size__[dim];
                //
                //Return the resukt
                return result;
        }
    }
    //Initialize a cell from this homozone's view point. User can override this
    //method to do customise their desired behaviour
    async init_cell(cell) {
        //
        //Set the cell classes, click events and principal seeds
        await cell.init();
        //
        //Create an io system using either user preferences or seeding
        //of the axes
        cell.io = await cell.init_io();
        //
        //Set teh cell's io value
        this.init_io_value(cell);
        //
        //Use the io to support listening of on blur and on change events
        for (const listener of cell.io.listeners) {
            //
            //Add the onchange event listener to the cell
            listener.onchange = async (evt) => this.onchange(cell, evt);
            //
            //Add the onchange and onblur event listeners to the cell
            listener.onblur = async (evt) => this.onblur(cell, evt);
        }
    }
    //A homozone matches the update mode for data display. The initial value of
    //a cell io is unimportant. The creator homozone will overide this method
    //to display default values for cells
    init_io_value(cell) { }
    //
    //The stub for programming cell changes across cells
    async onchange(cell, evt) { }
    //
    //This event signals end of modifying a cell; the the write event is called
    async onblur(cell, evt) {
        //
        //Handling of this event does not make sense in edit mode. In that mode
        // we wait until the end of theh record. Then the user initiates the write.
        //The even is meaninful only if the cell is marked as current (when we lost focus)
        if (!cell.td.classList.contains('current'))
            return;
        //
        //Create a record using this cell as the reference
        const Record = record.create(cell);
        //
        //Now save the cell's value to the database, to effect the update
        const ok = await Record.write();
        //
        //If successful, revert the cell to normal, i.e., non-edit mode and refresh
        //the zone. The user can skip the refresh if they so wish
        if (ok) {
            //Revert this cell to normal (non-edit) mode by removing the current 
            //class
            cell.td.classList.remove('current');
            ////
            //Refresh the html table owner if writing was successful, unless the user 
            //declines the offer
            if (this.search_option('refresh_after_write'))
                cell.refresh();
        }
    }
    //    
    // Creates and returns a `cell` instance corresponding to a specific <td> element 
    // within the underlying HTML table. The cell is located using coordinates that 
    // are relative to this homozone's origin.
    async create_cell(relative, index) {
        //
        // Extract the relative row and column offsets from the input coordinates.
        const [r, c] = relative;
        //
        // Retrieve the HTML table associated with this homozone.
        const table = this.table.element;
        //
        // Get the origin of this homozone in the table.
        // This origin must already be defined.
        const [r0, c0] = this.origin;
        //
        // Compute the absolute coordinates of the target cell by offsetting
        // from the origin using the provided relative coordinates.
        const r1 = r0 + r;
        const c1 = c0 + c;
        //
        // Locate the <tr> element at the computed absolute row index.
        const tr = table.rows[r1];
        //
        // If the row doesn't exist, throw an error with detailed context.
        if (tr === undefined)
            throw new mutall_error(`No tr element found at row index '${r1}' in homozone '${this.id}'.`);
        //
        // Locate the <td> element at the computed column index within the row.
        const td = tr.cells[c1];
        //
        // If the cell doesn't exist, throw an error with detailed context.
        if (td === undefined)
            throw new mutall_error(`No td element found at row '${r1}', column '${c1}' in homozone '${this.id}'.`);
        //
        // Create a `cell` object from the resolved <td> element.
        // This object supports both cell-level and grid-level behavior.
        const Cell = new cell(td, this, relative, index);
        //
        // Initialize the cell to complete any asynchronous setup required.
        await Cell.init();
        //
        // Return the initialized cell.
        return Cell;
    }
    //
    //Display data by transferring it from this homozone's driver to the 
    //tabulation cells' two properties:-
    //- value (to keep track of original data version) and 
    //- io.value (to track the edited version)
    //You can test whether changes have occued by comparing the two
    async display_data() {
        //
        //Discontinue if there is no data to show
        if (!this.driver.data)
            return;
        //
        //Discontinue if we are trying to displaying data for a non-paginated 
        // homozone in the pagination cycle
        if (this.cycle.type === 'more' && !this.is_paginated)
            return;
        //
        //If there is data to show, then the cells where to show the data must be
        //defined. Its an error if this is not the case
        if (!this.cells_indexed)
            throw new mutall_error(`Indexed cells not defined. There's a problem of initializing cells`);
        //
        //Loop through the rows of the driver to get data columns
        for (const r in this.driver.data) {
            //
            //Get the row (of cells) that matches this one; take care that there
            //may be a mismatch between the cells_indexed and the data -- a sign of
            //some fundamental problem somewhere. Report the problem (and return
            //undefined) if there is one  
            const row = this.get_row(r);
            //
            // Do not continue the loop if there is an issues. It will already
            //have been reported
            if (row === undefined)
                continue;
            //
            //Get the r'th row of data
            const data_row = this.driver.data[r];
            //
            //Loop thru all the columns of the data row, displaying each one of hem
            for (const c in data_row) {
                //
                //Get the indexed cell; consider the fact that it may be missing
                //so you dont get a runtime error
                const cell = this.cells_indexed[r]?.[c];
                //
                //The cell indexed cell must exist; its an error it it does not
                if (cell === undefined)
                    throw new mutall_error(`Indexed cell ['${r}']['${c}'] in data cannot be found in the indexed cells; the column '${c}' is the problem`);
                //
                //Get the basic value at the c'th column in the r'th row
                const value = data_row[c];
                //
                //Set the cells io value. 
                this.display_value(cell, value);
            }
        }
    }
    //
    //Get the r'th row of the indexed cells object. There may be a mismatch 
    // between the cells_indexed and the data -- a sign of some fundamental zone
    // structre problem somewhere. Report the problem (and return undefined) if 
    // there is one
    get_row(r) {
        //
        //Get the r'th row of indexed cells that should match the r'th row of the
        //data to be tabulated. 
        const row = this.cells_indexed?.[r];
        //
        //Return it if valid
        if (row)
            return row;
        //
        //There is a cells_indexed/data mismatch problem. Report it
        //
        //Compile the error message
        const msg = `Row '${r}' of the indexed cells does not have a matching counterpart in the available data`;
        //
        //Compile the display data error
        const err = {
            //
            //The error ttype is known as the display_data error
            type: 'display_data',
            //
            //Th error ocurred in this homozone
            homozone: this,
            //
            //Compile the exact error message, referencing the r'th row
            err: new Error(msg)
        };
        //
        //Report the display_data error
        error.handler.current.save(err);
        //
        //Return the indefined row
        return undefined;
    }
    //
    //Set the cell's value. This method can be overriden to implement a user defined
    //version    
    display_value(cell, value) {
        //
        //Get the cells io.
        const io = cell.io;
        //
        //Its an error if the cell's io is not defined by now
        if (!io)
            throw new mutall_error(`This cell's io should be defined by this time`, cell, value);
        //
        //Set the io's value
        io.value = value;
        //
        //Now fire the oncell_init event to allow users to modify values that
        //were read from the data source
        this.search_option('oncell_init')?.(cell);
    }
    //To mark this homozone, for debugging purposes, is to paint its background red
    mark(yes) {
        //
        //Clear all the last marked homozone
        this.document.querySelectorAll('.homozone').forEach(td => td.classList.remove('homozone'));
        //
        //Mark cells in the along the row and column directions
        //
        //Visiti all the cells and mark them with the givenMove along the one edge
        for (let r = 0; r < this.effective_size[0]; r++)
            for (let c = 0; c < this.effective_size[1]; c++) {
                //
                //Get the cell to mark
                const cell = this.cells_relative[r][c];
                //
                //Mark the cell, if yes; otherwise remove it
                if (yes)
                    cell.td.classList.add('homozone');
                else
                    cell.td.classList.remove('homozone');
            }
    }
}
//
// A glade is a special type of homozone that is completely empty—
// it has no data source, no parent container, and no configuration options.
export class glade extends homozone {
    //
    constructor(table_options) {
        //
        // Call the base homozone constructor with no parent and null data source
        super(null, undefined, table_options);
    }
    //
    //A glade has no data to display
    async display_data() { }
}
//
//Namespace for the commponents needed to make a homozone
export var homo;
(function (homo) {
    //
    //The axis of a homozone is different from that of a heterozone in that the 
    //ticks are derived from the user specifications. 
    class axis extends root.axis {
        label;
        //
        //An axis has ticks which are createted during initialization
        ticks;
        //
        constructor(
        //
        //The direction/alignment of the axis: 0=vertical/rowsise; 1 = horizontal/col
        dim, 
        //
        //The field used for labeling the values of the axes. It is optional
        label, 
        //
        parent, options) {
            super(dim, parent, options);
            this.label = label;
        }
        //
        //A homoaxis is paginated if its homozone is paginated and the axis share
        //the same direction ad the orientation
        get paginated() {
            //
            //Get the parent of a homo.axis
            const parent = this.parent;
            //
            //The net axis is paginated if its parent heteroaxis is paginated
            if (parent instanceof homo.axis && parent.paginated)
                return true;
            //
            //The undelyging homozone is paginated and the axis lies pararrel
            // to the orientation
            if (parent instanceof homozone && parent.is_paginated && this.dim === parent.orientation)
                return true;
            //
            //Any other condition retirna afalse
            return false;
            //
        }
        //
        //Get the first tick mark of this axis that is not hidden. There may be none
        get_1st_mark() {
            //
            //Find the first tick that is not hidden
            const tick = this.ticks.find(tick => !tick.hidden);
            //
            //Return the tick mark if its defined
            return tick ? tick.mark : undefined;
        }
        //
        //Description of an axis (to support debugging) in terms of teh following:-.
        //zone:'${zone}',constructor:'${type}',  noticks:'${size}' ticks:${tickstr}
        get description() {
            //
            const zone = this.parent instanceof homozone ? this.parent.id : 'hetero.axis';
            const type = this.constructor.name;
            //
            const size = this.ticks.length;
            //
            //Workout the tick values; start with an empty value
            let tickstr = "";
            //
            //The ticks must be available
            if (this.ticks?.length) {
                //
                //Extract the tick mark strings
                const values = this.ticks.map(tick => tick.mark);
                //
                //Truncate the list to 10 cases
                const truncates = values.length > 10 ? values.slice(0, 10) : values;
                //
                //Add the continutaion operator, if necessary
                if (values.length > 10)
                    truncates.push('...');
                //
                //Convert to string
                tickstr = values.join(",");
            }
            //
            //Compile reporting message
            const msg = `zone:'${zone}',constructor:'${type}',  noticks:'${size}' <br/>ticks:${tickstr}`;
            //
            return msg;
        }
        //        
        //The direction orthogonal/perpendicular to this axis
        get ortho() { return this.dim === 0 ? 1 : 0; }
        //
        //An homoaxis is hidden if it is specified as hidden through the options 
        //specified at the homozone level -- in addition to the usual hidden option
        get hidden() {
            //
            //Override the general procedure for determining hidding status by 
            //considering this axis (rather than general view)
            //
            //Get the axies-specific hiding option
            const options = this.search_option('axes');
            //
            //Get the axies options
            const axis_options = options?.[this.dim];
            //
            //Ignore the override if there are no axis options
            if (!axis_options)
                return super.hidden;
            //
            //Get teh user preferred hoding status
            const hidden = axis_options?.hidden;
            //
            //If there is no presence, then you cannot override
            if (!hidden)
                return super.hidden;
            //
            //Return the user preference
            return hidden;
        }
        //
        //To initialize a homo axis is to create its ticks; then to compile its 
        // options
        async init() {
            //
            //Create the tick marks; pagination may require elogating the net axis
            this.ticks = this.create_ticks();
            //
            //Initialize the ticks, so that if any of the options references a 
            //database name or subject, they are compiled into database and aliased
            //columns and made accessible from the view hierarchy
            for (const tick of this.ticks)
                await tick.init();
        }
        //
        //Returns the driver matrix  of this axis
        async get_matrix() {
            //
            //Get the values of this axis
            const values = this.ticks.map(tick => tick.mark);
            //
            //Construct the labeling field
            //
            // Use the same pollenin aas in the the labeling field of this axis
            const pollenin = this.label?.pollenin ?? [];
            //
            //Use a null name for the field
            const index = new field('null', pollenin, this);
            //
            //Compose the driver source specification
            const drvsource = { type: 'indexed_array', index, values };
            //
            //The parent of this axis is expected to be a homozone
            if (!(this.parent instanceof homozone))
                throw new mutall_error('The parent of this homo-axis is expected to be a homozone');
            //
            //Create the source driver
            const source = drivers.driver.create(drvsource, this.parent);
            //
            //Initialize the source so that the matrix get defined
            await source.deduce_axes_sources();
            //
            //Get the driver matrix
            const matrix = await source.get_data();
            //
            return matrix;
        }
        //
        //Create a homo.axis given its sources
        static async create(dim, source, parent) {
            //
            //If the source is undefined, then the axis is also undefined
            if (!source)
                return undefined;
            //
            //If the source is provided as a simple array, then return an array
            //of ticks without options
            if (Array.isArray(source)) {
                //
                //Compile the desired result without options and without the
                // labeling field
                return new axis_of_values(dim, undefined, source, parent);
            }
            //
            //When the source is explicitly supplied, deal with it
            switch (source.type) {
                //
                //When the tick values are basic values of the same subjects then
                //create ticks to match
                case 'values':
                    //
                    //Destructure the axis source
                    const { label, values } = source;
                    //
                    //Create a value axis, by mapping the values to ticks 
                    return new axis_of_values(dim, label, values, parent);
                // 
                //When the values are metadata of database columns then create ticks 
                //with different labels
                case 'seeds':
                    //
                    //Construct an array of seeds
                    return new axis_of_seeds(dim, source.index, source.label, source.fields, parent);
                //    
                //When the values depend on the underlying base homozone, which must
                // have been initialized before this one -- thats to child sorting
                // by dependency
                case 'axis':
                    //
                    //The Destructure the source to reveal the base homozone
                    const { base } = source;
                    //
                    //Get the relevant axis
                    const Axis = base.axes_raw[dim];
                    //
                    //The axis cannot be created if the axis source is not known
                    if (!Axis)
                        throw new mutall_error(`Without an axis source, we cannot create the object`);
                    //
                    //Return the axis
                    return Axis;
            }
        }
        //
        //Mark this homoaxis on request. This is needed for debugging and training
        //purposes
        mark(yes) {
            //
            //Clear all the last marked axis
            this.document.querySelectorAll('.axis').forEach(td => td.classList.remove('axis'));
            //
            //Get the parent homozone
            const zone = this.parent;
            //
            //Only the case of homozone is considered
            if (!(zone instanceof homozone))
                return;
            //
            //Get the direction of the axis
            const dim = this.dim;
            //
            //Define the cell's row and column coordinates
            let r;
            let c;
            //
            //Mark all the parent cells along the 
            for (let i = 0; i < zone.effective_size[dim]; i++) {
                //
                //Set r and c, depedning on direction of flow
                if (dim === 0) {
                    r = i;
                    c = 0;
                }
                else {
                    c = i;
                    r = 0;
                }
                //
                //Get the axis cell
                const cell = zone.cells_relative[r][c];
                //
                //Add or remove the axis class
                if (yes)
                    cell.td.classList.add(`axis`);
                else
                    cell.td.classList.remove(`axis`);
            }
        }
    }
    homo.axis = axis;
    //An axis drived from columns of a database  
    class axis_of_seeds extends axis {
        index;
        label;
        fields;
        //
        constructor(
        //
        //The direction of the axis
        dim, 
        //
        //Index is the (undisplayed) field that was used for labeling the
        //values on the axis perpendicular to this one. Unlike the labeling 
        // field, it is mandatory
        index, 
        //
        //Field for labeling values of this axis
        label, 
        //
        //The displayable user fields. They are private so that they are used
        //for creating  ticks locally. We may elogate an axis without having
        //to extend this list; so useres should not expect the size of the fields
        //to match the ticks of an axis  
        fields, 
        //
        parent, options) {
            super(dim, index, parent, options);
            this.index = index;
            this.label = label;
            this.fields = fields;
            //
            this.ticks = this.create_ticks();
        }
        //Elongate this axis to support pagination. It is illeage to try to elongate 
        // an axis of seeds
        async elongate(parent) {
            throw new mutall_error('An axis of seeds cannot be elongated for pagination purposes');
        }
        //
        //
        //Flower ovulation models the generation of ovuled. When the pollination glue
        //is bound to an ovule, the ovule biund becomes the result, otherwise the 
        //reference cell becomes the oule. For instance, the flower is either
        //a homozone or an axies of seeds, the referemce is the glue. When it is an
        //axis of values, the ovule is derived from the index of the cell in the direction
        //of the axis
        select_ovule(ref) {
            return ref;
        }
        //
        //Make a shallow copy of this axis
        clone() {
            //
            return new axis_of_seeds(this.dim, this.index, this.label, this.fields, this.parent, this.options);
        }
        //Merge this seed axis with the given one, storing the result to this axis. 
        //NB. Only similar axes can be merged 
        merge(given) {
            //
            //If the given axis is the default version, then no merging is 
            //necessary; return this axis
            if (given instanceof axis_default)
                return this;
            //
            //If the given homo axis is not similar to this one, then there is a
            //mixup of apples and oranges
            if (!(given instanceof axis_of_seeds))
                throw new mutall_error(`Merging of dissimiliar axes is a sign of a logical problem`);
            //
            //Merge the fields
            for (const field of given.fields)
                this.merge_field(field);
            //
            return this;
        }
        //
        //Merge the given field with those of this axis
        merge_field(given) {
            //
            //Search for the field (amongst those of this axis) that is named the 
            // same as given one
            const found = this.fields.find(field => given.name === field.name);
            //
            //If there is no match, add the given field to the collection
            if (!found) {
                this.fields.push(given);
                return;
            }
            //
            //Merge this filed with the given one
            found.merge(given);
        }
        //Create ticks for a labeled axis
        create_ticks() {
            //
            //Convert the metadata, i.e., fields of this axis to ticks
            const ticks = this.fields.map(field => {
                //
                //Add the field labels to the options, to create tick
                //options
                const new_options = { labels: field.labels, ...field.options };
                //
                //Create a tick whose value is the same as the mark (as
                //opposed to ticks whose values are null). 
                const value = field.name;
                //
                //Construct the tick on the parent axis
                const Tick = new homo.tick(value, this, new_options);
                //
                return Tick;
            });
            //
            return ticks;
        }
        //
        //Collect the cells (along this seed axis) that share a path with the reference
        //cell, given the variable and fixed directions
        collect_neighbouring_cells(ref, zone, dim_const) {
            //
            //The variable dimension is orthogonal to the given one
            const dim_var = dim_const === 0 ? 1 : 0;
            //
            //Starting with an empty list of cells...
            const result = [];
            //
            //Use the reference cell to get the fixed relative coordindate
            const tick_position_const = ref.relative[dim_const];
            //
            //...move along the axis collecting cells
            for (let tick_position_var = 0; tick_position_var < zone.effective_size[dim_var]; tick_position_var++) {
                //
                //Get the effective/orientation row and column coordinates to search in this homozone
                const [row, col] = this.orientate([tick_position_var, dim_var], tick_position_const);
                //
                //Retrieve the cell at the orientation coordinates; 
                const cell = zone.cells_relative?.[row]?.[col];
                //
                //There must be a cell at those coordinates
                if (!cell)
                    throw new mutall_error('No neigbouring cell is found at this row and column coordinates');
                //
                //Skip the reference cell to avoid double counting
                if (cell === ref)
                    continue;
                //
                //Add the cell to the result collection
                result.push(cell);
            }
            return result;
        }
    }
    homo.axis_of_seeds = axis_of_seeds;
    //
    //An axis drived from values of the same field. It can pollinate cells
    class axis_of_values extends axis {
        values;
        //
        //The pollinator requirements of an Ipollinator interface. The pollinator
        //helps to share cold amongst pollination agents
        pollinator = new pollinator(this);
        //
        //Pollen created from using this axis as an agemt of polionation
        pollen = undefined;
        //
        //Name of this polliantion agemt, as required by the Ipoliantor interface
        name = 'axis_of_values';
        //
        constructor(
        //
        //The direction of the azis. 0 is vertical, 1 is horizontal
        dim, 
        //
        //The field for labeling the values of this axis
        label, 
        //
        //The values from which the tick marks are derived. They are private 
        // so that they are used for creating  ticks locally. We may elogate 
        // an axis without having to extend this list; so users should not 
        // expect the size of the fields to match the ticks of an axis 
        values, 
        //
        parent, options) {
            super(dim, label, parent, options);
            this.values = values;
        }
        //
        //Override the parent axis initialization to allow setting of the pollen
        async init() {
            //
            //Do the paent initilization
            await super.init();
            //
            //Now initialize pollen
            this.pollen = await this.create_pollen();
        }
        //
        //Create pollen from the label field of this homo-axis pollination agent
        //This pollen is later used to derive seeds from all the tick marks of 
        // the axis
        async create_pollen() {
            //
            //Use the axis label,if valid, to create pollen from this agent of 
            // pollination.
            return this.label?.create_pollen(this) ?? [];
        }
        //
        //Elongate the axis of this homozone to take care of pagination, starting from
        //the last size to the current one. Note: the natural parent of a homo.axis
        //is either a homozone or a heytero.axis. In this case, the parent is known
        //to be a homozone
        async elongate(parent) {
            //
            //Determine whether the parent homozone is transposed onr not
            const transposed = parent.driver.parent.transposed;
            //
            //Define an orthogonolization function
            function ortho(x) { return x === 0 ? 1 : 0; }
            //
            //Remember that axes from a data source are not transposed. Adjust this
            // axis dim, to take care of transposition
            const dim2 = transposed ? ortho(this.dim) : this.dim;
            //
            //Use the driver to get the source of the axis, taking transposition 
            // into account
            const source = await parent.driver.deduce_axis_source(dim2);
            //
            //Only the value axis type can be elongated; 
            //
            //The source must be defined and must have a type key
            if (source && 'type' in source && source.type === 'values') { }
            //
            //It is an error to try extend any other type. 
            else
                throw new mutall_error(`Only axis of type values can be elongated`);
            //
            //Use the source values to elonage the axis
            for (const value of source.values) {
                //
                //Create a tick on the axis
                const tick = new homo.tick(value, this);
                //
                //Initialize the tick to load pollen and other resources
                await tick.init();
                //
                //Add the tick to the axis, thus elongating it
                this.ticks.push(tick);
            }
        }
        //
        //Ovule selection models the generation of ovules. When the pollin glue
        //is bound to an ovule, the bound ovule becomes the result, otherwise the 
        //reference cell becomes the ovule. For instance, the pollination agent
        //may be a homozone, an axis of seeds, the ticks, etc. The reference 
        //parameter is the glue. When it is an axis of values, the ovule is 
        //derived from the index of the cell in the direction of the axis
        select_ovule(ref) {
            //
            //The ovule is the string tick mark of the reference cell 
            const mark = ref.index[this.dim];
            //
            //Convert it to null, if necessary. Then return it
            return mark === 'null' ? null : mark;
        }
        //
        //Make a shallow copy of this axis
        clone() {
            //
            return new axis_of_values(this.dim, this.label, this.values, this.parent, this.options);
        }
        //
        //Merge this values axis with the given one, returning the result to this axis. 
        //NB. Only similar axes can be merged 
        merge(given) {
            //
            //If the given axis is the default version, return this axis
            if (given instanceof axis_default)
                return this;
            //
            //If the given homo axis is not similar to this one, then there is a
            //mixup of apples and oranges. report it
            if (!(given instanceof axis_of_values))
                throw new mutall_error(`Merging of dissimiliar axes is a sign of some logical issue`);
            //
            //Merge the row index fields
            this.label?.merge(given?.label);
            //
            //Merge the values of the given field with those of this axis
            for (const value of given.values)
                this.merge_value(value);
            //
            //Merge the options
            this.options = { ...this.options, ...given.options };
            // 
            return this;
        }
        //
        //Merge the given value with those of this axis
        merge_value(given) {
            //
            //Search  the given value amongst those of this axis
            const match = this.values.find(value => value === given);
            //
            //If it is not found then add it to the values of this axis
            if (match === undefined)
                this.values.push(given);
        }
        //Create ticks from the this axis' values. Pagination may create new values
        create_ticks() {
            return this.values.map(value => new homo.tick(value, this));
        }
        //
        //Collect the neighbouring cell from the given homozone, given that we 
        // are on a valued axis. Such neighbouring is referred to as an overlay; 
        // it has the same coordinates as the reference cell
        collect_neighbouring_cells(ref, zone, dim) {
            //
            //The overlaid cell has the same coordinates as the reference one
            const [row, col] = ref.index;
            //
            //Get the indexed cell from the given zone
            const cell = zone.cells_indexed?.[row]?.[col];
            //
            //Returns the overlayed cell if it exists; otherwise an empty list
            return cell ? [cell] : [];
        }
    }
    homo.axis_of_values = axis_of_values;
    //
    //The default axes for a homozone is special in that any other type of axis, 
    // x, merged with it will always produce x. 
    class axis_default extends axis {
        //
        constructor(dim, parent) {
            super(dim, undefined, parent);
            //
            //Create the ticks of a default homoaxis
            this.ticks = this.create_ticks();
        }
        //The default axis is never paginated
        get paginated() { return false; }
        //The ovule, i.e., compliment of pollen,  to be associated with the 
        // default axis is unconditionnaly a null value
        select_ovule(ref) { return null; }
        //
        //Elongate this axis to support pagination. This is leagal but does nothing
        async elongate(parent) { }
        //
        //Collect the neighbouring cell from the given homozone, given that the 
        // default axis should behave as an axis of one null value. Such 
        // neighbouring is referred to as an overlay; 
        // it has the same coordinates as the reference cell
        collect_neighbouring_cells(ref, zone, dim) {
            //
            //Return an empty list. Not quite sure why?
            return [];
        }
        //
        //We should never need to clone a default value axis
        clone() {
            //
            throw new mutall_error('It is unusual to clone a default axis');
        }
        //
        //Merge a default axis with any axis returns a clone of the given axis
        // if it is not a default axis
        merge(given) {
            //
            //If the given homo axis is the default version, return this axis
            if (given instanceof homo.axis_default)
                return this;
            //
            //Otherwise clone the given axis ane return it (so we dont modify
            //the original version)
            return given.clone();
        }
        //
        //The default axis has only 1 null tick value
        create_ticks() {
            return [new homo.tick(null, this)];
        }
    }
    homo.axis_default = axis_default;
    //
    //Support for management of axes' ticks. A tick is a pollination agent
    class tick extends root.tick {
        //
        //A field to be associatd with this tick pollinator
        field;
        //
        //The shared code for pollination agents is accessed from here
        pollinator = new pollinator(this);
        //
        //Pollen created from compiling the field of this tick
        pollen = [];
        //
        //Name of this pollination agemty as required by the Ipollinator interface
        name = 'homo_tick';
        //
        constructor(value, parent, options) {
            super(value, parent, options);
        }
        //Select the ovule to pollinate. That depends on the underlying axis
        select_ovule(ref) {
            //
            //Get theunderlying axis
            const axis = this.parent;
            //
            return axis.select_ovule(ref);
        }
        //
        //Create pollen from 2 sources:-
        // 1. user defined labels from the available options of this tick pollinator. 
        // 2. the field of the tick, if available
        // This method is called at tick initialization
        async create_pollen() {
            //
            //Create pollen from the user defined labels of this tick pollination 
            // agent
            const labels = await this.pollinator.create_udf_pollen();
            //
            //Create pollen from the tick id any. Ticks in a seed axis definitely
            // have a field; those of an axis of values may or may not have
            const field = this.field?.create_pollen(this);
            //
            //Combine the 2 sets of pollen
            return [...labels, ...field ?? []];
        }
        //
        //Override option simplification to take care of ticks options
        simplify_option(option) {
            //
            //The simplification depends on the type of option key
            switch (option.key) {
                //
                case 'ticks': return this.simplify_ticks(option);
                default: return [option];
            }
        }
        //
        //Simplify complex tick options to basic ones, if applicable.
        simplify_ticks(option_in) {
            //
            //Destructure the option to reveal its values
            const { value, source } = option_in;
            //
            //Cast the value to the tick options.
            const tick_options = value;
            //
            //If the value is not defined, then there must be an issue
            if (!tick_options)
                throw new mutall_error(`Undefined table options where an array of tick options was expected`);
            //
            //Get the tickmark to use
            const mark = this.mark;
            //         
            //Get the tick_option that matches this tick
            const tick_option = tick_options?.find(toption => toption[0] === mark);
            //
            //If a tick option is not available, Return an empty list if there is no match
            if (!tick_option)
                return [];
            //
            //Simplify the tick option
            const simple_options = this.simplify_tick_option(tick_option, source);
            //
            return simple_options;
        }
        //    
        //A homo-tick is hidden if there is:-
        //- a hiding option targeting this tick or
        //- a more general hiddent option -- the one being overriden by thos method
        get hidden() {
            //
            //Override the general procedure for determining hidding status by 
            //considering this tick (rather than general view)
            //
            //Get the ticks-specific hiding option
            const options = this.search_option('ticks');
            //
            //If there are no ticks options, then we cannot override this method
            if (!options)
                return super.hidden;
            //
            //Find a tick whose mark matches this one
            const tick_option = options.find(option => option[0] == this.mark);
            //
            //Ignore the override if there is no tick that matches this one
            if (!tick_option)
                return super.hidden;
            //
            //Get any hiden option from tthe tick otions
            const hidden = tick_option[1].hidden;
            //
            //If there is is noe, the you cannot skip the override
            if (!hidden)
                return super.hidden;
            //
            //Return the user defined preference
            return hidden;
        }
        //
        //To initialize a tabulator is to compile its simple and tick label options 
        // into pollinators
        async init() {
            //
            //Create the pollen of this agent of pollination
            this.pollen = await this.create_pollen();
        }
    }
    homo.tick = tick;
})(homo || (homo = {}));
//The namespace for hetero-related elements: zones,axes, ticks
export var hetero;
(function (hetero) {
    //
    //The axis of a heterozone is derived by merging those of its children at the
    //the i'th position
    class axis extends root.axis {
        position;
        //
        //Members is a list of homo-axes that make up this heterozone version
        members;
        //
        //The net version of this axis as a homo.axis, compiled from the members of 
        // this axis.
        net;
        //
        //Position is that of the child homozone in the heterozone's plan in the 
        //direction parallel to dim  
        constructor(dim, parent, position) {
            super(dim, parent);
            this.position = position;
            //
            //Collect and save (for debugging purposes) the homozone axes that 
            // constitute members of this hetero-axis 
            this.members = this.collect_homoaxes();
            //
            //Use the collection of homo axes to construct the net axes, starting with 
            //the default axis
            this.net = new homo.axis_default(dim, this);
        }
        //
        //A heteroaxis is paginated if any of its membsrs is paginated
        get paginated() {
            return this.members.some(member => member.paginated);
        }
        //
        //To initialize the a hetero axis is to initialize its net homo-axis component
        async init() {
            //
            await this.net?.init();
        }
        //In addition to the view hidding, if any of the axis homoaxis is 
        //hidden, then this one is also hidden
        get hidden() {
            //
            //Check the usual hidden status
            if (super.hidden)
                return true;
            //
            //Handle the special case
            return this.members.some(homoaxis => homoaxis.hidden);
        }
        //Use the tick options specified at the homozone level to expand the 
        //original/incoming  options
        get_field_options(mark) {
            //
            //Get the ticks specified at teh homozone level
            const ticks = this.search_option('ticks');
            //
            //Discontinue if there are none
            if (!ticks)
                return undefined;
            //
            //Find the tickmark that matches this one
            const result = ticks.find(m => String(m) === String(mark));
            //
            //Discontine if the tocks info is not available
            if (!result)
                return;
            //
            //Destructure the result, ignoring the mark
            const options = result[1];
            //
            //return teh veiw options
            return options;
        }
        //
        //Collect the homozone axes that are members of this heterozone axis at the 
        //i'th index in the direction of perpendicular to this axis
        collect_homoaxes() {
            //
            //Get the direction that is perpendicular to that of this axis
            const pdim = this.dim === 0 ? 1 : 0;
            //
            //Get the size of the heterozone's plan (in the direction perpendicular 
            //to thos axis)
            const jmax = this.parent.plan_size[pdim];
            //
            //Let i be the position of this axis when we look at the plan in a
            // direction parallel to this axis 
            const i = this.position;
            //
            //Starting with an empty list of homzone axes
            const result = [];
            //
            //Following this heterozone's plan, visit all the child zones in the 
            // direction perpendicular to this axis, fixed at position i where i
            // is the position of this axes when looked at the plan in a direction
            // prallel to that of this axis
            for (let j = 0; j < jmax; j++) {
                //
                //Define the row and column indices
                let row;
                let col;
                //
                //Determine the row and col indexes. In the 0 dimension, i is a row
                //and j is the column...
                if (this.dim === 0) {
                    row = i;
                    col = j;
                }
                //
                //..else let the vice versa
                else {
                    row = j;
                    col = i;
                }
                //
                //Get the axis of the indexed homozone
                //
                //Get the zone at the intersection of i and j
                const zone = this.parent.plan[row][col];
                //
                //This version does not know how to merge zones other than homozones
                if (!(zone instanceof homozone))
                    throw new mutall_error(`Unable to merge this zone with the others`, zone, result);
                //
                //Get the axis to merge. Note that that we are merging the axes that
                // share the same direction as this one (otherwise we mix apples and
                // oranges).
                const axis = zone.axes_raw?.[this.dim];
                //
                //Skip the zone if the desired axis is not defined
                if (!axis)
                    continue;
                //
                //Collect the result
                result.push(axis);
            }
            //
            return result;
        }
    }
    hetero.axis = axis;
})(hetero || (hetero = {}));
//A heterozone models a container for other zones, e.g., homozones and other 
//heterozones. The zone is fully named, even though the
//namespace makes it unnceccasary, to give better debugging experience
export class heterozone extends root.zone {
    plan;
    //
    //The axes of this heterozone, that are shared by her children, both in the vertical
    //and horizontal dimensions
    axes_merged;
    //
    constructor(
    //
    //The plan of a heterozone is defined as a balanced double array of other
    //zones -- the children. The definition of a plan can be deffered until
    //when the heterozone is initialized. This is important to enable us to 
    //build the plan of a heterozone within the heterozone itself -- rather
    //than from outside, then use it to construct the heterozone.
    //Example, see the extension sample.
    plan, 
    //
    // The parent view in the view hierarchy.
    // Required for resolving unknown variables and linking into the visual structure.
    parent, 
    //
    options) {
        //The data for a heterozone is undefined
        super(parent, options);
        this.plan = plan;
    }
    //
    //Set which homozones of theis heterzone are paginated. By default, a 
    // homozone is not paginated
    set_pagination() {
        //
        //There is nothing to set if there is no pagination configuration
        if (!this.pagination)
            return;
        //
        //Destructure the pagination. NB, the page suze is unused
        const { size, orientation, pos } = this.pagination;
        //
        //Get teh direction perpendicular  to the orienttaion
        const dimortho = orientation === 0 ? 1 : 0;
        //
        //Visit all zones perpendicular tgo the orientation
        for (let p = 0; p < this.plan_size[dimortho]; p++) {
            //
            //Orientate position
            const [row, col] = this.orientate([p, dimortho], pos);
            //
            //Get the homozone at the row/column coordinates of the plan
            const homozone = this.plan[row][col];
            //
            //Mark this homozone as paginated
            homozone.is_paginated = true;
        }
    }
    //
    //Derived from the cycle__ property. For heterozone, it is always the cycle__ 
    get cycle() {
        return this.cycle__ ?? { type: 'initial' };
    }
    //
    //retirns the pagination configuration settings of this heterozone
    get_pagination() {
        //
        //Collect all the homozones that have a pagination option.
        const pages = this.children.by_position.filter(hz => hz.options?.paginated);
        //
        //Pagination is undefined if the is no homozone marked for pagination
        if (pages.length === 0)
            return undefined;
        //
        //Get the paging orientation. Only one is allowed
        const orientation = this.get_paging_orientation(pages);
        //
        //Ensure all pages have the same size in the direction of the orientation
        const size = this.get_paging_size(pages, orientation);
        //
        //Use the first page to get the position of the paged homozones in
        //the direction perpendiuclar to the orientation 
        const pos = pages[0].position.coord[orientation];
        //
        //Compile and retirn the confuration settings
        return { size, orientation, pos };
    }
    //
    // Retrieves the current table instance.
    // The table must be set before this getter is invoked.
    get table() {
        //
        // If the local table reference is missing, notify the caller that
        // a table must be assigned before accessing it.
        if (!this.table__)
            throw new mutall_error('No table is found for this heterozone');
        //
        // Return the local table instance.
        return this.table__;
    }
    //
    //Restore the state that was before this zone was reviewed. The heterzone
    // delegtaes this request to all her children
    restore_state() {
        for (const child of this.children.by_dependency)
            child.restore_state();
    }
    //
    // Iterates through all homozones implied by moving along a specific dimension,
    // relative to a reference cell. Zones are collected using merged axes logic.
    *collect_homozones(ref, dim_const, dim_var) {
        //
        // Get the fixed position (row or column) of the homozone that contains the reference cell.
        const plan_position_const = ref.parent.position?.coord[dim_const];
        //
        // Throw an error if the homozone’s position is undefined—this is unexpected at this point.
        if (plan_position_const === undefined) {
            throw new mutall_error("The position of a homozone must be defined at this stage.");
        }
        //
        // Declare the variable dimension’s position, which will be iterated over.
        let plan_position_var;
        //
        // Iterate along the variable dimension. For each step, yield the corresponding homozone.
        for (plan_position_var = 0; plan_position_var < this.plan_size[dim_var]; plan_position_var++) {
            //
            // Convert the plan coordinates into [row, column] format using dimension orientation.
            const [row, col] = this.orientate([plan_position_var, dim_var], plan_position_const);
            //
            // Retrieve the zone at the computed plan coordinates.
            const zone = this.plan?.[row]?.[col];
            //
            // A valid homozone must exist at the specified position.
            if (!zone) {
                throw new mutall_error("No zone found at the calculated plan position.");
            }
            //
            // Skip this zone if it is not an instance of a homozone.
            if (!(zone instanceof homozone))
                continue;
            //
            // Skip the homozone if it is the same one that contains the reference cell.
            if (this.parent === zone)
                continue;
            //
            // Skip homozones that are driven by an axis; these are typically used for 
            // visual display and are not considered primary data zones.
            if (zone.driver instanceof drivers.driver_axis)
                continue;
            //
            // Yield the valid, non-visual, and distinct homozone.
            yield zone;
        }
    }
    //
    //Collect cells for some specified record
    *collect_record_cells(record) {
        //
        //Get the size of the plan in the direction perpendicular/orthogonal
        //  to the dimension of the record
        const size = this.plan_size[record.axis.ortho];
        //
        //Loop throw all the zones along this path
        for (let i = 0; i < size; i++) {
            //
            //Get the plan coordinates of of some zone
            const [row, col] = this.orientate([record.j, record.dim], i);
            //
            //Get the zone in this plan position
            const zone = this.plan?.[row]?.[col];
            //
            //If the zone is not defines, then there must be an issue
            if (!zone)
                throw new mutall_error(`No zone found at plan position[${row}][${col}]`);
            //
            //Use te rceord to collect cells from the homozone
            yield* zone.collect_record_cells(record);
        }
    }
    //
    //Verify that the plan is indeed balanced. Its an error if it is not. The plan
    //is not balanced if any of its rows does not have the same nunber as the first
    //one
    verify_balanced_plan() {
        //
        //The plan is already initialized
        const plan = this.plan;
        //
        //Count the number of zones in the first row
        const count = plan[0].length;
        //
        //If every row has a the same number as the first column then  plan is 
        //balanced
        for (let r = 0; r < plan.length; r++) {
            //
            //
            if (plan[r].length !== count)
                throw new mutall_error(`Unbalanced plan. Row ${r} has ${plan[r].length} zones 
                    which is different from ${count} in row 0`);
        }
    }
    //Initialize the origins of all this zone's children; then that of the self
    init_origins() {
        //
        //Initialize the origins of the children (using the by position ordering)
        for (const child of this.children.by_position)
            child.init_origins();
        //
        //Now set the origin of this heterozone as 0,0
        this.origin = [0, 0];
    }
    //
    //Initialize the children of this heterozone. Override this method to provide
    //your own layout (if you cannot define the plan during construcion)
    async init_children() {
        //
        //It is an error if the plan is not set by now. The user may need to overide
        //this method to provide a plan
        if (!this.plan)
            throw new mutall_error(`Heterozone ${this.id} has no layout plan`);
        ;
        //
        //Verify that the plan is indeed balanced. It's an error if it is not
        this.verify_balanced_plan();
        //
        //Transpose the heterozone, if necessary
        if (this.transposed)
            this.transpose();
        //
        //Use this zone's layout to set the position (and parents) of the children 
        //homozones in to this heterozone's plan. Ensure that the heterozones
        //options are transferred to the children as the heterozone and the
        // children may not be in the same branch of the view hierarchy
        this.children = this.init_children_positions();
    }
    //
    //Transposing a heterozone is to first transpose its plan, then transpose each
    // child zone in the plan
    transpose() {
        //
        //Save the current plan of the heterozone as old. It must be defined by
        //this time
        const old_plan = this.plan;
        //
        //Get the old plan size
        const [rows, cols] = this.plan_size;
        //
        //Construct a new plan, starting with an empty list
        const new_plan = [];
        //
        //Transpose the plan by interchanging rows and columns as you do a double loop
        for (let c = 0; c < cols; c++) {
            //
            //Create a new row
            new_plan.push([]);
            //
            //Loop through the rows of the plan
            for (let r = 0; r < rows; r++) {
                //
                //Get the zone child at the r/c coordinate
                const child = old_plan[r][c];
                //
                //Update the transposed status of the child. If already transposed
                // then normaize it; otherwise transpose it. This is how you handle
                //double transposition
                child.transposed = child.transposed ? false : true;
                //
                //Save the child at the c/r position. NB. The coordinates have
                //been interchanged
                new_plan[c].push(child);
            }
        }
        //
        //Update the plan
        this.plan = new_plan;
    }
    //
    //Initialize the drivers of all the children of of this heterozone, the least
    // dependent drivers going first. 
    async init_driver() {
        //
        for (const zone of this.children.by_dependency)
            await zone.init_driver();
    }
    //
    // size of this heterozone.
    //Create as many heteroaxes (that are parallel to the homoaxes) as the plan
    create_heteroaxes() {
        //
        //Define the collection of axes in the row and column dimension
        const rows = [];
        const cols = [];
        //
        //Create the hetero axes that are parallel to the row axes
        for (let r = 0; r < this.plan_size[0]; r++)
            rows[r] = new hetero.axis(0, this, r);
        //
        //Create heterozone axes that are parallel to the column axes
        for (let c = 0; c < this.plan_size[1]; c++)
            cols[c] = new hetero.axis(1, this, c);
        //
        //Return the hetero axes
        return [rows, cols];
    }
    //The id of a homozone is teh same as css 
    get id() {
        //
        //If the class name is provided, return it
        if (this.options?.class_name)
            return this.options.class_name;
        //
        //If no id provided, return the css -- pending a better option -- where
        //this zone is hooked
        let css;
        if ((css = this.search_option('anchor')) && typeof css === 'string')
            return css;
        //
        //With no other option, return ...  
        return "Noname";
    }
    //The size of a heterozone, in terms of homozones
    get plan_size() {
        //
        //Get the number of homozones in the 0 (row) dimension
        const rows = this.plan.length;
        //
        //Get the number of homozones in the 1 (col) dimension. Since a heterozone
        //is balanced, return the number of columns in the first row
        const cols = this.plan[0].length;
        //
        //Get the size of this heterozone, in terms of its homozone layout
        const size = [rows, cols];
        //
        return size;
    }
    //
    //Display data by transferring it from the children homozone drivers to 
    //the tabulation cells' two properties:-
    //- value (to keep track of original data version) and 
    //- io.value (to track the edited version)
    //You can test whether changes have occued by comparing the two
    async display_data() {
        for (const zone of this.children.by_position)
            await zone.display_data();
    }
    //Collect homozones (and the associated directions) encountered when the 
    //given cell traverses this zone in some definite direction. Avoid double 
    //traverse for the homozone containing the cell; it has no definite direction
    *traverse(ref, dim) {
        //
        //Use the cell to get the reference coordinate, i.e., where vertical and 
        //horizontal paths intersect in this heterozone's plan. This defined by 
        //the position of the parent homozone in this hetrozone's plan. It must 
        //exist (since this heterozone is the grandparent of the given cell)
        const position = ref.parent.position.coord;
        //
        //Get direction perpendicular to dim
        const ortho = dim === 0 ? 1 : 0;
        //
        //If we move parallel to dim, then the coordinate perpendicular to that
        //direction is fixed
        const fixed = position[ortho];
        //
        //Search along the axis, starting from left/top to right/bottom 
        //depending on direction
        for (let i = 0; i < this.plan_size[dim]; i++) {
            //
            //Decide, between the fixed and variable i, which one is the row
            //and which one is the column for retrieving a homozone.
            //
            //If the flow direction is rowsise (===0) then i is a row component,
            //Fixed must be the column
            let r;
            let c;
            if (dim === 0) {
                r = i;
                c = fixed;
            }
            else {
                r = fixed;
                c = i;
            }
            //
            //Use the heterozone's plan to get the indexed zone
            const Homozone = this.plan[r][c];
            //
            //Only homozones can produce meaningful cells. Skip anything else
            if (!(Homozone instanceof homozone))
                continue;
            //
            //Collect the homozone and direction of movement 
            yield Homozone;
        }
    }
    //
    //Use this zone's layout plan to set the position (and parents) of the child 
    //zones. Ensure that the heterozones options are transferred to the children 
    // as the heterozone and the children may not be in the same branch of the 
    // view hierarchy. It returns the children
    init_children_positions() {
        //
        //Start with an empty list of children ordered by position in the heterozone's plan
        const by_position = [];
        //
        //Get the layout plan of this homozone; it must have been initialized
        //by now
        const layout = this.plan;
        //
        //Loop through the layout rows, using the numeric indexing method, to get
        //the r'th row
        for (let r = 0; r < layout.length; r++) {
            //
            //Loop through the columns of a the r'th row to get the c'th column
            for (let c = 0; c < layout[r].length; c++) {
                //
                //Get the zone referenced by the r/c plan coordinate
                const child = this.plan[r][c];
                //
                //Use the r/c values to set the child's position in the plan. This
                //implies that position is a property of the root.zone, not just
                //the homozone
                //This psoition is relative to the current heterozone; we should 
                //computing the absolute value, bearing in mind that heterozones
                //can be nested
                child.position = { coord: [r, c], heterozone: this };
                //
                //Transfer the heterozone's options to the child. Those of the child
                //overrides those of the parent. This is impotyant because the 
                //zones in a plan are not (by design) hierarchically linked using
                // the views.
                child.options = { ...this.options, ...child.options };
                //
                //Add the child to the list
                by_position.push(child);
            }
        }
        //
        //Use a copy of the children by position to re-order the children by dependency.
        const by_dependency = [...by_position].sort((a, b) => a.dependency - b.dependency);
        //
        return { by_position, by_dependency };
    }
    //Use the drivers to initialize the data in child  homozones of this heterozone
    async init_data() {
        //
        //Use the children ordered by dependency to initialize the data
        for (const zone of this.children.by_dependency)
            await zone.init_data();
    }
    //
    //Initialize the axes of this heterozone. This is about setting the raw axes 
    // of all her children before computing the net axes. Then use the net axis to 
    // set the definite axes of the children.
    async init_axes() {
        //
        //Initialize the raw axes of all the children homozones of this heterozone
        //Depending on the cycle, some axis may be elongated by this process. The
        //process depnds on the order of dependency
        for (const zone of this.children.by_dependency)
            await zone.init_axes();
        //
        //The rest of the processing depends on the current cycle
        switch (this.cycle.type) {
            //
            case 'initial':
            case 'repeat':
                //
                //Create the hetero axes by merging the homo axes.  NB. Pagination does 
                // not create new hetero axes; it only extends existing ones.
                this.axes_merged = this.create_heteroaxes();
                //
                //
                //Visit all the axis in this direction dim and merge them to a net axis
                for (const dim of [0, 1])
                    for (const heteroaxis of this.axes_merged[dim]) {
                        //
                        //Merge all the member homo axes of this hetero version
                        for (const member of heteroaxis.members)
                            heteroaxis.net = heteroaxis.net.merge(member);
                        //
                        //Initialize the net axis of the current heteroaxis. This means
                        // creating ticks, initializing then and making the axis
                        // a pollinator. 
                        await heteroaxis.net.init();
                    }
                break;
            case 'more':
                //
                //Elongate the net axis that is associated with pagination
                this.elongate_net_axis();
                break;
        }
    }
    //
    //Elongate the net axis that is associated with pagination
    elongate_net_axis() {
        //
        //The pagination configulation must be set. Destructure them
        const { size, orientation, pos } = this.pagination;
        //
        //Get the heteroaxis whose net homo.axis we wish  to extend
        const heteroaxis = this.axes_merged[orientation][pos];
        //
        //Take any member homo axis of this hetero version
        const homoaxis = heteroaxis.members[0];
        //
        //Ensure that the homoaxis is inded a homoaxis\
        if (!(homoaxis.parent instanceof homozone))
            throw new mutall_error('The parent of this axis is expected to be a homozone');
        //
        //Get the last size from the parent homozone of the homo axis
        const last_size = homoaxis.parent.last_size__[orientation];
        //
        //Loop through all the ticks starting from teh last one to the size of the homoaxis
        for (let r = last_size; r < homoaxis.ticks.length; r++) {
            //
            //Get the r'th tick from the current homoaxis
            const tick1 = homoaxis.ticks[r];
            //
            //Add the new tick to the net version
            heteroaxis.net.ticks.push(tick1);
        }
    }
    //
    //Returns the paging orienttaion for this heterozone
    get_paging_orientation(pages) {
        //
        //Collect the pagination orientation. Only one orientation iis excepcted
        const orientations = pages.map(page => page.orientation);
        //
        //Uniqufy  the orientations
        const unique_orientation = Array.from(new Set(orientations));
        //
        //Only one pagination dirfection is expected
        if (unique_orientation.length !== 1)
            throw new mutall_error(`Only 1 paging direction is expected. '${unique_orientation.length}' found`);
        //
        //Get the pahing orientataion
        const orientation = unique_orientation[0];
        //
        return orientation;
    }
    //
    //Returns the paging size for this heterozone
    get_paging_size(pages, orientation) {
        //
        //Collect the pagination LOCAL sizes. Only one orientation iis excepcted
        const sizes = pages.map(page => page.local_size[orientation]);
        //
        //Uniqufy  the orientations
        const unique_sizes = Array.from(new Set(sizes));
        //
        //Only one pagination size is expected
        if (unique_sizes.length !== 1)
            throw new mutall_error(`Only 1 paging size is expected. '${unique_sizes.length}' found`);
        //
        //Get the paging size
        const size = unique_sizes[0];
        //
        return size;
    }
    //
    //Initialize the pollination system in all the child homozones
    async init_pollen() {
        //
        for (const child of this.children.by_position)
            await child.init_pollen();
    }
    //    
    //Initialize the size of this heterozone by first initializing the size of
    //her children followed by the computation for this size
    init_size() {
        //
        //Initialize the size of this heterozone's children
        for (const zone of this.children.by_dependency)
            zone.effective_size = zone.init_size();
        //
        //Compile and return the size of each dimension
        return [this.init_size_in_dim(0), this.init_size_in_dim(1)];
    }
    //The size of a heterozone depends on the sizes of her children. It is the 
    //sum  of the sizes for first row or column of the children, depending on the 
    //dimension
    init_size_in_dim(dim) {
        //
        //Get the layout of this heterozone
        const layout = this.plan;
        //
        //Collect all the zones in the requested dimension
        const zones = dim === 1
            //
            //For width/horizontal, i.e., column dimension, consider the zones 
            //in the first row only
            ? layout[0]
            //
            //For height/vertical, i.e., row dimension, consider all the zones 
            //in the first column for all the rows 
            : layout.map((_, x) => layout[x][0]);
        //
        //Collect all the sizes that match the requested dimension. NB. The child
        //sizes must be set by know 
        const sizes = zones.map(zone => zone.effective_size[dim]);
        //
        //Sum up all the sizes, starting from 0
        const result = sizes.reduce((sum, x) => sum + x, 0);
        //
        //Return the result
        return result;
    }
    //
    //Create the homozone's content cells and map them to the tds of the HTML 
    //table element. Two structures are initialized simultaneously:
    //- cells indexed by text keys borrowed from the axis seeds
    //- cells indexed by numeric values, so that teh cells can be accessed using
    //a numeric row/column coordinate system   
    async init_cells() {
        for (const homozone of this.children.by_position)
            await homozone.init_cells();
    }
}
//
//Modelling a table's td/th grid. By the way, Is there any structural difference 
//between the HTML th and td elements apart from styling? The difference is more 
//semantic than structural -- according to ChatGPT
export class grid extends tabulator {
    td;
    relative;
    index;
    //
    //A grid has an io to support data entry; the default io type is readonly
    io;
    //
    //The initial value of a cell is defined to be null. Compare this value with 
    //that of an io to decide if a change has occurred or not (and consequently 
    //whether we need to initiate a write or not)
    value = null;
    //
    //The HTML element that provides the visual cue within a cell.  
    constructor(td, parent, 
    //
    //The following 2 coordinates allow us to access data that are associated 
    //with axes values, e.g., seeding information for data loading
    //
    //The relative coordinates of this cell within the parent homozone
    relative, 
    //
    //The row and column indices of this cell in the cells object of the 
    //parent homozone
    index, 
    //
    //The ancestors of a cell are the 2 row/column homoaxis. If no axis
    //are define, then retirn teh parent homozone
    options) {
        super(parent, options);
        this.td = td;
        this.relative = relative;
        this.index = index;
    }
    //Refresh a cell is to show the zone that has a valid HTML table.
    async refresh() {
        //
        //Get the zone the table
        const table = this.parent.table;
        //
        //Show the table zone afresh. This cycle type is a review
        await table.zone.review({ type: 'repeat' });
    }
    //The signature of a grid is a an identification string (not necesarily 
    //friendly or unique) used for targeting a cell as closely as possible
    //during debugging. It is generated if you right click on a cell when the
    // signature is console logged. The key components of a signature are:-
    get signature() {
        //
        // ...the css of the element where the this cell's table is anchored
        const anchor = this.search_option('anchor');
        const css = typeof anchor === 'string' ? anchor : '';
        //
        // ...the class name associated with the zone of the table where this
        // cell occurs
        const str = this.search_option('class_name');
        const class_name = str ?? '';
        //
        //...the position (pz) of the homozone (that contains this cell) if it is 
        // part of a heterozone
        const pz = this.parent.position?.coord;
        const position = pz ? `[${pz[0]}, ${pz[1]}]` : '';
        //
        // ...the position (pi) of this cell in the parent homozone
        const pi = this.index;
        const index = `[${pi[0]}, ${pi[1]}]`;
        //
        //Signature is a combination of all these components with a slash separator
        const signature = [css, class_name, position, index].join('/');
        //
        //Compile the desired debugging string that can be used for condition
        //breaking when this matches to this cell
        return signature;
    }
    //Th id of a cell, for debugging purposes
    get id() {
        //
        return `homozone[${this.parent.id}]/[${this.index}]`;
    }
    //Use the raw axes of the parent homozone to get the ancestors of 
    //a cell, thus ensuring that the tabulation hierarchy is not broken even
    //if a raw axis is undefined. This is important for accessing ancestral options
    //from a cell. The ideal hierarchy of a cell should be:-
    //cell->tick?->homoaxis?->homozone->heterozone?->browser?
    //NB. The homaxis, and therefore the tick, may be undefined, implying that the
    //cell cannot access options defined at the homozone level. When that is the
    //case, the cell's parent should point to the homozone
    //The ancestors of a cell are the horizontal and vertial ticks of of the 
    //homoaxes. If the axies are not defined, then the homozone is the ancestors
    //are defined, then the?? 
    get guardians() {
        //
        //Get the homoaxis of this cell
        const axes = this.parent.axes_raw;
        //
        //If the axes are not defined, then return the homozone as the tabulator
        if ((!axes))
            return [this.parent];
        //
        //Get the index of the cell
        const [r, c] = this.index;
        //
        //The axes are defined; destructure them
        const [row, col] = axes;
        //
        //Get the row and column ticks
        const tickr = row ? row.ticks.find(tick => tick.mark === r) : undefined;
        const tickc = col ? col.ticks.find(tick => tick.mark === c) : undefined;
        //
        //If both ticks are defined, then return them as tabulators of this cell
        if (tickr && tickc)
            return [tickr, tickc];
        //
        //If either of the ticks is defined return it as the ancestor
        if (tickr)
            return [tickr];
        if (tickc)
            return [tickc];
        //
        //If none of the ticks is defined, then the parent homozone is the 
        //ancestor
        return [this.parent];
    }
    //
    //Use the relative position of a cell to retrieve its associated ticks
    get tick() {
        //
        //The (relative) position of this cell provides the link to an axis tick
        const position = this.relative;
        //
        //Destructure the cell's position to get the numeric indices of the ticks
        const [row, col] = position;
        //
        //Get the underlying axis in the row dimension
        const row_axis = this.parent.axes[0];
        //
        //Get the tick at the row'th position
        const row_tick = row_axis.ticks[row];
        //
        //Get the underlying axis in the col dimension
        const col_axis = this.parent.axes[1];
        //
        //Get the tick at the row'th position
        const col_tick = col_axis.ticks[col];
        //
        //Return the ticks
        return [row_tick, col_tick];
    }
    //
    //Complete the asynchronous process after a cell is constructed
    async init() {
        //
        //Show the cell in edit mode, if requested
        if (this.search_option('mode') === 'edit')
            this.td.classList.add('updateable');
        //
        //Cast this grid to a cell, so that the richer version of a grid is available
        //for event handling
        const cell = this;
        ///
        // On click, select a cell using delayed single-click handling.  Remember 
        // a double click produces 2 click event listeners in this sequence
        //click → click → dblclick
        //So, the logic for handling genuine single clicks must be modified to
        //take care of this reality and to ensure single clicks are handled
        // correctly. Note the use of the td as the home of the timeout -- rather
        //than this grid's instance. The explanation was not clear
        this.td.onclick = (evt) => {
            //
            // Stop propagation only if needed
            evt.stopPropagation();
            //
            // Clear any pending single-click handler. Useful during for the 2nd 
            // click, this clearing the timer setup in the first click
            clearTimeout(this.td._click_timeout);
            //
            // Start a new timer for single click
            this.td._click_timeout = setTimeout(async () => {
                //
                // Ignore clicks when in current mode
                if (cell.td.classList.contains('current'))
                    return;
                //
                await this.parent.onclick(cell, evt);
            }, 250);
        };
        ///
        // Handle genuine double clicks cleanly. Remember a double click
        //produces 2 click event listeners in this sequence
        //click → click → dblclick
        //So, the logic for handling genuine single clicks must be modified to
        //take care of the double click reality
        this.td.ondblclick = (evt) => {
            //
            // Stop propagation
            evt.stopPropagation();
            //
            // Cancel the 2nd click caused by the double click
            clearTimeout(this.td._click_timeout);
            //
            // Now run the double-click handler
            this.parent.ondblclick(cell, evt);
        };
        //
        //Add the context menu event listener to be programmed at the homozone 
        //level
        this.td.oncontextmenu = (evt) => this.parent.oncontext_menu(cell, evt);
        //
        //Hide the cell, if necessary
        if (this.hidden)
            this.td.hidden = true;
        //
        //Style borders to show parent demarcation
        this.demarcate();
        //
        //Classify the cell, if need be
        let name;
        if (name = this.search_option('class_name'))
            this.td.classList.add(name);
        //
        //Add the quick and dirty color (without having to chamge your css)
        if (name = this.search_option('color'))
            this.td.style.backgroundColor = name;
    }
    //
    //Style borders to show parent homozone demarcation
    demarcate() {
        //
        //Border styling depends on the cells relative position...
        const position = this.relative;
        //
        //...and the position of the bottom right corner of the homozone
        const size = this.parent.effective_size;
        //
        //Get the td's class list
        const class_list = this.td.classList;
        //
        //If this cell is on the left edge,  then the cell's left border will be styled
        if (position[1] === 0)
            class_list.add('left');
        //
        //If this cell is on the right edge, then then its right border wil be styled
        if (position[1] === size[1] - 1)
            class_list.add('right');
        //
        //If this cell is on the top edge, then style the top border
        if (position[0] === 0)
            class_list.add('top');
        //
        //If this cell is on the bottom edge, then style the bottom border
        if (position[0] === size[0] - 1)
            class_list.add('bottom');
    }
    //Determines if this cell is hidden or not. A cell is hidden if :-
    //- any of its ticks is hidden
    //- or any of its axis is hidden
    //- or the hidden option is set
    get hidden() {
        //
        //Look both in the row and column direction for the hidden setting
        for (const dim of [0, 1]) {
            //
            //Get the axis of the cell in the current direction
            const axis = this.parent.axes[dim];
            //
            //The cell is hidden if the axis is hidden
            if (axis.hidden)
                return true;
            //
            //Check the ticks
            //
            //Get the relative position, i, of this cell in the current dimension
            const i = this.relative[dim];
            // 
            //If the tick at position i is hidden then the cell is hidden
            if (axis.ticks[i].hidden)
                return true;
        }
        //
        //A cell is hidden if the options suggest so
        return super.hidden;
    }
    //
    //Create and initialize the io of this cell by looking at the tabulation 
    //hierarchy for the nearest:-
    //- user preference, specified as a view option 
    //- the unbounded database column that that labels this cell, 
    //in that order. If none of these methods yields an io, then assume it is 
    //read-only
    async init_io() {
        //
        //Search the io_type based on the nearest user preference up the
        //tabulation hierarchy
        let io_type = this.search_option('io_type');
        //
        //If a non-default io_type is found, then use it to create the io (with 
        //no options). 
        if (io_type && io_type !== 'default')
            return await io.create_io(this.td, io_type, this, {});
        //
        //No user io_type preference found. Deduce the io from the data model
        const col = this.deduce_column();
        //
        //If a database column can be deduced then use it to deduce the cell's io
        if (col)
            return io.deduce_io(this.td, col, this, {});
        //
        //If the io cannot be deduced so far, then assume it is a read-only, with
        //no options.
        return await io.create_io(this.td, 'read_only', this, {});
    }
    //A grid has no capability of deducing a database column; a cell has
    deduce_column() { return; }
    //Removes duplicates from the list of  seeds
    uniquefy_seeds(seeds) {
        //
        //Start with an empty result of seeds
        const result = [];
        //
        //For each member seed, add it to the result if there is no match
        for (const seed of seeds) {
            //
            //Find the seed in the result
            const found = result.find(l => l.col === seed.col
                && l.alias === seed.alias
                && l.ovule === seed.ovule
                && l.parent === seed.parent);
            //
            //Add the seed to the result if not found
            if (!found)
                result.push(seed);
        }
        //
        return result;
    }
    //Description of a cell, for debugging purposes
    get description() {
        //
        const relative = `[${this.relative[0]}, ${this.relative[1]}]]`;
        const index = `[${this.index[0]}, ${this.index[1]}]]`;
        //
        return `homozone:'${this.parent.id}, 'relative:'${relative}', index:'${index}, value:'${this.io.value}'`;
    }
    //
    //Override option simplification to take cae of tick and cell options
    simplify_option(option) {
        //
        //The simplification depnds on the type of option key
        switch (option.key) {
            //
            //For cells...
            case 'cells': return this.simplify_cells(option);
            case 'ticks': return this.simplify_ticks(option);
            default: return [option];
        }
    }
    //
    //Simplify complex cell options to basic ones, if applicable.
    simplify_cells(option_in) {
        //
        //Destructure teh option to reveal its values
        const { value, source } = option_in;
        //
        //Cast the value the cells option.
        const value2 = value;
        //
        //If the value is not defined, then there must be an issue
        if (!value2)
            throw new mutall_error(`Unexpected data type; where an array of cells was expected`);
        //
        //Get the row and column indices of this grid, taking care of the current
        //orientation
        const [row, col] = this.orientate([this.index[0], this.parent.orientation], this.index[1]);
        //
        //Find the option that matchess this cell
        const option = value2.find(([r, c]) => r === row && col === c);
        //
        //Return an empty list if no option matches this grid cell
        if (!option)
            return [];
        //
        //Get the cell options
        const view_options = option[2];
        //
        //Packege the view options into a source/view_options pair
        const cell_options = [[source, view_options]];
        //
        //Split the cell options into small components
        const split_options = source.split_options(cell_options);
        //
        //Return the split options
        return split_options;
    }
    //
    //Simplify complex tick options to basic ones, if applicable.
    simplify_ticks(option_in) {
        //
        //Destructure the option to reveal its values
        const { value, source } = option_in;
        //
        //Cast the value the ticks option.
        const tick_options = value;
        //
        //If the value is not defined, then there must be an issue
        if (!tick_options)
            throw new mutall_error(`Unexpected data type; where an array of tick options was expected`);
        //
        //Start with an empty list of result
        const result = [];
        //
        //Collect the options that fall on a tick mark that shares the same index
        // as this cell
        for (const dim of [0, 1]) {
            //
            //Get the tickmark to use
            const mark = this.index[dim];
            //         
            //Get the tick_option that matches this tick
            const tick_option = tick_options?.find(toption => toption[0] === mark);
            //
            //Abort the rest of the process if we cannot find a match
            if (!tick_option)
                continue;
            //
            //Simplify the tick option
            const simple_options = this.simplify_tick_option(tick_option, source);
            //
            //Add the simple options to the result
            result.push(...simple_options);
        }
        //
        return result;
    }
}
//The result of compiling raw metadata is a field.
export class field extends view {
    name;
    pollenin;
    parent;
    options;
    //
    constructor(
    //
    //Name of the field
    name, 
    //
    //Raw materials for constructing pollen
    pollenin, 
    //
    //Link to the view hierarchy
    parent, options) {
        super(parent, options);
        this.name = name;
        this.pollenin = pollenin;
        this.parent = parent;
        this.options = options;
    }
    //Convert the half-baked pollen of this field to full pollen, given the 
    //pollinator agent
    create_pollen(agent) {
        //
        //Start with an empty list of pollen
        const result = [];
        //
        //Loop thrpugh all the Ipollen objects of this field
        for (const pollenin of this.pollenin) {
            //
            //Create the pollen grain
            const grain = new pollen(pollenin, agent);
            //
            //Save the grain of pollen
            result.push(grain);
        }
        //
        //Return the grains of pollen
        return result;
    }
    //Merge this and the given field
    merge(given) {
        //
        //If there is no given field, then the merge is not possible
        if (!given)
            return;
        //
        //Merge the field names, by simply reporting an error if they are 
        // different
        if (this.name !== given.name)
            throw new mutall_error(`This metadata instance cannot be merged with the given one because the field names are different`);
        //
        //Merge the raw pollen materials
        for (const material of this.pollenin)
            this.merge_materials(material);
        //
        //Merge the options
        this.options = { ...this.options, ...given.options };
    }
    //Merge the raw pollen materials of this field with the given ones
    merge_materials(given) {
        //
        //Find a pollinator of this metadata instance that is similar to the 
        // given one
        const match = this.pollenin.find(Ipollen => this.match_materials(Ipollen, given));
        //
        //If no match is found, then add the pollinator to thoses of this instance
        //Otherwise ignore it
        if (!match)
            this.pollenin.push(given);
    }
    //Two pollen materials, x and y,  match if...
    match_materials(x, y) {
        //
        //Convert the x pollinator to a label
        const xlabel = this.Ipollen_2_label(x);
        //
        //Convert the y pollinator to label
        const ylabel = this.Ipollen_2_label(y);
        //
        //Return true if the string versions are equal
        return JSON.stringify(xlabel) === JSON.stringify(ylabel);
    }
    //Convert this field to a tick option
    tick_option() {
        //
        //The field name should match she tick mark
        const mark = this.name;
        //
        //The table options are those of this metadata
        const table_options = this.options ?? {};
        //
        //The labels come from this metadata
        const labels = this.labels;
        //
        //Complile the tick option tuple
        const tick_option = [mark, table_options, ...labels];
        //
        //Rteurn teh tick option
        return tick_option;
    }
    //
    //Convert an ovule to a basic value. Ovules are used in pollination to
    //produce seeds
    static convert_ovule_2_value(ovule) {
        //
        //Destructure an ovule type
        //type ovule = cell|basic_value|listener
        //
        //If the ovule is a cell, then return its io value, if defined; otherwise
        //a null
        if (ovule instanceof grid)
            return ovule.io?.value ?? null;
        //
        //If the ovule is an HTML input element, such as input, textarea or select
        //then return its value 
        if (ovule instanceof HTMLElement)
            return ovule.value;
        //
        //If the ovule is a string null, then convert to a real null
        if (ovule === 'null')
            return null;
        //
        //The ovule must be a basic value, so no conversion is needed. Return it 
        //as it is 
        return ovule;
    }
    //
    //Derive labels from this metadata
    get labels() {
        //
        //Convert the pollinators to labels
        const labels = this.pollenin.map(pollinator => this.Ipollen_2_label(pollinator));
        //
        //Retirn the labels
        return labels;
    }
    //Convert a pollen materials, Ipolen, to a label
    Ipollen_2_label(x) {
        //
        //Destructure the pollinator
        const { col, alias, glue: ovule } = x;
        //
        //Define the fields of a label
        const ename = col.entity.name;
        const cname = col.name;
        const dbname = col.entity.dbase.name;
        //
        //Convert the ovule to a basic value -- the expression field of a
        // label. It may be undefined
        const exp = ovule ? field.convert_ovule_2_value(ovule) : undefined;
        //
        //Compile the label
        const label = [exp, ename, cname, dbname, alias];
        //
        return label;
    }
    ///
    // Analyze the named field in the metadata interface to find a matching column  
    // from the given database. The full syntax for a metadata column name is:  
    // - dbname.ename.cname:alias  
    // Note: Avoid using '#' as a naming symbol, as MySQL treats it as a comment.  
    // Returns metadata class instances.
    static async parse(raw, parent) {
        //
        //Destructure the raw metadata interface
        const { 
        //
        //The fully qualified name of the database column, complete with options
        //e.g. -dbname.ename.cname:alias
        name: fqname, 
        //
        //Size of the column
        len, 
        //
        //Data type for the column, (str)ing or (int)eger
        native_type, 
        //
        //Name of the source table, if present.
        //It is needed for resolving cases of e.g., name:consumer, where 
        //the table is not explicity provided. 
        table: tname } = raw;
        //
        //Extract options attached as symbols to the fully qualified column name
        //to at the field name with an alias, eg, 
        const { options, fname } = this.extract_options(fqname);
        //
        //Get the metadata column and its alias
        const [col, alias] = parent.get_metadata_col(fname, tname);
        //
        //Compile all the options, so far (including the incoming ones)
        const all_options = { ...options, maxlength: len, data_type: native_type };
        //
        //If the column is still undefined, then return a field without any pollen
        //NB.Use the fully qualified field name
        if (!col)
            return new field(fqname, [], parent, all_options);
        //
        //The column is defined: combine the construction materials for pollen
        //
        //The glue for ordinary pollen is undefined
        //Assume the genesis of this pollen is the parent of those field
        const Ipollen = { col, alias, glue: undefined, genesis: parent, options: all_options };
        //
        //Compile the column and alias; then return the resulting field NB. Use
        //the fully qualified name
        return new field(fqname, [Ipollen], parent, all_options);
    }
    //
    //Extract options preceeding the column name, e.g., !, - +, etc
    static extract_options(fname) {
        //
        //Get the leading character
        const char = fname[0];
        //
        //Starting with an empty option....
        const options = {};
        //
        //By default, an option will be extracted
        let extracted = true;
        //
        //Add the option that is defined by leading character
        switch (char) {
            //
            //Add the hidden option
            case '-':
                options['hidden'] = true;
                break;
            //
            //Add the read-only option
            case '!':
                options['io_type'] = 'read_only';
                break;
            //
            //Indicate that noting was extracted
            default: extracted = false;
        }
        //
        //Get the remainder after extracting the leading option
        const remainder = extracted ? fname.substring(1) : fname;
        //
        //Return teh result
        return { options, fname: remainder };
    }
}
//The class that implements shared methods specified in the ipollinator interface
class pollinator extends view {
    //
    constructor(agent, options) {
        super(agent, options);
    }
    //Create pollen from the user defined labels of the give agent homozone agent
    async create_udf_pollen() {
        //
        //Use this homozone's available options to select all its labels
        const labels = this.select_labels();
        //
        //To compile pollen from the labels, start with an empty list of the desired result
        const pollens = [];
        //
        //Compile each label to a pollen grain and collect it into the list  
        for (const label of labels) {
            //
            //Label compiling is asynchronous, so mapping is not an option
            const pollen = await this.compile_label(label);
            //
            pollens.push(pollen);
        }
        //Return the pollinators
        return pollens;
    }
    //
    //Compile a label (and its source) to a pollen grain
    async compile_label(mylabel) {
        //
        //Destructure my label into a label and where it came from
        const [label, genesis] = mylabel;
        //
        //Destructure the label
        const [glue, ename, cname, dbname, alias] = label;
        //
        //Formulate a column using the given entity, column and 
        //database names
        const col = await this.get_column(ename, cname, dbname);
        //
        //Compile the pollen construction materials, setting the alias to empty 
        // if undefined
        const pollenin = { col, alias: alias ?? [], glue, genesis };
        //
        //Formulated a pollinator -- an active from of Ipollen 
        const Pollen = new pollen(pollenin, this.parent);
        //
        //Return the pollinator
        return Pollen;
    }
    //Select labels (and their sources/genesis) of this cell from the available options
    select_labels() {
        //
        //Get all the available options for this cell
        const options = this.parent.available_options;
        //
        //Select the options that are labels
        const label_options = options.filter(opt => opt.key === 'labels');
        //
        //Convert the label options to labels, starting with an empty list
        const result = [];
        for (const option of label_options) {
            //
            //Destructure the label option to reveal its components
            const { key, value, source } = option;
            // 
            //Discard the key. The value is of type...
            const labels = value;
            //
            //For each label, construct the label/source turple
            for (const label of labels)
                result.push([label, source]);
        }
        //
        //Return the labels
        return result;
    }
}
//
// Pollen is teh active form of Ipollen
export class pollen extends view {
    agent;
    //
    //
    //The source of this pollinator that allows us to calculate relational 
    //distance between this pollinator and some reference cell 
    genesis;
    //Information coming from the pollen construction material, similar to the
    //biologicl soropollenin
    col;
    alias = [];
    glue;
    //
    //The type of pollen, depending the the type of of pollination agent
    type;
    //    
    constructor(
    //
    //The raw pollen making material
    pollenin, 
    //
    //The pollination agent that carries this pollen
    agent, 
    //
    options) {
        super(agent, options);
        this.agent = agent;
        //
        this.genesis = pollenin.genesis,
            this.col = pollenin.col;
        this.alias = pollenin.alias;
        this.glue = pollenin.glue;
        this.type = agent.name;
    }
    ;
}
//
//A cell is a grid that can write/plant seeds to a database.
export class cell extends grid {
    //
    //The principal (isa) seeds of the current reference cell. They are used for
    //determining the io of a cell
    principals;
    //
    //The pollen of a cell, derived from pollinators such as homo.ticks, 
    // homo-axes and homozone pollinators. Pollen is set during initialization 
    pollen;
    //
    //Seeds resulting from self pollination
    pollination;
    //
    //The HTML element that provides the visual cue within a cell.  
    constructor(td, parent, 
    //
    //The following 2 coordinates allow us to access data that are associated 
    //with axes values, e.g., seeding information for data loading
    //
    //The relative coordinates of this cell within the parent homozone
    relative, 
    //
    //The row and column indices of this cell in the cells object of the 
    //parent homozone
    index, 
    //
    //The ancestors of a cell are the 2 row/column homoaxis. If no axis
    //are define, then retirn teh parent homozone
    options) {
        super(td, parent, relative, index, options);
    }
    //
    //Harvest seeds found in the view hierarchy, staring from this cell
    *harvest_view_hierarchy(view) {
        //
        //Get the label info from the current options
        const labels = view.options?.labels ?? [];
        //
        //Loop throuh all the labels and yielding a seed for each one of them
        for (const label of labels)
            yield this.convert_label_2_seed(label, view);
        //
        //Climb up the hierarchy tree
        const parent = view.parent;
        //
        //If the parent is defined, use it to repeat this process
        if (parent)
            yield* this.harvest_view_hierarchy(parent);
    }
    //
    //Covert a label to a seed
    convert_label_2_seed(label, view) {
        //
        //Destructure the label
        const [exp, ename, cname, dbname, alias] = label;
        //
        //The expression must be defined
        if (!exp)
            throw new mutall_error(`The expression of a global seed must be defined`);
        //
        //Open the database if it is provided; otherwise use the default one
        const dbase = this.get_dbase(dbname);
        //
        //Get the named entity
        const entity = dbase.get_entity(ename);
        //
        //Get teh named column
        const col = entity.columns?.[cname];
        //
        //Report an error if the column is not defned
        if (!col)
            throw new mutall_error(`Column ${ename}.${cname} is not known in label '${JSON.stringify(label)}'`);
        //
        //Create a seed
        //
        //Create the pollenin.
        //The glue is th expression; the genesis of the pollen (to be used 
        // for hierarchical distance calculation is the view)
        const pollenin = { col, alias: alias ?? [], glue: exp, genesis: view };
        //
        //Compile the pollen. 
        //The pollination agent is the cell's homozone
        const Pollen = new pollen(pollenin, this.parent);
        //
        //The seed type is the is from pollen that is available in teh global 
        // view hierarchy
        //The label exprssion is the ovule
        //The reference cell is this one
        const Seed = new seed('global', exp, Pollen, this);
        //
        //Yield the seed
        return Seed;
    }
    //
    // Selects this cell and its associated row in the root table. 
    // This ensures only one cell is visually highlighted for each root table
    select() {
        //
        //Save the seletion status of this cell, because we are about to clear it
        const selected = this.is_selected;
        //
        //Clear the current selections of this cell's parent (table) including
        //this cell
        this.parent.remove_class_name('selected');
        //
        //If the cell was not selected, select it; otherwise leave it alone
        if (!selected) {
            //
            // Get the HTML table cell (`<td>`) element associated with this cell.
            const td = this.td;
            //
            // Mark this `<td>` element as selected.
            td.classList.add('selected');
            //
            // Also select the parent `<tr>` (table row) of this cell for full-row highlighting.
            const tr = td.parentElement;
            //
            // If the parent is a valid table row, mark it as selected.
            if (tr instanceof HTMLTableRowElement)
                tr.classList.add('selected');
        }
        //
        //Update the underlying homozone's selection to this cell
        this.parent.selection = this;
        //
        //A newly selected record, e.g., a patient, may make the identifiers of
        //another panel's new record known: check the touched new-record rows
        //soon. Why here: the selection is only now settled, a moment after
        //the click that made it
        this.get_nearest_ventity(this)?.parent.schedule_new_record_check();
        //
        // Scroll the containing <td> into view
        this.td.scrollIntoView({ block: 'center' });
    }
    //Test if this cell is selected or not
    get is_selected() {
        //
        //A cell is selected if its td is classified as such
        return this.td.classList.contains('selected');
    }
    ;
    //
    // Collect the seeds resulting from the interaction of this cell
    // with her pollen. This process is analogous to self-pollination in biology 
    // and is important for deriving a cell's io.
    pollinate_self(type) {
        //
        //Collect seeds, binding where possible, the pollen of this cell with 
        // an ovule. The ovule may either be this cell or her indexing names, 
        // depending on the pollinators
        //
        //Start with an empty list of seeds
        const seeds = [];
        //
        //For each grain of pollen produce a seed
        for (const pollen of this.pollen) {
            //
            //Bind the pollen to this  cell (ovule) to generated the seed.
            // Technically a seed is a pollen with a definitely bound ovule
            //
            //If this pollen's glue is already bound, i.e., glue!==undefined, then 
            // use it as the ovule; otherwise use the reference cell, guided by 
            // the pollination agent
            const ovule = pollen.glue !== undefined ? pollen.glue : pollen.agent.select_ovule(this);
            //
            //Use the bound ovule to create the seed. This reference cell and 
            // the genesis of the pollen is later used to calculate its relational
            // distance, which allows us to select/filter the most viable seeds
            const Seed = new seed(type, ovule, pollen, this);
            //
            //Add the seed to the collection
            seeds.push(Seed);
        }
        ;
        //
        return seeds;
    }
    //Extend the initialization of a grid to that of a cell (which is capable of
    //of writing to a database)
    async init() {
        //
        //Do the default initialization which focusses on the td element, adding,
        // for instance, click events, cell stylings, etc.
        await super.init();
        //
        //This is how the cell extemnds the grid
        //
        //Collect the pollen of this cell from the various types of 
        // pollinators: homozone, homo-axes and and ticks
        this.pollen = this.collect_pollen();
        //
        //Collect the dirty seeds resulting from self pollination.
        this.pollination = [...this.pollinate_self('self_pollination')];
        //
        //Get the principal seeds; they determine the entities to be associated
        // with this cell. Multiple principals are possible; they mean that the 
        // value can be associated with more than one entity 
        this.principals = [...this.get_principal_seeds()];
    }
    //Collect pollen from the various types of pollinators: homozone, homo-axes 
    // and homo-ticks. By this time all pollinators must have been initialized
    //with their own pollen
    collect_pollen() {
        //
        //Collect pollen from the homozone pollinator. Apply the ! only after
        //ensuring that the pollen in the underlying homozone pollinator are 
        // initialized
        const homozoners = this.parent.pollen;
        //
        //Collect pollen from axis_of_values, bounding this cell, if any
        const p1 = this.parent.axes[0] instanceof homo.axis_of_values ? this.parent.axes[0].pollen : [];
        const p2 = this.parent.axes[1] instanceof homo.axis_of_values ? this.parent.axes[1].pollen : [];
        //
        //Collect pollen from the axes of this cell, a.k.a., labels. Apply 
        // the ! only after ensuring that the axes' pollen are initialized
        const labels = [...p1 ?? [], ...p2 ?? []];
        //
        //Collect pollen from the tick pollination agents. Apply the ! after
        //ensuring that the ticks' are initialized
        const tickers = [...this.tick[0].pollen, ...this.tick[1].pollen];
        //
        //Collect pollen from all the different pollinators
        const result = [...homozoners, ...labels, ...tickers];
        //
        //Return the result
        return result;
    }
    //
    //Harvest seeds resulting from pollination of cells in sibling panels
    //Such zones should be active implying that their currently 
    //selected cells are related to this reference one 
    *harvest_foreign_panels() {
        //
        //Search the nearest reference panel up the view hierarchy
        const ref = this.search_panel(this);
        //
        //Discontinue if no panel is found
        if (!ref)
            return;
        //
        //Collect siblings of this reference panel that have a selection
        const selections = ref.siblings.filter(panel => panel.selection);
        //
        //For each panel of this page that has a selection, generate the asciated seeds
        for (const panel of selections) {
            //
            //Get the new reference cell as the panel's selection.
            const cell = panel.selection;
            //
            //Generate seeds using this new reference as the pollination driver
            for (const seed of cell.pollinate_self('local_neighbourhood'))
                yield seed;
        }
    }
    //
    //Search the nearest reference panel up the view hierarchy
    search_panel(view) {
        //
        //Return the view if it is a panel
        if (view instanceof ventity)
            return view;
        //
        //Get the parent of the view
        const parent = view.parent;
        //
        //Test if view has a parent or not; return if not
        if (!parent)
            return;
        //
        //Use the parent to continue the search
        return this.search_panel(parent);
    }
    //
    //Collect the principal/isa seeds of this cell. The seed describes the 
    //current cell as a named column from a spefic database and alias. The isa
    //seed sets the entity to be associated with the cell, and consequently
    //determines the subordinate hasa seeds.
    get_principal_seeds() {
        //
        //The best principal seeds are those seeds from self polinationm and
        // whose ovule is this cell.
        const best = this.pollination.filter(seed => seed.ovule === this);
        //
        //If the list is not empty, then  return them
        if (best.length > 0)
            return best;
        //
        //The next good principal seeds are those with primary keys with a null 
        // values and reference abstract entities, i.e., those that have no attrobutes
        const nexts = this.pollination.filter(seed => seed.col instanceof primary && seed.col.entity.is_abstract);
        //
        //Return the next best principlas if any
        return nexts;
    }
    //
    //Tests if the isa is similar to the has alias. Consider aliases where
    //a child[1,2] hasa mother[1]
    //The alias of the child isa, and that of the mother hasa. That of the hasa
    //is shorter than than of the isa
    similar_aliases(hasa, isa) {
        //
        //Only aliases of the normal type are considerd. Negative aliases are not
        if (Array.isArray(hasa) && Array.isArray(isa)) {
            //
            //Two aliases are similar if they are equal
            if (view.alias_are_equal(isa, hasa))
                return true;
            //
            //The hasa relation is shorter than the isa; otherwise they are not similar
            if (!(hasa.length > isa.length))
                return false;
            //
            //Make a copy of the array to avoid modifying he original. Then remove 
            //last element
            const hasa_copy = [...hasa];
            //
            //If the copy was empty, the there is no alias similarity
            if (!hasa_copy.pop())
                return false;
            //
            //Slice the has from the end
            return this.similar_aliases(hasa_copy, isa);
        }
        //Neagtive arrays are not handled
        throw new mutall_error('Negative arrays are not supported by this version');
    }
    //Returns the first principal non-primary column of this cell to be used in 
    //deducing the io of this cell
    deduce_column() {
        //
        //The column is undefined if there are no principal seeds
        if (!this.principals)
            return undefined;
        //
        //If there are no principals, then the fitting failed. The column cannot
        //be deduced....
        if (this.principals.length === 0)
            return undefined;
        //
        //...otherwise return the first seed that does not have a primary column
        const seed = this.principals.find(myseed => !(myseed.col instanceof primary));
        //
        //If the seed is found, return its colum; otherwise return undefined
        return seed ? seed.col : undefined;
    }
}
//
//The record class models a row or column of a homozone depending on its orientation
//It supports the opening of cells for data entry as well as writing them to 
//the database
export class record extends tabulator {
    ref;
    dim;
    //
    //The stylesheet for freezing the page
    static stylesheet;
    //
    //The last result from a write operation
    labels;
    //
    //The seeds of this writer
    seeds;
    //
    constructor(
    //
    //The reference cell used to create the record
    ref, 
    //
    //The direction, i.e., orienation, of this record on the homozone
    dim, 
    //
    //Requirements for a view 
    parent, options) {
        super(parent, options);
        this.ref = ref;
        this.dim = dim;
    }
    //
    //Write the this cell (or record it is on) to the database. This proceeds by 
    //identifying the celk's principal (is-a) seed and her other subordinates. 
    //The subordinate (has-a) seeds may be based on a primary key fiild, or other
    // keys that form an identification index of the principal entity
    //The function returns true if successful; otherwise false. The extra
    //labels are written too, e.g., a foreign key found by resolve_structurals
    async write(extra = []) {
        //
        //Use the view hierarchy to find and open the nearest database (and 
        // her dependants upto the 2nd generation) that are needed for writing 
        // data for this cell  
        const dbase = await this.open_databases();
        //
        //Fit this writer, i.e., cell or row record, to the current data model, thus 
        //harvesting all the the computation seeds needed for writing to the 
        // database. The seeds are harveste from cells of this record lonkin them 
        // to different sources, viz., locally homozone resulting from pollination, 
        // foreign panels and the view hierarchy  
        // 
        //Let the saving check whether we have collected sufficient 
        // seeds for writing or not. 
        //NB. Every cell that is considered for writing is marked as erroneous
        //until writing is successful
        const all_seeds = this.harvest_seeds();
        //
        //Remove seeds that are not viable, i.e., have meanigless (null) ovules
        const viable_seeds = all_seeds.filter(seed => seed.is_viable());
        //
        //Turn computation seeds to questionnaire versions, i.e., from 
        //{value, col, alias} to [value, ename, cname, alias, dbase]
        const labels = [...viable_seeds.map(seed => seed.label), ...extra];
        //
        //Let the user check or change the labels before writing them, if they
        //so wish, e.g., the tree view stamps the modified date of a node
        const modify_labels = this.search_option('on_before_write');
        if (modify_labels)
            await modify_labels(labels);
        //
        //Log the labels for debugging purposes
        console.log('labels', labels);
        //
        //Seeds have more information than labels
        console.log('viable_seeds', viable_seeds);
        //
        //Load the seeds, returning the quest.Imala result
        const result = await this.exec_php('questionnaire', [dbase.name], 'load', [labels]);
        //
        //If Imala vomproses of syntax errors, report them
        if (result.class_name === 'syntax') {
            //
            //Convert the syntax errors to simple report
            const syntaxes = result.errors.join('<br/>');
            //
            //Show the syntax errors
            myalert(syntaxes);
            //
            //Writing failed
            return false;
        }
        else {
            //
            //The result is a runtime version.
            //
            //If loading failed, discontinue and report the error
            if (result.summary !== 'ok') {
                //
                //Shhow the error summary
                myalert(result.summary);
                //
                //Writing failed
                return false;
            }
            //
            //Remove the red styling of the cells to indicate success
            this.document.querySelectorAll('td.error').forEach(td => td.classList.remove('error'));
            //
            //Extract and save the labels from the Imala
            this.labels = result.labels;
            //
            //Writing was successful
            return true;
        }
    }
    //
    //Open the nearest database (that is needed for writing data for this cell) 
    //from the view hiearrchy and her ancestors (upto the 2nd generation)
    async open_databases() {
        //
        //Get the nearest dayabase in the view hierarchy
        const dbase = this.get_dbase();
        //
        //Ensure that databases required by this one are also open
        //
        //Collect dabase names following the foreign key columns of all the entities
        //in the opened database
        const names = [...this.collect_dbnames(dbase)];
        //
        //Open the 2nd generation databases; typically mutall_users
        for (const name of names)
            await this.open_dbase(name);
        //
        return dbase;
    }
    //
    //Collet all database names that need to be opened to suppoty the given database
    *collect_dbnames(dbase) {
        //
        for (const ename in dbase.entities)
            for (const cname in dbase.entities[ename].columns) {
                //
                //Get teh namned column
                const col = dbase.entities[ename].columns[cname];
                //
                //Only foreign keys are considered
                if (!(col instanceof foreign))
                    continue;
                //
                //They must not be hierarchical
                if (col.is_hierarchical())
                    continue;
                //
                //get the referenced dbname
                const dbname = col.ref.dbname;
                //
                //Retirn the name
                yield dbname;
            }
    }
    //
    //Returns all the cells of this record by traversing the zones in the
    //directioon of  the record
    get cells() {
        //
        //Starting from the current reference cell, get the table zone
        const zone = this.ref.parent.table.zone;
        //
        //Collect the cells of this rceord
        const result = [...zone.collect_record_cells(this)];
        //
        //Return the result
        return result;
    }
    //
    //The tick mark that defined the record
    get mark() { return this.ref.index[this.dim]; }
    ;
    //The position of the homozone (that contains the reference cell) in the
    //a heterozone plan, if the homozone is indeed part of a heterozone
    get j() {
        //
        const position = this.ref.parent.position?.coord[this.dim];
        //
        //It is illegal to request for this position when it is undefined
        if (position === undefined)
            throw new mutall_error(`The j position is undefined`);
        //
        return position;
    }
    //Create a record from a reference cell
    static create(ref) {
        //
        //The homozone that contains the new reference cell
        const homozone = ref.parent;
        //
        //The orientation of the homozone
        const dim = homozone.orientation;
        //
        //There are no options associated with the record
        const options = {};
        //
        //Create the record
        const Record = new record(ref, dim, homozone, options);
        //
        return Record;
    }
    //To initialize does noting, but tabulator requires its implementation
    async init() { }
    //Harvest seeds from cells of this record from all different sources, viz., 
    //locally homozone resulting from pollination, foreign panels and the view hierarchy  
    harvest_seeds() {
        //
        //Define the desired result
        const result = [];
        //
        //Collect the seeds seeds from self pollination
        for (const cell of this.cells)
            result.push(...cell.pollination);
        //
        //Harvest seeds resulting from pollination of foreign panels, i..e,
        // panels other than the one containing this cell
        const foreigners = [...this.ref.harvest_foreign_panels()];
        //
        //Harvest seeds found in the view hierarchy, starting from this cell
        const globals = [...this.ref.harvest_view_hierarchy(this.ref)];
        //
        //Save the all the available seeds, including those from self pollination 
        result.push(...foreigners, ...globals);
        //
        //Clean the intermediate result
        const clean = this.clean_seeds(result);
        //
        //This is causing me a bit of problems. Switch it off until we get the
        //logic correct
        //
        //Resolve foreign/non-hierarchical keys to primary versions
        //clean.forEach(seed=>seed.resolve_foreigner());
        //
        //Resolve foreign hierarchical keys to primary versions aliased correctly
        //this.resolve_hierarchy(clean);
        //
        //Return the final seed cleaned seeds
        return clean;
    }
    //
    //The primary key of an existing record with the same identifiers as this
    //new record, if any, e.g., '848' for a new visit of patient 1014 on
    //2026-11-30 when that visit is already recorded. Why: the questionnaire
    //would otherwise overwrite the existing record's other values silently,
    //e.g., today's complaint. Undefined if there is none, or if any
    //identifier is not known yet, in which case the questionnaire decides
    async find_existing(labels) {
        //
        //The panel of the new record, and its entity, e.g., visit
        const panel = this.ref.search_panel(this.ref);
        if (!panel)
            return undefined;
        const dbase = this.get_dbase();
        const entity = dbase.entities[panel.entity_name];
        if (!entity)
            return undefined;
        //
        //Its identifiers, in index order, e.g., patient and date
        const ids = entity.ids ?? [];
        if (ids.length === 0)
            return undefined;
        //
        //The values that will be written
        const seeds = this.harvest_seeds();
        //
        //One condition per identifier, e.g., `patient` = '1014'
        const conditions = [];
        for (const col of ids) {
            //
            //Its value; without one there is no check
            const value = this.identifier_value(col, entity, seeds, labels);
            if (value === undefined)
                return undefined;
            //
            //The condition
            conditions.push(`\`${col.name}\` = ${ventity.quote(value)}`);
        }
        //
        //Look for such a record, e.g.,
        //  select `visit` as k from `visit` where `patient` = '1014' and `date` = '2026-11-30' limit 1
        const query = `select \`${entity.name}\` as k from \`${entity.name}\` where ${conditions.join(' and ')} limit 1`;
        const rows = await this.exec_php('database', [dbase.name, false], 'get_sql_data', [query]);
        //
        //Its primary key, if found
        return rows.length > 0 ? String(rows[0].k) : undefined;
    }
    //
    //The value an identifier of this new record will have, if known, e.g.,
    //'2026-11-30' for visit.date, or '1014' for visit.patient. Why the
    //several sources of a foreign key: the referenced record may be given in
    //the new row, clicked in its panel, or found by resolve_structurals (a
    //single tick, the only record shown, a related selection)
    identifier_value(col, entity, seeds, labels) {
        //
        //An attribute: the value typed (or defaulted) in the new row
        if (!(col instanceof foreign))
            return record.seed_value(seeds, entity.name, col.name);
        //
        //A foreign key given in the new row itself
        const given = record.seed_value(seeds, entity.name, col.name);
        if (given !== undefined)
            return given;
        //
        //The referenced table, e.g., patient. Why stop if the entity refers
        //to it twice: the clicked record could then be either reference
        const ref = col.ref.ename;
        const links = Object.values(entity.columns)
            .filter((c) => c instanceof foreign && c.ref.ename === ref).length;
        if (links !== 1)
            return undefined;
        //
        //A record clicked in the referenced panel
        const clicked = record.seed_value(seeds, ref, ref);
        if (clicked !== undefined)
            return clicked;
        //
        //A record found by resolve_structurals, e.g., the only one ticked
        const found = labels.find((label) => label[1] === ref && label[2] === ref);
        return found ? String(found[0]) : undefined;
    }
    //
    //Check that the structural data of this new record -- its identifiers and
    //mandatory columns -- is known, unambiguously, before it is saved. Why:
    //a record saved without them is refused by the database with a message
    //that is hard to act on, e.g., a visit without a doctor. Returns:
    //- labels: the foreign keys found other than by clicking, to be written
    //  with the record, e.g., [355, 'patient', 'patient', [], 'clinic'] for a
    //  visit whose patient is the only one ticked
    //- problems: what the user must do first, e.g.,
    //  "doctor: click (or tick) a doctor in the doctor panel"
    //A foreign key, e.g., visit.patient, is known in these ways, which must
    //all agree:-
    //- a record clicked in the referenced (patient) panel
    //- a single record ticked in that panel
    //- the only record that panel shows, or the only one in its table
    //- a record clicked (or singly ticked) in another panel that refers to
    //  it, e.g., a selected appointment gives a visit its patient and doctor
    async resolve_structurals() {
        //
        //The labels to add and the problems found
        const labels = [];
        const problems = [];
        //
        //The panel of the new record, and its entity, e.g., visit; without a
        //panel there is nothing to check
        const panel = this.ref.search_panel(this.ref);
        if (!panel)
            return { labels, problems };
        const dbase = this.get_dbase();
        const entity = dbase.entities[panel.entity_name];
        if (!entity)
            return { labels, problems };
        //
        //The values that will be written, from the seeds of this record
        const seeds = this.harvest_seeds();
        //
        //Check each structural column
        for (const col of entity.get_structural_cols()) {
            //
            //A column with a database default is filled by the database, e.g.,
            //visit.date with curdate()
            if (col.default !== null && col.default !== '' && col.default !== 'null')
                continue;
            //
            //An attribute must be given in the new row, e.g., a clinic's name
            if (!(col instanceof foreign)) {
                if (record.seed_value(seeds, entity.name, col.name) === undefined) {
                    problems.push(`${col.name}: type it in the new row`);
                }
                continue;
            }
            //
            //A foreign key is resolved from the panels
            const problem = await this.resolve_foreign(col, entity, panel, seeds, labels);
            if (problem)
                problems.push(problem);
        }
        //
        //Return the labels and problems
        return { labels, problems };
    }
    //
    //The value of the seed of the given column, if it has one that is not
    //empty, e.g., '2026-11-22' for visit.date
    static seed_value(seeds, ename, cname) {
        //
        //Find the seed of the column whose value is a basic value
        for (const seed of seeds) {
            if (seed.col.entity.name !== ename || seed.col.name !== cname)
                continue;
            const value = seed.label[0];
            if (value === null || value === undefined || value === '')
                continue;
            if (typeof value === 'string' || typeof value === 'number')
                return String(value);
        }
        return undefined;
    }
    //
    //Quote a value as an sql string literal, e.g., O'Brien becomes 'O''Brien'
    static quote(value) {
        return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
    }
    //
    //Escape text for showing in html, e.g., a friend such as "A <B>"
    static escape(text) {
        return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
    //
    //The primary key of the record in the given panel that is clicked, or
    //else the only one ticked, if any, e.g., '1014'
    static chosen_key(panel) {
        //
        //The clicked record
        const clicked = panel.selection;
        if (clicked)
            return String(clicked.index[clicked.parent.orientation]);
        //
        //The only ticked record
        const ticks = record.ticks_of(panel);
        if (ticks.length === 1)
            return String(ticks[0].index[ticks[0].parent.orientation]);
        return undefined;
    }
    //
    //The ticked cells of the given panel's selector
    static ticks_of(panel) {
        const selector = panel.organizer.children?.by_position
            .find((zone) => zone instanceof margins.selector);
        return [...(selector?.selections ?? [])];
    }
    //
    //Resolve the given structural foreign key of a new record, e.g.,
    //visit.patient, collecting the candidate records from the ways it can be
    //known. If they agree on one record that the seeds do not carry yet, a
    //label for it is added. Returns the problem to report, if any
    async resolve_foreign(col, entity, panel, seeds, labels) {
        //
        //The referenced table, e.g., patient, and its panel
        const ref = col.ref.ename;
        const ref_db = col.ref.dbname;
        const ref_panel = panel.siblings.find(p => p.entity_name === ref);
        //
        //The candidate records, as primary keys, each with how it was found,
        //e.g., '1014' -> ['clicked']
        const candidates = new Map();
        const add = (key, source) => {
            if (key === undefined)
                return;
            const sources = candidates.get(key) ?? [];
            if (!sources.includes(source))
                sources.push(source);
            candidates.set(key, sources);
        };
        //
        //Given in the new row itself, or clicked: the seeds that will be
        //written. Why the seeds count: they are what the database receives
        add(record.seed_value(seeds, entity.name, col.name), 'given in the new row');
        add(record.seed_value(seeds, ref, ref), 'clicked');
        //
        //Clicked, or the only one ticked, in the referenced panel
        const ticks = ref_panel ? record.ticks_of(ref_panel) : [];
        if (ref_panel?.selection)
            add(String(ref_panel.selection.index[ref_panel.selection.parent.orientation]), 'clicked');
        if (ticks.length === 1)
            add(String(ticks[0].index[ticks[0].parent.orientation]), 'ticked');
        //
        //The only record the referenced panel shows, if it is showing
        const showing = Boolean(ref_panel && !ref_panel.envelop?.classList.contains('hidden'));
        const shown = Object.keys(ref_panel?.cells_indexed ?? {});
        if (showing && shown.length === 1)
            add(shown[0], 'the only one shown');
        //
        //Through another panel whose chosen record refers to the referenced
        //table by exactly one foreign key, e.g., appointment.patient
        for (const other of panel.siblings) {
            //
            //Skip the referenced panel itself
            if (other === ref_panel)
                continue;
            //
            //The other panel's chosen record, if any
            const key = record.chosen_key(other);
            if (key === undefined)
                continue;
            //
            //Its foreign keys to the referenced table; one is needed
            const other_entity = this.get_dbase().entities[other.entity_name];
            const links = Object.values(other_entity?.columns ?? {})
                .filter((c) => c instanceof foreign && c.ref.ename === ref && c.ref.dbname === ref_db && !c.is_hierarchical());
            if (links.length !== 1)
                continue;
            //
            //Read the referenced record of the chosen one
            const ename = other.entity_name;
            const rows = await this.exec_php_nonparam('database', 'get_sql_data', [`select \`${links[0].name}\` as k from \`${ename}\` where \`${ename}\` = ${record.quote(key)}`], [this.get_dbase().name, false]);
            const value = rows[0]?.k;
            if (value !== null && value !== undefined && value !== '')
                add(String(value), `the ${ename} selected`);
        }
        //
        //If nothing was found yet, the only record of the referenced table
        if (candidates.size === 0) {
            const rows = await this.exec_php_nonparam('database', 'get_sql_data', [`select \`${ref}\` as k from \`${ref}\` limit 2`], [ref_db, false]);
            if (rows.length === 1)
                add(String(rows[0].k), `the only ${ref}`);
        }
        //
        //None found: say how to give one
        if (candidates.size === 0) {
            if (ticks.length > 1)
                return `${col.name}: ${ticks.length} ${ref} records are ticked; tick or click just one`;
            const hidden = Boolean(ref_panel?.envelop?.classList.contains('hidden'));
            return `${col.name}: click (or tick) a ${ref} in the ${ref} panel${hidden ? ' (show the ' + ref + ' panel first)' : ''}`;
        }
        //
        //More than one found: name them, so the user can resolve it
        if (candidates.size > 1) {
            const named = [...candidates].map(([key, sources]) => {
                const friend = ref_panel?.cells_indexed?.[key]?.[`${ref}_friend`]?.td.textContent?.trim();
                return `${record.escape(friend || ref + ' ' + key)} (${sources.join(', ')})`;
            });
            return `${col.name}: it is not clear which ${ref} -- ${named.join(' or ')}`;
        }
        //
        //One found: add it, unless the seeds carry it already. Why not when
        //the table refers to the referenced one more than once: the label
        //would not say which of the foreign keys it is for
        const [key] = [...candidates.keys()];
        const carried = record.seed_value(seeds, ref, ref) === key || record.seed_value(seeds, entity.name, col.name) === key;
        const links = Object.values(entity.columns).filter(c => c instanceof foreign && c.ref.ename === ref).length;
        if (!carried && links === 1)
            labels.push([key, ref, ref, [], ref_db]);
        return undefined;
    }
    //
    //Resolve foreign hierarchical keys to primary versions aliased correctly
    resolve_hierarchy(seeds) {
        //
        //This resolution is important only if there is at least one seed with
        //hierarchical column
        if (!seeds.some(seed => seed.col instanceof foreign && seed.col.is_hierarchical()))
            return;
        //
        //Loop through each seed resolving hierarchical one where necessary.
        for (const seed of seeds) {
            //
            //For hierarchical (foreign) seeds, resolve the column to primary; leave the alias 
            // as it is
            if (seed.col instanceof foreign) {
                //
                //resolve this forein key to its primary, unconditionally
                seed.resolve_2_primary(seed.col);
            }
            //
            //For non-hierarchical set the alias to be [0] 
            else {
                seed.alias = [0];
            }
        }
    }
    //
    //Clean the dirty/raw seeds. This is necessary because the multiple inheritance
    //characteristic of the tabulation hierarchy will definitely produce 
    //duplicate seeds because of shared ancestry.
    clean_seeds(dirty_seeds) {
        //
        //Clean the seeds by removing obvious duplicates resulting from the 
        //multiple parent possibility in the tabulation hierarchy
        const clean = this.clean_duplicates(dirty_seeds);
        //
        //Compact the cleaned seeds by using the shared pollen, i.e., column and alias
        const compacts = this.clean_compact(clean);
        //
        //Select the best seeds for each pollen, i.e., those closest to the 
        //reference cell
        const nearests = this.clean_nearests(compacts);
        //
        //Compact further by favoring non-basic ovules (i.e., cell and listener) 
        //over basic value where the seed's expression is a basic value expression.
        //What is the justification for this??
        //const bests:Array<compact> = nearests.map(compact=>this.clean_prefer_non_basic_ovules(compact));
        //
        //Construct the desired output, by retrieving the only remaining one element
        //This effectively means: 1 pollen one seed
        const output1 = nearests.map(({ sperm, seeds }) => seeds[0]);
        //
        //Remove non-viable seeds.
        const output = output1.filter(seed => seed.is_viable());
        //
        return output;
    }
    //
    //Clean the seeds by removing obvious duplicates resulting from the 
    //multiple parent possibility in the tabulation hierarchy
    clean_duplicates(dirty_seeds) {
        //
        //Start with an empty result
        const clean = [];
        //
        //Discard duplicates
        for (const seed of dirty_seeds) {
            //
            //Find this seed in the clean version
            const found = clean.find(x => x.is_equal_to(seed));
            // 
            //If not found then add it to the clean version; otherwise discard it
            if (!found)
                clean.push(seed);
        }
        //
        return clean;
    }
    //
    //Compact the cleans seeds, to get ready for selecting the better seeds
    clean_compact(clean) {
        //
        //Start with an empty compact
        const compacts = [];
        for (const seed of clean) {
            //
            //Test if the seed exists in the result
            const found = compacts.find(({ sperm: pollen, seeds }) => this.equal_pollen(seed.pollen, pollen));
            //
            //Test whether the seed was found or not
            if (found) {
                //
                //The seed was found in the compact: add it to its collection of seeds
                //
                //Destructure compact to access the collection
                const { sperm: sperm, seeds } = found;
                seeds.push(seed);
            }
            else {
                //
                //The seed was not found, create a new collection starting with the
                //seed
                //
                //Create a new compact
                const compact = { sperm: seed.pollen, seeds: [seed] };
                //
                //Add the compact to the result
                compacts.push(compact);
            }
        }
        //
        return compacts;
    }
    //
    //Compare 2 sperms, a.k.a., aliased columns, for equality
    equal_pollen(a, b) {
        //
        //Two sperms are not equal if the columns are different
        if (a.col !== b.col)
            return false;
        //
        //Two pollens are not equal if their aliases are different
        if (!view.alias_are_equal(a.alias, b.alias))
            return false;
        //
        //The two pollens are equal
        return true;
    }
    //
    //Select the seeds with the minimum distance to the reference cell for
    //each sperm and return the bindings
    clean_nearests(inputs) {
        //
        //Start with an empty list of zygotes
        const result = [];
        //
        for (const { sperm: pollen, seeds } of inputs) {
            //
            //Get the nearest seeds to the reference cell
            const bests = this.get_nearest_seeds(seeds);
            //
            //Save the result
            result.push({ sperm: pollen, seeds: bests });
        }
        //
        return result;
    }
    //
    //Find all seeds with the same shortest distance from the reference cell
    get_nearest_seeds(seeds) {
        //
        //If there are no seeds, return an empty list
        if (seeds.length === 0)
            return [];
        //
        // First, find the seed with the shortest distance to the reference cell
        const shortest = seeds.reduce((min, seed) => seed.distance < min.distance ? seed : min);
        //
        //Select all seeds that have that  shortest distance to the reference cell
        return seeds.filter(seed => seed.distance === shortest.distance);
    }
    //Returns the axis of this record depends on the reference cell -- its
    // parent homozone. Pick the axis paralel to the record's direction
    get axis() { return this.ref.parent.axes[this.dim]; }
    //
    //Opening a record for editing
    open() {
        //
        //Open every cell along the heterozone axis
        for (const cell of this.cells) {
            cell.td.classList.add('open');
        }
        //Put the whole page in frozen mode, except the record being edited
        this.freeze();
    }
    //Closing a record after edit
    close() {
        //
        //Remove the open class from every cell in the record
        for (const cell of this.cells) {
            cell.td.classList.remove('open');
        }
        //
        //Unfreeze the rest of the page to allow user interactions by  
        //removimg the stylesheet for freezing
        if (record.stylesheet)
            record.stylesheet.remove();
        //
        //Reset the record stylesheet
        record.stylesheet = undefined;
    }
    //
    //Freeze the page so that users can only interact with this record
    freeze() {
        //
        //Do not refreeze if already frozen; it means the cleanup has some issue
        if (record.stylesheet)
            throw new mutall_error(`The last freeze was not removed`);
        //
        //Create a stylesheet for the current document
        record.stylesheet = this.create_element('style', this.document.head);
        //
        //Add the following css rules
        record.stylesheet.textContent = `
            /*
            All tds not classified as 'open' will be inactive*/
            td:not(.open){
                pointer-events: none;
                background-color: #f0f0f0; /* Light gray background */
                color: #888888; /* Gray text */
                border: 1px solid #cccccc; /* Lighter gray border */
            }
            /*
            All tds classified as 'open' will be active*/
            td.open{
                pointer-events: auto;
            }`;
    }
    //
    //Select this record, typically after data entry, from the related panel. 
    //This method is called typivcally called after refreshing the panel, Depending
    //on the driver sql, the new record might still not be displayed, so,
    //take care of that possibility
    async select(panel) {
        //
        //Get the last recorded primary key of the panel
        const pk = this.retrieve_last_pk(panel);
        //
        //Its an error if the primary key cannot be found
        if (!pk)
            throw new mutall_error(`Unable to find the primary key of the created record`);
        //
        //Get the first visible tick mark of the panel
        const mark = panel.selection_cname;
        //
        //Use orientation to get row and column indexes of the cell to retrieve
        const [row, col] = this.orientate([pk, panel.orientation], mark);
        //
        //Get the cell to select
        const cell = panel.cells_indexed?.[row]?.[col];
        //
        //If the cell is not found, then the recoord cannot be selected, Its not
        // an error as the driver's sql msy be such that the bnewly added record 
        // is not amomng the disolayed result. Paginating may also play a part
        // of thois behaviour
        if (!cell) {
            //
            myalert('Writing successful, but record not found in display');
            return;
        }
        //
        //Simulate a click event on this panel
        await panel.onclick(cell);
        //
        // Scroll the containing <td> into view
        cell.td.scrollIntoView({ block: 'center' });
    }
    //
    //Retrieve the last saved primary key of the nearest panel
    retrieve_last_pk(panel) {
        //
        //Get the row index column
        const col = panel.row_index_col;
        //
        //Get the entity and column names
        const ename_ref = col.entity.name;
        const cname_ref = col.name;
        //
        //Get the last response from the arite operation
        const labels = this.labels;
        //
        //Return ndefined if the labe is not defined
        if (!labels)
            return undefined;
        //
        //Find a questinnaire label that matches tah entot and column names
        const label = labels.find(([exp, ename, cname, dbname, alias]) => ename === ename_ref && cname === cname_ref);
        //
        //Its an error f the indexing rowis not among the result
        if (!label)
            throw new mutall_error(`Unable to find a label that matches ${ename_ref}.${cname_ref}`);
        //
        //Get the label's expression. Its the first component
        const exp = label[0];
        //
        //Extract the expresson's value. Assme it is the anaswer of writing
        //to a datanase
        if (exp && typeof exp === 'object' && 'value' in exp)
            return String(exp.value);
        //
        return undefined;
    }
}
//
// A page is a container view of manually created visual datasets. Pages are 
// curated and composed by users to represent  interactive visual entities.
export class page extends view {
    parent;
    options;
    //
    // The homozone-based panels that are members of this page. They cannot be 
    // initialized at construction time, since each member requires this page 
    // as its membership reference.
    panels = [];
    //
    //The virtual entity being dragged
    static dragged_ventity;
    //
    // the currently selected panel of this page
    selection;
    //
    //The column of the selected panel whose name was clicked to select it.
    //Why: a selection then identifies both a panel and one of its columns,
    //e.g., clicking "birth" in the patient panel's header selects the patient
    //panel and its birth column. The mark is the column's full name, e.g.,
    //patient.birth; the position is the column's place in a table row,
    //counting from 1, which is what the column's style needs
    selected_column;
    //
    //The ticks being restored by a scenario: the ticked primary keys of each
    //table, e.g., clinic -> ['3'], patient -> ['127']. Why needed: a saved tick
    //may be a record beyond the first page of its panel, so no cell exists to
    //tick until the page is reviewed with it as a condition, which brings the
    //record to the top. The scenario then ticks the cells and empties this
    restored_ticks = new Map();
    //
    //The timer of the pending check for existing records (see
    //schedule_new_record_check)
    check_timer;
    //
    //Check the touched new-record rows of this page for records that exist
    //already, a moment after the last trigger, e.g., after the user stops
    //typing or clicks a patient. Why delayed: typing would otherwise start a
    //check per key, and a click's selection needs a moment to settle
    schedule_new_record_check() {
        window.clearTimeout(this.check_timer);
        this.check_timer = window.setTimeout(() => {
            this.check_new_records();
        }, 500);
    }
    //
    //Check every touched new-record row of this page for a record that exists
    //already (see margins.creator.check_existing), e.g., the visit row after
    //its date is typed and a patient is clicked
    async check_new_records() {
        for (const panel of this.panels) {
            //
            //The panel's new-record row, if any
            const creator = panel.organizer.children?.by_position
                .find((zone) => zone instanceof margins.creator);
            //
            //Check it, if touched; a failure is only logged, so that the user
            //is not interrupted while entering a record
            if (!creator?.touched)
                continue;
            try {
                await creator.check_existing();
            }
            catch (err) {
                console.log('Check for an existing record failed', err);
            }
        }
    }
    //
    //Show which column is selected by tinting all its cells. Why a style rule
    //rather than a class on each cell: rows drawn later -- after a tick, or
    //when scrolling loads more -- are tinted too, without any extra work. For
    //example, with patient.birth selected, the rule is
    //  #patient table tr > td:nth-child(3){background-color:#fff6c2}
    show_selected_column() {
        //
        //Find the page's style element for the selected column, or create it
        let style = this.document.getElementById('selected_column');
        if (!style) {
            style = this.document.createElement('style');
            style.id = 'selected_column';
            this.document.head.appendChild(style);
        }
        //
        //Without a selected column there is nothing to tint
        const selected = this.selected_column;
        if (!selected) {
            style.textContent = '';
            return;
        }
        //
        //The cells of the selected column: the same position in every row of
        //the selected panel's table, i.e., header, data and new-record rows
        const cells = `#${selected.panel.envelop.id} table tr > td:nth-child(${selected.position})`;
        //
        //Tint them pale yellow -- distinct from the green related rows, the
        //light green margins and the blue selected cell -- and make the header
        //bold. The header is the first row
        style.textContent =
            `${cells}{background-color:#fff6c2}\n`
                + `#${selected.panel.envelop.id} table tr:first-child > td:nth-child(${selected.position}){font-weight:bold}`;
    }
    //
    constructor(
    //
    //To implement the view has-a hierarchy
    parent, 
    //
    //The options for controlling a view
    options
    //
    ) {
        super(parent, options);
        this.parent = parent;
        this.options = options;
    }
    ///
    // Collects the conditions (derived from the clicked cells of a selector) 
    // used to filter records in SQL statements.
    *collect_conditions() {
        //
        //Visit all the panels of this page
        for (const panel of this.panels) {
            //
            //Visit all the homozones that constitute this panel, sorted by position
            // in the plan
            for (const zone of panel.organizer.children.by_position) {
                //
                //Only selectors ae considered
                if (!(zone instanceof margins.selector))
                    continue;
                //
                // Get the selector's cells
                const cells = [...zone.selections.values()];
                //
                //Map the cells to primary key values
                const ticked = cells.map(cell => cell.index[cell.parent.orientation]);
                //
                //Add the keys being restored by a scenario, if any, without
                //repeating a ticked one, e.g., patient's ['127']
                const restored = this.restored_ticks.get(panel.entity_name) ?? [];
                const values = [...new Set([...ticked, ...restored.map(String)])];
                //
                //Skip this selector if it has no selections
                if (values.length === 0)
                    continue;
                //
                //Get the row index of the panel
                const row_index_col = panel.row_index_col;
                //
                // Use the panel to create a condition to filter sibling selections.
                const Condition = new sql.condition(row_index_col, values);
                //
                //Collect the condition
                yield Condition;
            }
        }
    }
    //
    //Show all the panels of this page
    //
    // The concept of a page as a group of panels that allows us to manage complexity 
    // by organizing related panels into logical groupings. This approach is 
    // particularly useful in complex layouts like a School Exam System, where 
    // panels can be grouped meaningfully without having to place all of them 
    // on a single page. The given conditions enable us to relate one group of 
    // panels to another while maintaining this modular structure.
    async review(which) {
        //
        for (const panel of this.panels)
            await panel.review(which);
    }
}
//
//A canvas is a container view of automatically generated visual entities. Unlike a
//a page, the virual entities in a canvas are produced algorithmically using the
// given database name
export class canvas extends page {
    dbname;
    order;
    //
    //The context menu dialog element
    menu;
    //
    //The number of rows each panel loads at a time; more are loaded as the
    //user scrolls to the bottom of a panel. Undefined means no paging, i.e.,
    //every row is loaded at once. Why an option rather than a fixed size:
    //paging changes what a page shows first, so a canvas opts in, e.g., the
    //clinic page sets 50 because its tables have about 1,000 rows each, which
    //took about 19s to draw in full; other canvases are unchanged
    page_size;
    //
    //The number of pages each panel keeps as it scrolls, e.g., 3 keeps at
    //most 150 rows of 50. Scrolling down past them loads the next page and
    //drops the first; scrolling back up reloads it. Why a limit: a panel
    //scrolled far down would otherwise hold every row, e.g., all 842 visits
    window_pages = 3;
    //
    constructor(
    //
    //The name of the database from wchi the visual entites are derived
    dbname, 
    //
    //The parent of this canvas in the view hierarchy
    parent, 
    //
    //The sql options. Which ones are important for visual entities? 
    options, 
    //
    //The preferred sorting order of the visual entities on a page. 
    order) {
        //
        super(parent, options);
        this.dbname = dbname;
        this.order = order;
        //
        //Initialize the context menu
        this.menu = this.get_element('menu');
    }
    //
    //Show the context menu when the cell is clicked on
    async oncontext_menu(cell, evt) {
        //
        //Prevent teh default behaviour
        evt.preventDefault();
        //
        //Position the menu mext to the cell
        this.position_menu_near_target(this.menu, cell.td);
        //
        //Use the given cell to attach listeners
        //
        //Show the  sql of the nearest panel
        this.get_element('show_sql').onclick = async () => this.show_sql(cell);
        //
        //Attach the look search  event listener
        this.get_element('search').onclick = async () => await this.search_record(cell);
        //
        this.menu.showModal();
    }
    //
    //Position the popup menu mext to the cell
    position_menu_near_target(popup, target) {
        //
        //Get the target element's position and size
        const rect = target.getBoundingClientRect();
        //
        //Use absolute psoitionoing for the popup menu; static postion
        // will does not get affected by positioning coordinates
        popup.style.position = 'absolute';
        //
        //Place the popup 10px below the target
        popup.style.top = `${rect.bottom + 10}px`;
        //
        //Align the popup with the left edge of the target. It may go offscreen
        popup.style.left = `${rect.left}px`;
    }
    //
    //Show the panel's sql for debugging purposes
    show_sql(ref) {
        //
        //Use the view hierarchy to get the nearest panel
        const pane = ref.get_nearest_ventity(ref);
        //
        //Discontinue if no panel is found
        if (!pane)
            return;
        //
        //Assume the driver of a panel is an sql; otherwise discontinue 
        if (!(pane.driver instanceof drivers.sql_fuel))
            return;
        //
        //Preserve the text formating of the sql
        const sql = `<pre>${pane.driver.sql}</pre>`;
        //
        //Now display the sql 
        myalert(sql);
    }
    //
    //Search for the desired record and select it by filling a datalist with the
    //values to search. Then attach the datalist to an input element
    async search_record(ref) {
        //
        //Use the reference cell to determine the database column to search. There
        //must be one
        const [fname, ename, cname, orientation] = this.get_search_col(ref);
        //
        //Formulate the search sql to colect all the distinct values we wish
        //to [ut in a data list]
        const sql = `
            select distinct 
                \`${ename}\` as ename, 
                \`${cname}\` as cname 
            from 
                \`${ename}\``;
        //
        //Execute the sql to get an array of values
        const values = await this.exec_php('database', [this.dbname, false], 'get_sql_data', [sql]);
        //
        //Get the search dialog box
        const search = this.get_element('search_dialog');
        //
        //Place the search menu near the reference cell
        this.position_menu_near_target(search, ref.td);
        //
        //Attach the results  to a datalist where the primary keys are the 
        //value options and cname are the displayable text
        this.attach_values(search, values);
        //
        //Close the menu dialog and show the search list
        search.showModal();
        //
        //Show the menu that has the data list, returning when a choice is made
        const choice = await this.get_choice(search);
        //
        //If the choice was aborted, discontinue
        if (!choice) {
            search.close();
            return;
        }
        ;
        //
        //Use the choice to locate the cell of the undelying panel, first moving
        //the panel's window to it if it is not drawn, e.g., a user far down
        const cell = await this.locate_cell(fname, orientation, ref, choice, values);
        //
        //Select the cell
        cell.select();
        //
        //Close the search and menu dialogs
        search.close();
        this.menu.close();
    }
    //
    //Locate the cell of the chosen record, as get_cell does, first moving the
    //panel's window to the record if it is not drawn, e.g., a user at
    //position 612 while rows 1-150 are drawn. Why: the right-click Search
    //lists every value of a column, including records far beyond those drawn
    async locate_cell(fname, orientation, ref, choice, values) {
        //
        //The chosen record's primary key, if the choice is listed
        const value = values.find((value) => value.cname === choice);
        //
        //The panel that lists it
        const panel = ref.get_nearest_ventity(ref);
        //
        //Draw the record first, if it is not drawn
        if (value && panel && !panel.cells_indexed?.[String(value.ename)]) {
            await panel.go_to(String(value.ename));
        }
        //
        //Locate its cell
        return this.get_cell(fname, orientation, ref, choice, values);
    }
    //Use the reference cell and the primary key to locate the cell of the 
    // underlying panel.
    get_cell(fname, orientation, ref, choice, values) {
        //
        //Get the priomary key asociated with the input choice
        const value = values.find(value => value.cname === choice);
        //
        //There is an issue of a matchinmg value cannot be found
        if (!value)
            throw new mutall_error(`Value '${choice}' cannot be found`);
        //
        //Orientate the inputs to get the cell row and column dimensions
        const [row, col] = ref.parent.orientate([fname, orientation], String(value.ename));
        //
        //Find the result cell from the reference cell's page
        const result = ref.parent.cells_indexed?.[row]?.[col];
        //
        //It is an error if th einfxed cell cannot be found
        if (!result)
            throw new mutall_error('Cell not found');
        //
        //Return the cell
        return result;
    }
    //
    //Use the cell index to get the entity and column names to search taking
    //orienttaioin into account
    get_search_col(cell) {
        //
        //Get the orientation or the parent homozone; perpendicular to it
        //is the column name
        const orient = cell.parent.orientation;
        //
        //Get the orthogonal orientation
        const ortho = orient === 0 ? 1 : 0;
        //
        //Get the column's name. 
        const fname = cell.index[ortho];
        //
        //use teh dot to split the name inro ename and sname parts
        const parts = fname.split('.');
        //
        return [fname, parts[0], parts[1], ortho];
    }
    //
    //Attach values to a data list in this page, returning the menu where
    //the datalist is attached
    attach_values(search, values) {
        //
        //Get the datalist; it must exist
        const datalist = search.querySelector('datalist');
        //
        //Clear the datalist
        datalist.innerHTML = '';
        //
        //For each value, add an option
        for (const value of values) {
            //
            //Create a data list option attached to the data list
            this.create_element('option', datalist, { value: value.cname });
        }
    }
    //
    //Returns the choice from the datalist
    get_choice(search) {
        //
        //Define a promise executor function
        const executor = (resolve, reject) => {
            //
            //Get the search okay element
            const ok = this.get_element('ok');
            //
            //Get the input button
            const input = search.querySelector('input');
            //
            //Reject the promise if input is not found
            if (!input) {
                reject('Input not found');
                return;
            }
            //
            //Clear the input
            input.value = '';
            //
            //Get the cancel button
            const cancel = this.get_element('cancel');
            //
            //Attach the click event listener to the button and remove it atre use
            ok.addEventListener('click', () => resolve(input.value));
            cancel.addEventListener('click', () => resolve(undefined));
        };
        //
        //Create a promise
        const p = new Promise(executor);
        //
        //Return the promise
        return p;
    }
    //
    //Initialize the canvas to open a database and populate the panels with 
    // sorted visual entities
    async init() {
        //
        //Open the canvas' database, putting it in the view hierarrchy
        this.dbase = await this.open_dbase(this.dbname);
        //
        //Convert the database entities to visual versions
        //
        //Extract the database entities
        const entities = Object.values(this.dbase.entities);
        //
        //Order the entities by a a desired order if provided, otherwise use the 
        // entity depth
        entities.sort((a, b) => this.sort(a, b));
        //
        //Map the entities to the visual versions
        const ventities = entities.map(entity => this.get_ventity(entity));
        //
        //Set the canvas's panels to the visual entities
        this.panels = ventities;
    }
    //
    //Sorty entities a and b according to some pre-provided order, if any; otherwise
    //use the entity depth
    sort(a, b) {
        //
        //If there is no preferred sorting order, then use the entity depths
        if (!this.order)
            return (a.depth ?? 0) - (b.depth ?? 0);
        //
        //Find the index of entity a in the sorting order list
        const a1 = this.order.findIndex(ename => ename === a.name);
        //
        //Find the index of entity b in the sorting order list
        const b1 = this.order.findIndex(ename => ename === b.name);
        //
        //There is a preferred sorting order. Use it
        return (a1 ?? 0) - (b1 ?? 0);
    }
    //
    //Returns the names of the entities needed to support creating a record of
    //the given entity, i.e., the entities its foreign keys point to, followed
    //upwards to the top. Why: before a record can be created, the records it
    //refers to must exist, so their panels are the ones a user needs to see.
    //For example, a new visit needs a patient and a doctor; a patient needs a
    //user, who needs a clinic -- so the result for visit is {patient, doctor,
    //user, clinic}. Only required (not null) foreign keys are followed, unless
    //optional is true, in which case nullable ones are followed too, e.g.,
    //visit.appointment adds appointment. The given entity itself is not
    //included
    supporting_entities(given, optional) {
        //
        //Collect the names of the supporting entities here
        const result = new Set();
        //
        //Entities waiting to be visited. Why a list rather than recursion: the
        //walk stops naturally at cycles (an entity is visited only once),
        //e.g., if two tables referred to each other
        const pending = [given];
        //
        //Visit each pending entity...
        while (pending.length > 0) {
            //
            //Get the next entity to visit
            const current = pending.pop();
            //
            //...and follow each of its foreign keys
            for (const col of Object.values(current.columns)) {
                //
                //Only foreign keys lead to supporting entities
                if (!(col instanceof foreign))
                    continue;
                //
                //Skip self references, e.g., a category whose parent is another
                //category; they do not need another panel
                if (col.is_hierarchical())
                    continue;
                //
                //Skip optional (nullable) foreign keys unless asked for. Why: a
                //record can be created without them, e.g., a visit without an
                //appointment
                if (col.is_nullable === 'YES' && !optional)
                    continue;
                //
                //Skip references to other databases, whose panels are not on
                //this page
                if (col.ref.dbname !== this.dbase.name)
                    continue;
                //
                //Get the referenced entity; skip it if it is not in this
                //database's metadata
                const referenced = this.dbase.entities[col.ref.ename];
                if (!referenced)
                    continue;
                //
                //Skip entities already collected (or the given one), so that
                //each is visited once
                if (referenced === given || result.has(referenced.name))
                    continue;
                //
                //Collect the entity and visit it later, to collect its own
                //supporting entities
                result.add(referenced.name);
                pending.push(referenced);
            }
        }
        //
        //Return the supporting entities
        return result;
    }
    //
    //The names of the entities that depend directly on the given one, i.e.,
    //have a foreign key that refers to it, e.g., patient gives visit,
    //appointment, allergy, history, invoice and note. Why: the Show
    //Dependants button shows them with the given entity. Mandatory and
    //optional foreign keys both count, since either refers to the entity
    dependant_entities(given) {
        //
        //Collect the names of the dependant entities here
        const result = new Set();
        //
        //Visit every entity of this database...
        for (const current of Object.values(this.dbase.entities)) {
            //
            //...and each of its foreign keys
            for (const col of Object.values(current.columns)) {
                //
                //Only foreign keys refer to other entities
                if (!(col instanceof foreign))
                    continue;
                //
                //Skip self references, e.g., a category whose parent is another
                //category; the entity is shown anyway
                if (col.is_hierarchical())
                    continue;
                //
                //Keep the entity if the key refers to the given one, in this
                //database, e.g., visit.patient refers to patient
                if (col.ref.ename === given.name && col.ref.dbname === this.dbase.name) {
                    result.add(current.name);
                }
            }
        }
        //
        //Return the dependant entities
        return result;
    }
    //
    //Convert a database entity to a virtual version
    get_ventity(entity) {
        //
        //The row index is the primary key 
        const row_index = entity.name + "." + entity.name;
        //
        //The envelop is an automatically generated element or manual one if it exists
        //to represent the visual entity
        const envelop = this.get_envelop(entity);
        //
        //The parent of the visual entity is this canvas
        const parent = this;
        //
        //Derive options from the database's metadata; for now its only the
        //paging of the panel, if this canvas has a page size (see page_size),
        //and the pages it keeps (see window_pages), e.g., {paginated:{size:50,
        //pages:3}} for the clinic page
        const options = this.page_size
            ? { paginated: { size: this.page_size, pages: this.window_pages } }
            : {};
        //
        //Make the envelop resisable
        panel.enable_resize(envelop);
        //
        //Create and return the virtual entity
        return new ventity(row_index, envelop, parent, entity.name, options);
    }
    //
    //The envelop is an automatically generated draggable element or manual one 
    // if it exists. It has this layout
    /*
        <div id="school" class="panel" draggable="true">
            <p>Schools Database</p>
        </div>
    */
    get_envelop(entity) {
        //
        //Search for a virtual entity tag that matches the entity name
        const elem = this.document.getElementById(entity.name);
        //
        //Retun teh element, if its found
        if (elem)
            return elem;
        //
        //Use an anchor tag if provided
        const search = this.search_option('anchor');
        //
        //Define the deires anchor
        let anchor;
        //
        //If the search yields no result, then use the html body element
        if (!search)
            anchor = this.document.body;
        //
        //If search returned a html element, then kits the anchor
        else if (search instanceof HTMLElement)
            anchor = search;
        //
        //Otherwise search for the option
        else {
            //
            const found = this.document.querySelector(search);
            //
            //If the named anchor is found, then its the anchor
            if (found)
                anchor = found;
            else
                throw new mutall_error(`Anchor '${search}' is not found`);
        }
        //
        //If no such enement is found, then create the htmll code that matches 
        // the snippet. Let the div be draggable
        const div = this.create_element('div', anchor, {
            id: entity.name,
            className: 'panel',
            //
            //Setting draggable as a boolean is not working in HTML5. Try setting
            //it as an attribute
            draggable: true
        });
        //
        //Set the draggable attribute. This works as expected 
        div.setAttribute('draggable', 'true');
        //
        //Create the p tag to contain the entity title
        this.create_element('p', div, { textContent: entity.title ?? entity.name });
        //
        //Return the div element
        return div;
    }
}
//The margins namespace
export var margins;
(function (margins) {
    //
    //A
    //
    // A margin is a homozone derived along one of the two axes of a base homozone.
    // The base itself is also a homozone. Margins form the foundation for two 
    // specialized homozones: the `creator`, used for record creation, and the 
    // `reviewer`, used for record review.
    class margin extends homozone {
        dim;
        //
        constructor(
        //
        //Which specific axis of the base homozone we are interested in
        dim, 
        //
        //The parent hierarchy prticipant. It is not the same as the above 
        // homozone. If this margin is part of a heterozone, the parent will
        // be set to be the heterozone
        parent, 
        //
        //Options to override existing defaults
        options) {
            //
            //The source of data that drives the margin is the axis of the given base 
            //homozone
            const driver_source = { type: 'axis', dim, base: parent };
            //
            //Define the default options
            const defaults = {
                //
                //The io type is read-only
                io_type: 'read_only'
            };
            //
            //Initialize a homozone. Note how the user options override the
            //the defaults
            super(driver_source, parent, { ...defaults, ...options });
            this.dim = dim;
        }
        //
        //Classify all cells in this homozone as margin, regardless of what other
        //user defined class may wish
        async init_cell(cell) {
            //
            //Classify the cell directly as margin. This is useful for freezing
            //the margins
            cell.td.classList.add('margin');
            //
            //Continue the normal initialization
            await super.init_cell(cell);
        }
        //
        //Show column names (the header margin, i.e., dimension 1) without the
        //panel's own entity prefix, e.g., clinic.name as name and clinic_friend
        //as friend. Why: the panel's title already names the table, so the
        //prefix only repeats it and widens the columns. Names of columns from
        //other entities keep their prefix, so that they stay unambiguous. Only
        //what is shown changes; the column names used in sql do not
        display_value(cell, value) {
            //
            //Shorten the column names only; other margins show other things,
            //e.g., the selector margin shows tick boxes
            const shown = this.dim === 1 ? this.shorten(value) : value;
            super.display_value(cell, shown);
            //
            //When the pointer rests on a column's header, show the column's
            //title, i.e., its description in the database, e.g., hovering on
            //"contact" shows "next_of_kin -- The name of a person who can be
            //contacted on behalf of the patient". Why: a short header such as
            //"contact" does not say what the column holds. The browser shows
            //an element's title attribute as such a hint (a tooltip)
            if (this.dim === 1 && typeof value === 'string') {
                cell.td.title = this.column_title(value);
            }
        }
        //
        //The title to show for a column, given its full name, e.g.,
        //patient.contact gives the column's description in the database.
        //Why fall back: some columns have no description, e.g., patient.sex,
        //and the friend is not a database column at all, yet the hint should
        //always say what the column is
        column_title(full_name) {
            //
            //The panel's entity, e.g., patient, through which the database is
            //found
            const base = this.parent;
            const entity = base?.row_index_col?.entity;
            //
            //The friend column, e.g., patient_friend, is a row's readable
            //identity rather than a database column
            if (entity && full_name === entity.name + '_friend') {
                return `The ${entity.name}'s readable identity: its identifying values, and those of its parents, joined with /`;
            }
            //
            //Split the full name into entity and column, e.g., patient and
            //contact; a name without a dot is not a column
            const dot = full_name.indexOf('.');
            if (!entity || dot < 0)
                return full_name;
            const ename = full_name.slice(0, dot);
            const cname = full_name.slice(dot + 1);
            //
            //Find the column in the panel's database. Why the database and not
            //just the panel's entity: a column may come from another entity
            const column = entity.dbase.entities[ename]?.columns[cname];
            //
            //Use the column's title if it has one, otherwise its full name
            const title = column?.title;
            return title ? title : full_name;
        }
        //
        //Drop the panel's entity prefix from a column name, e.g., in the
        //patient panel, patient.birth becomes birth and patient_friend becomes
        //friend, while user.name would stay as it is
        shorten(value) {
            //
            //Only names (strings) are shortened
            if (typeof value !== 'string')
                return value;
            //
            //The panel's entity name, e.g., patient. Why two places: a visual
            //entity knows its name directly; another panel knows it through its
            //row index column
            const base = this.parent;
            const ename = base?.entity_name ?? base?.row_index_col?.entity?.name;
            if (!ename)
                return value;
            //
            //Drop the prefix of the panel's own columns, e.g., patient.birth
            if (value.startsWith(ename + '.'))
                return value.slice(ename.length + 1);
            //
            //Show the panel's friend column simply as friend
            if (value === ename + '_friend')
                return 'friend';
            //
            //Leave other names as they are
            return value;
        }
    }
    margins.margin = margin;
    //
    //The homozone (margin) for supporting the creation of new records
    class creator extends margin {
        //
        constructor(
        //
        //Which dimension to consider, vertical or horizontal
        dim, 
        //
        //The parent view which, if this panel is in the plan of a heterozone,
        // would be replaced with the heterozone 
        parent, 
        //
        //User preferred options 
        options) {
            //
            //The default settings of a creator
            const defaults = {
                //
                //The io type of a creator depends on the context. Ths means the io
                //is determned from database columns
                io_type: 'default',
                //
                class_name: 'creator',
                //
                //A creator always show in edit mode
                mode: 'edit',
            };
            //
            super(dim, parent, { ...defaults, ...options });
        }
        //
        // Prevent the default behavior of the onblur event listener, which typically 
        // writes to a database. In this case, override it to perform no action.
        async onblur(cell, evt) { }
        //A creator has no data to display
        async display_data() { }
        //Override the initialize cell value method, so that we can set the cell 
        // values to their defalt values
        async init_io_value(cell) {
            //
            //The io  must be set by now; get its default value
            cell.io.value = this.get_default_value(cell);
        }
        //
        //Whether the user has typed in, or changed, this new-record row since
        //it was last cleared or saved. Why: only a touched row is checked for
        //an existing record (see check_existing); e.g., merely clicking a
        //patient must not make an untouched visit row jump to today's visit
        touched = false;
        //
        //Whether a check for an existing record is running. Why: a check
        //waits for the database, and another must not start meanwhile
        checking = false;
        //
        //Clear this row of its typed values, giving each cell its default value
        //again, as when the row is drawn, e.g., an empty complaint and today's
        //date for a new visit. Why: after a new record is refused, or found to
        //exist already, the row starts afresh, untouched
        clear() {
            for (const row of Object.values(this.cells_indexed ?? {})) {
                for (const c of Object.values(row)) {
                    //
                    //Give the cell its default value, if it has an input
                    if (c.io)
                        c.io.value = this.get_default_value(c);
                }
            }
            //
            //The row is untouched again
            this.touched = false;
        }
        //
        //If the identifiers of the record being entered in this row are known
        //and such a record exists already, select it and bring it into view,
        //clear the row and say so, e.g., "This visit already exists:
        //2026-11-02/Alice Njeri -- it is now selected". Why while entering:
        //the user need not enter the rest of a record that exists. Only a
        //touched row is checked, one check at a time
        async check_existing() {
            //
            //Only a touched row, and one check at a time
            if (!this.touched || this.checking)
                return;
            this.checking = true;
            try {
                //
                //The panel of this row, and its save (updater) margin
                const panel = this.get_nearest_ventity(this);
                if (!panel)
                    return;
                const updater = panel.organizer.children?.by_position
                    .find((zone) => zone instanceof margins.updater);
                if (!updater)
                    return;
                //
                //A record of this row, built from its save cell, as a save does
                const ref = Object.values(Object.values(updater.cells_indexed ?? {})[0] ?? {})[0];
                if (!ref)
                    return;
                const myrecord = new record(ref, updater.orientation, updater, {});
                //
                //The foreign keys found so far (its problems do not matter
                //here: the record is not being saved), and an existing record
                //with the same identifiers, if any
                const { labels } = await myrecord.resolve_structurals();
                const key = await myrecord.find_existing(labels);
                if (key === undefined)
                    return;
                //
                //Go to the existing record, and select it unless it is selected
                const found = await panel.go_to(key);
                if (found && !found.is_selected)
                    found.select();
                //
                //Clear this row, which is untouched again
                this.clear();
                //
                //Say so, naming the record by its friend if it is shown, e.g.,
                //2026-11-02/Alice Njeri
                const ename = panel.entity_name;
                const friend = panel.cells_indexed?.[key]?.[`${ename}_friend`]?.td.textContent?.trim() || `${ename} ${key}`;
                panel.notify(found
                    ? `This ${ename} already exists: ${friend} -- it is now selected`
                    : `This ${ename} already exists, but it is hidden by a search or filter`);
            }
            finally {
                //
                //Allow the next check
                this.checking = false;
            }
        }
        //
        //Get the default value of a cell from either the user options or from the
        //underlying database
        get_default_value(cell) {
            //
            //If the user has a preference, then use it
            const value = cell.search_option('default_value');
            if (value)
                return value;
            //
            //Read the value from the database -- depending on the first non-primary
            //seed for this cell
            return this.get_default_value_from_db(cell);
        }
        //
        //Get the default value of thie cell from its principal seed, The seed has
        //a database colum from which we can exract the database default value
        get_default_value_from_db(cell) {
            //
            //Get the principal seeds of the cell
            const seeds = cell.principals;
            //
            //Only cells where a principals exist are considerd
            if (seeds && seeds.length > 0) { }
            else
                return null;
            //
            //Get the first 1 principal seed.
            const seed = seeds[0];
            //
            //Extract the default value of the database column of the seed
            const value = seed.col.default;
            //
            //If the default value is empty, then ignore it
            if (value === '' || value === null)
                return null;
            //
            //If the value has an opening and closing bracket, then its a function
            //evaluate it; otherwise use it to set the default value
            const mydefault = value.endsWith('()') ? this.evaluate_mysql_expr(value) : value;
            //
            //Retrurn the default value
            return mydefault;
        }
        //
        //Evaluate a mysql expression to get a basic value. This is important for setting
        //initial i/o values
        evaluate_mysql_expr(str) {
            //
            //If the default value is a null string, return a null value
            if (str === 'null')
                return null;
            //
            //If the default value is a timestamp, then return today's date
            if (str === 'CURRENT_TIMESTAMP()')
                return this.get_todays_date();
            //
            //If the default value is curdate then return todays date
            if (str === 'CURDATE()' || str === 'curdate()')
                return this.get_todays_date();
            //
            //Alert the user of this new default expression that cannot be evaluated
            throw new mutall_error(`Unable to evaluate ${str}`);
        }
        //
        //Set the io value of the creator's cell under the given column, e.g.,
        //set_io('parent', 12) makes the next new tree node a child of node 12.
        //The creator's single record is indexed by 'null', as it has no
        //primary key yet
        set_io(cname, value) {
            //
            //Get the row and column of the cell, given the creator's orientation
            const [row, col] = this.orientate(['null', this.orientation], cname);
            //
            //Get the cell; it is an error if the creator has no such column
            const cell = this.cells_indexed?.[row]?.[col];
            if (!cell)
                throw new mutall_error(`Cell [null][${cname}] is not found in the creator`);
            //
            //Set the cell's io value
            cell.io.value = value;
        }
    }
    margins.creator = creator;
    //Models a record selector to support formulation of conditions for reviewing
    //data in the parent homozone
    class selector extends margin {
        //
        //Tracking selections as a set of cells
        selections = new Set();
        //
        constructor(dim, parent, options) {
            //
            //The io type is a checkbox in edit mode; the user can overide it
            super(dim, parent, { io_type: 'checkbox', mode: 'edit', ...options });
        }
        //
        //Override the display cell value, to allow us to ignore the row index
        // value of and instead display our own
        display_value(cell, value) {
            //
            //Ignore the incoming value
            //
            //In future the value will come from the conditions of a page, but
            //for this version, it iset to 0, i.e., unchecked. The io must have 
            // been set by now 
            cell.io.value = 0;
        }
        //
        //Override the onchange method to review the current page under this
        // new condition
        async onchange(cell, evt) {
            //
            //Get the given cell io's checked status
            const checked = Boolean(cell.io.value);
            //
            //If checked, then add the cell key to the current selections
            if (checked)
                this.selections.add(cell);
            //
            //...otherwise remove it    
            else
                this.selections.delete(cell);
            //
            //Review the current page under the new condition
            //
            //Get the panel nearest visual entity to this margin
            const ventity = this.get_nearest_ventity(this);
            //
            //This selector must be part of a panel.
            if (!ventity)
                throw new mutall_error(`Nearest panel not found`);
            //
            //The parent of a visual entity is a page; review it. Its not the first time
            await ventity.parent.review({ type: 'repeat' });
            //
            //Scroll the record just ticked into view. Why: the review redraws
            //every panel with the related rows at the top, which can leave the
            //ticked record out of sight, e.g., a visit ticked 120 rows down.
            //Unticking does not scroll
            if (checked) {
                //
                //The ticked cell's row and column. Why find it again: the
                //review redraws the selector, so the old cell is gone and a new
                //one restores the tick (see restore_state)
                const row = cell.index[0];
                const col = cell.index[1];
                const again = [...this.selections].find(c => c.index[0] === row && c.index[1] === col);
                //
                //Scroll it into view, within its panel and the page as needed
                again?.td.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
            }
        }
        //
        //Restore the state of this selector after reviwing the page
        restore_state() {
            //
            //Collect the selected cells into an array 
            const old_cells = [...this.selections.values()];
            //
            //Define the new selection cells
            const new_cells = [];
            //
            //Restore each cell...
            for (const cell of old_cells) {
                //
                //Destructure the index of the cell to reveal the row and column
                //indicest
                const [row, col] = cell.index;
                //
                //Use the current selector index of cells to retrieve a matching
                // new cell
                const cell2 = this.cells_indexed?.[row]?.[col];
                //
                //
                //A ticked record outside the window has no new cell: keep the
                //old one, so that the tick still counts (only its key is used,
                //see collect_conditions), e.g., a visit ticked before scrolling
                //far down
                if (!cell2) {
                    new_cells.push(cell);
                    continue;
                }
                //
                //Set the value ofte cell to true
                cell2.io.value = true;
                //
                //Collect the new cell
                new_cells.push(cell2);
            }
            //
            //Restore the cell selection
            this.selections = new Set(new_cells);
        }
    }
    margins.selector = selector;
    //    
    //The homozone to support updating of records
    class updater extends margin {
        checked;
        action;
        //
        constructor(
        //
        //The orientation of the margin
        dim, 
        //
        //Will the radio button come out checked or not? The default is unchecked 
        checked = false, 
        //
        //What will the onchange event do: open a record or save it?
        action, 
        // 
        parent, options) {
            //
            super(dim, parent, options);
            this.checked = checked;
            this.action = action;
            //
            this.options = {
                //
                //A creator always show in edit mode
                mode: 'edit',
                //
                //The user may wish to override the above options
                ...options,
            };
        }
        //
        //Overrde the cell initialization to add radio buttons named after the cell's
        //index
        async init_cell(cell) {
            //
            //Use the cell's index to deduce  its radio name.
            //
            //The orientation of the cell depends on whether the parent is 
            //transposed or not. Its the row index we need if the parent homozone
            // //is not transposed
            const dim = !cell.parent.transposed ? 0 : 1;
            //
            //Read the cell's index value
            const index = cell.index[dim];
            //
            //Ensure that the index is a valid name by prefixing it with an i
            const name = `i${index}`;
            //
            //Add the checkbox io type before initialization, not checked. NB. The 
            // user can override this option via cell options
            cell.options = { io_type: { type: 'radio', name, checked: this.checked } };
            //
            //Continue with normal initialization
            await super.init_cell(cell);
        }
        // Prevent the default behavior of the onblur event listener, which typically 
        // writes to a database. In this case, override it to perform no action.
        async onblur(cell, evt) { }
        ///
        // Override the onclick event so that opening the review panel behaves 
        // the same as clicking on its parent homozone.
        async onclick(cell, evt) {
            //
            // Only proceed if the current action is "open"
            if (this.action !== 'open')
                return;
            //
            // Extract the primary key value from the clicked cell
            const pk = cell.index[this.orientation];
            //
            // Reference the parent homozone associated with this reviewer
            const parent = this.parent;
            //
            // Determine the homozone column used for selection.
            // Always pick the first visible column (a homozone must have at least one).
            const selection = parent.selection_cname;
            //
            // Use orientation to locate the corresponding row and column
            const [row, col] = this.orientate([pk, this.orientation], selection);
            //
            // Retrieve the target cell from the parent homozone
            const cell2 = parent.cells_indexed[row][col];
            //
            // Simulate a click on the parent panel’s cell
            parent.onclick(cell2);
        }
        //
        // The onchange event behavior of a reviewer is determined by the values 
        // of the action property: "open" or "write". 
        // - If the action is "open", it creates a new record and opens it.
        // - If the action is "write", it writes the record to the database and, 
        // upon success, refreshes the heterozone??.
        async onchange(cell, evt) {
            //
            //If the user wishes to handle this event themselves, then respect it.
            let onchange;
            if (onchange = this.search_option('onchange'))
                return await onchange(cell);
            //
            //At this point the user does not want to handle the onchange event themselses
            // 
            //The homozone of the record is the same as that of ths reviewer
            // Create a  record whose dimension is the same as that of the reviewer 
            // The parent of a record is this reviewer
            //There are no explicit options associated with this record
            const myrecord = new record(cell, this.orientation, this, {});
            //
            // Use a switch statement to handle the specific action type
            switch (this.action) {
                //
                // If the action is "open", open the record for editing
                case "open": return myrecord.open();
                //
                // If the action is "write", attempt to write the record to the database
                case "write": return this.write_record(cell, myrecord);
            }
        }
        //
        //Write the given record to the database
        async write_record(cell, myrecord) {
            //
            //Refuse to save a new record whose structural data -- identifiers
            //and mandatory columns -- is missing or ambiguous, and tell the
            //user what to do, e.g., "doctor: click (or tick) a doctor in the
            //doctor panel". Why before writing: the database would refuse it
            //with a message that is hard to act on
            const { labels, problems } = await myrecord.resolve_structurals();
            if (problems.length) {
                //
                //Name the record, e.g., "The new visit cannot be saved yet"
                const ename = this.get_nearest_ventity(this)?.entity_name ?? 'record';
                const items = problems.map(p => `<li>${p}</li>`).join('');
                myalert(`<p>The new ${ename} cannot be saved yet:</p><ul>${items}</ul>`);
                //
                //Untick the save button, so it can be pressed again once the
                //data is given
                if (cell.io instanceof radio)
                    cell.io.input.checked = false;
                myrecord.close();
                return;
            }
            //
            //Refuse a new record that already exists, i.e., one with the same
            //identifiers, e.g., a visit of the same patient on the same date:
            //go to the existing one instead (see refuse_existing)
            const existing = await myrecord.find_existing(labels);
            if (existing !== undefined) {
                await this.refuse_existing(cell, myrecord, existing);
                return;
            }
            //
            // Write the record to the databanase, with any foreign keys found
            const ok = await myrecord.write(labels);
            //
            //Uncheck the io if the writing failed
            if (!ok && cell.io instanceof radio)
                cell.io.input.checked = false;
            //
            //If successful, refresh the homozone, unless the user has 
            // denied it
            const refresh = this.search_option('refresh_after_write') ?? true;
            //
            //If writing was successful and refresh is allowed then refresh the
            // homozone associated with this updater and select the last 
            // inserted record 
            if (ok && refresh)
                await this.refresh_panel(myrecord);
            //
            //A saved row is untouched again. Why: the row now holds defaults,
            //and the check must not find the record just saved
            if (ok) {
                const creator = this.get_nearest_ventity(this)?.organizer.children?.by_position
                    .find((zone) => zone instanceof margins.creator);
                if (creator)
                    creator.touched = false;
            }
            //
            //Close the record so that it is not left hanging. Unfreeze
            //the page as you do so
            myrecord.close();
        }
        //
        //Refuse a new record that already exists: go to the existing one,
        //select it, clear the new row and say so, e.g., "The new visit
        //already exists: 2026-11-30/Alice A. Juma". Why: the questionnaire
        //would otherwise overwrite the existing record's other values
        //silently. Nothing is written
        async refuse_existing(cell, myrecord, key) {
            //
            //The panel of the record, and its name, e.g., visit
            const panel = this.get_nearest_ventity(this);
            const ename = panel?.entity_name ?? 'record';
            //
            //Go to the existing record, moving the window if needed
            const found = panel ? await panel.go_to(key) : undefined;
            //
            //Select it, unless it is selected already. Why the check:
            //selecting a selected cell deselects it
            if (found && !found.is_selected)
                found.select();
            //
            //Clear the new row: its cells get their default values again
            const creator = panel?.organizer.children?.by_position
                .find((zone) => zone instanceof margins.creator);
            creator?.clear();
            //
            //Untick the save button, and close the record
            if (cell.io instanceof radio)
                cell.io.input.checked = false;
            myrecord.close();
            //
            //Say so: naming the existing record by its friend, if it is shown,
            //e.g., 2026-11-30/Alice A. Juma
            if (found) {
                const friend = panel?.cells_indexed?.[key]?.[`${ename}_friend`]?.td.textContent?.trim() || `${ename} ${key}`;
                myalert(`<p>The new ${ename} already exists: ${record.escape(friend)}.</p><p>It was not saved again; the existing ${ename} is now selected.</p>`);
            }
            //
            //...or saying why it is not shown, e.g., a search hides it
            else {
                myalert(`<p>The new ${ename} already exists, so it was not saved again.</p><p>It is not among the ${ename} records shown: clear the search or filters to see it.</p>`);
            }
        }
        //
        //Refresh the current panel after the given record was saved successfully
        async refresh_panel(myrecord) {
            //
            //Get the panel that is nearest one to this updater margin
            const panel = this.get_nearest_panel(this);
            //
            //If there is no such panel then the current setup does not support
            // this method. Aler the user and retirn
            if (!panel) {
                myalert('Saving successful. Unable to refresh the page. No panel is found near by');
                return;
            }
            //
            //Repaint the panel, so thet the newly added record is displayed. 
            await panel.review({ type: 'repeat' });
            //
            //Select the last record that was created on the panel. Depending
            //on the driver sql, the new record might still not be displayed, so,
            //take care of that possibility
            await myrecord.select(panel);
        }
    }
    margins.updater = updater;
    //The homozone to support cleaning/deleting of records. Yest to be implemented
    class deleter extends homozone {
        //
        constructor(driver_source, options, parent) {
            super(driver_source, parent, options);
        }
    }
    margins.deleter = deleter;
})(margins || (margins = {}));
// A panel is a homozone that has an organizing heterozone in which the panel is 
// part of. The homozone's data is generated using an sql stetement
export class panel extends homozone {
    row_index;
    sql;
    //
    // The organizer is a heterozone that manages the internal layout of the panel,
    // including the main body and any surrounding margins (for example selector 
    // or creator, updater etc).
    organizer;
    //
    //The envelop of a panel is the html element that contains it. An anchor is
    //the parent of the envelop
    envelop;
    //
    //The creator homozone for this panel
    creator;
    //
    constructor(
    //
    //The field name (of the panel's sql) that is to be used to drive the 
    // orientation axis
    row_index, 
    //
    //The sql that drives the data of this panel. The sql must be known during
    // the panel's initilization. This provides opprtunity for the sql to
    // be derived withon the panel 
    sql, 
    //
    //The container element of this panel. This allows us to specify that the
    // anchor of a panel is not an option
    envelop, 
    //
    //Parant in the view hierarchy
    parent, 
    //
    //Options for congtrolling the panel. The anchor option will be ignored
    options) {
        //
        //In this version, the driver of a panel is expected to be of sql_fuel
        // type, using a display sql and a specified row index column name
        const ds = {
            type: 'sql',
            sql,
            row_index
        };
        // Call the parent homozone constructor
        super(ds, parent, options);
        this.row_index = row_index;
        this.sql = sql;
        //
        //Standardise the envelop contain to a html
        this.envelop = this.standardise_envelop(envelop);
        // 
        //Create a heterozone using the this one as the body, so that the headers
        //can be displayed
        //
        //Define a creator panel, so it can be refernced multiple times
        this.creator = new margins.creator(1, this);
        //
        //The plan of the heterozone is based on this homozone
        const plan = [
            [
                new glade(),
                new margins.margin(1, this),
                new glade()
            ],
            [
                new margins.updater(0, false, 'open', this),
                this,
                new margins.updater(0, true, 'write', this),
            ],
            [
                new glade(),
                this.creator,
                new margins.updater(0, false, 'write', this.creator)
            ]
        ];
        //
        //Presently, there are no specific options associated with the homozone
        this.organizer = new heterozone(plan, parent, { anchor: this.envelop });
    }
    //
    // Function: enable_resize copied from a chatgpt session
    // Enables both mouse and touch-based resizing for a given HTML element
    static enable_resize(target) {
        //
        // Create a small resize handle element that will appear
        // at the bottom-right corner of the target element.
        const handle = document.createElement("div");
        //
        // Set the width of the handle (small square)
        handle.style.width = "10px";
        //
        // Set the height of the handle
        handle.style.height = "10px";
        //
        // Give the handle a semi-transparent background for visibility
        handle.style.background = "rgba(0,0,0,0.3)";
        //
        // Position it absolutely within the target element
        handle.style.position = "absolute";
        //
        // Position the handle *outside* the target:
        // Its top edge aligns with the target’s bottom border,
        // and its left edge aligns with the target’s right border.
        handle.style.left = "100%"; // Place the left edge at the target's right edge
        handle.style.top = "100%"; // Place the top edge at the target's bottom edge
        //
        // Ensure it always appears above the target and nearby elements
        handle.style.zIndex = "1000";
        //
        // Change cursor to show resize direction when hovered
        handle.style.cursor = "se-resize";
        //
        // Slightly round the corners for aesthetics
        handle.style.borderRadius = "2px";
        //
        // Disable text selection on the handle
        handle.style.userSelect = "none";
        //
        // Ensure target has relative positioning so the handle can align correctly
        target.style.position = "relative";
        //
        // Add the handle as a child of the target element
        target.appendChild(handle);
        //
        // Define variables that track the resizing process
        let is_resizing = false; // Whether the user is currently resizing
        let start_x = 0; // Initial X position of the mouse or touch
        let start_y = 0; // Initial Y position of the mouse or touch
        let start_width = 0; // Element width at the start of resizing
        let start_height = 0; // Element height at the start of resizing
        //
        // Function to begin the resizing process.
        // It stores initial pointer position and element size.
        function start_resize(client_x, client_y) {
            //
            // Mark that resizing has started
            is_resizing = true;
            //
            // Store initial horizontal position
            start_x = client_x;
            //
            // Store initial vertical position
            start_y = client_y;
            //
            // Store the current width of the target element
            start_width = target.offsetWidth;
            //
            // Store the current height of the target element
            start_height = target.offsetHeight;
        }
        //
        // Function to perform the resizing logic while the user drags.
        function perform_resize(client_x, client_y) {
            //
            // Do nothing if not currently resizing
            if (!is_resizing)
                return;
            //
            // Calculate how far the pointer has moved horizontally
            const dx = client_x - start_x;
            //
            // Calculate how far the pointer has moved vertically
            const dy = client_y - start_y;
            //
            // Apply the new width based on horizontal movement
            target.style.width = `${start_width + dx}px`;
            //
            // Apply the new height based on vertical movement
            target.style.height = `${start_height + dy}px`;
        }
        //
        // Function to stop the resizing process.
        function stop_resize() {
            //
            // Mark that resizing has ended
            is_resizing = false;
        }
        //
        // --- Mouse Event Handlers ---
        //
        // When the user presses the mouse button on the handle
        handle.addEventListener("mousedown", (event) => {
            //
            // Begin resizing, using current mouse coordinates
            start_resize(event.clientX, event.clientY);
            //
            // Prevent text selection while resizing
            event.preventDefault();
        });
        //
        // When the mouse moves anywhere on the screen
        window.addEventListener("mousemove", (event) => {
            //
            // Resize element based on the new mouse position
            perform_resize(event.clientX, event.clientY);
        });
        // When the user releases the mouse button
        window.addEventListener("mouseup", stop_resize);
        //
        //
        // --- Touch Event Handlers ---
        //
        // When the user touches the handle on a touchscreen
        handle.addEventListener("touchstart", (event) => {
            //
            // Get the first touch point (in case of multiple)
            const touch = event.touches[0];
            //
            // Begin resizing, using the touch coordinates
            start_resize(touch.clientX, touch.clientY);
            //
            // Prevent page scrolling while resizing
            event.preventDefault();
        });
        // When the user moves their finger while resizing
        window.addEventListener("touchmove", (event) => {
            //
            // Ignore if not resizing
            if (!is_resizing)
                return;
            //
            // Get the first active touch point
            const touch = event.touches[0];
            //
            // Perform resize using the touch position
            perform_resize(touch.clientX, touch.clientY);
        });
        //
        // When the user lifts their finger off the screen
        window.addEventListener("touchend", stop_resize);
    }
    //
    //Standardise the envelop contain to a html
    standardise_envelop(input) {
        //
        //If the input is alreay an element, return it
        if (input instanceof HTMLElement)
            return input;
        //
        //Assume the strng is a valid css. Query dom
        const elem = this.document.querySelector(input);
        //
        //Its an error if the css does not point to an element
        if (!elem)
            throw new mutall_error(`This css ${input} does not yield an element`);
        //
        //Return the element
        return elem;
    }
    //
    //The compiled version of the row indexing column
    get row_index_col() {
        //
        //Compile the row index and ii=initialise the database column
        const [col, alias] = this.get_metadata_col(this.row_index);
        //
        //If the column is undefined, then this request should fail
        if (!col)
            throw new mutall_error(`No database column matches row index '${this.row_index}' in the sql that drives this panel. Consider using fully qualified names`);
        //
        return col;
    }
    //
    // Initiates a review process for the panel's content or state.
    // This method is general and can be overridden by subclasses
    // for specific review actions such as reviewing the SQL query.
    async review(cycle = { type: 'initial' }) {
        //
        //Review the organizing heterozone
        await this.organizer.review(cycle);
        //
        //Run the user's after-review option, if any, e.g., to reset the
        //creator's ios after a new record is saved
        const on_after_review = this.options?.on_after_review;
        if (on_after_review)
            await on_after_review(this, cycle);
    }
    //
    //The io value, as text, of the given field of the record with the given
    //primary key, e.g., get_value(12, 'name') gives the name of node 12
    get_value(id, fname) {
        //
        //Get the row and column of the cell, given the panel's orientation
        const [row, col] = this.orientate([String(id), this.orientation], fname);
        //
        //Get the cell; it is an error if the panel has no such field
        const cell = this.cells_indexed?.[row]?.[col];
        if (!cell)
            throw new mutall_error(`No field named '${fname}' is found in the current panel`);
        //
        //Return the cell's io value as text
        return String(cell.io.value);
    }
    ///
    // Handles a click on this panel by coordinating with sibling panels
    // on the same page so that they display records related to the clicked cell.
    async onclick(clicked, evt) {
        //
        // Wait for the parent class's click handler to complete.
        // This typically marks the clicked cell as either selected or not
        await super.onclick(clicked, evt);
        //
        //Set this pannel's selection -- depending on the cell's selection status
        this.selection = clicked.is_selected ? clicked : undefined;
    }
}
///    
// A visual entity (ventity) is a panel that is a member of a page,  enabling 
// interaction with sibling panels.
export class ventity extends panel {
    entity_name;
    //
    //The default page size is 100 records
    page_size = 100;
    //
    //The query needed for filtering records of this panel, depending on the current
    // select cell conditions
    filter;
    //
    constructor(
    //
    // The column name used to derive the row index. This enables automatic
    // determination of a panel's fields, which is essential for supporting
    // the Metavisuo system, e.g., e.g., class_.class_
    row_index, 
    //
    //The envelop of this panel is the  html  element that contains this
    //virtual entity
    envelop, 
    //
    // This panel *has a* membership relationship with a page, meaning 
    // it is one of the sibling members defined under that page.
    parent, 
    //
    //The name of the enity
    entity_name, 
    //
    //The row indexing column name, e.g., class_.class_ 
    options) {
        //
        //The data source will be defined at initialization time. The sql of
        //a visual entity is derived from the row index field
        super(row_index, undefined, envelop, parent, options);
        this.entity_name = entity_name;
        //
        //Define a creator panel, so it can be referenced multiple times
        const creator = new margins.creator(1, this);
        //
        //add the  option   for overriding the click event litsener for cells of this marginco
        //The clicked header cell is passed on, so that its column is selected
        //together with the panel
        const myoptions = { onclick: (cell) => this.select_panel(cell) };
        //
        //Modify the default plan to make it relevant for an entity
        this.organizer.plan = [
            [
                new glade(),
                new margins.margin(1, this, myoptions),
                new glade()
            ],
            [
                new margins.selector(0, this),
                this,
                new glade()
            ],
            [
                new glade(),
                creator,
                new margins.updater(0, false, 'write', creator)
            ]
        ];
        //
        //Add drag and drop event listeners to the anchor element
        this.add_drag_drop_functionality();
        //
        //When scrolling loads a further page of rows, mark those that relate to
        //the current selections, as the rows already shown are. Why: the
        //organizer loads the page, but only this panel knows its filter, e.g.,
        //with Kisumu clinic ticked, patients 51-100 must turn green too
        this.organizer.onmore = () => this.highlight();
        //
        //Typing in, or changing, the new-record row touches it and checks it
        //for a record that exists already, e.g., a visit whose patient and
        //date are now known (see margins.creator.check_existing)
        const on_entry = (event) => {
            //
            //Only the cells of the new-record row count
            const td = event.target?.closest('td.creator') ?? null;
            if (!td)
                return;
            //
            //Mark the row touched, and check soon
            const creator = this.organizer.children?.by_position
                .find((zone) => zone instanceof margins.creator);
            if (creator)
                creator.touched = true;
            this.parent.schedule_new_record_check();
        };
        this.envelop.addEventListener('input', on_entry);
        this.envelop.addEventListener('change', on_entry);
        //
        //A click in this panel, e.g., on a patient, may make the identifiers
        //of another panel's new record known: check the touched rows soon
        this.envelop.addEventListener('click', () => this.parent.schedule_new_record_check());
    }
    //
    //Select the current panel by adding the select_panel class to th... 
    //
    //If a header cell is given, its column is selected too. The rules, e.g.,
    //for the patient panel's header:
    //- patient not selected: clicking "birth" selects patient and birth
    //- patient selected, "sex" clicked: patient stays, the column becomes sex
    //- patient selected, the selected column clicked again: both deselected
    async select_panel(cell) {
        //
        // Find the currently selected panel
        let selected = this.parent.selection;
        //
        //The clicked column: its full name, e.g., patient.birth, and its place
        //in a table row, counting from 1 (the cell's index counts from 0)
        const mark = cell ? String(cell.index[1]) : undefined;
        const position = cell ? cell.td.cellIndex + 1 : undefined;
        //
        //Is the clicked column the one already selected? Why ask: clicking a
        //selected panel's header normally changes the column, and only a
        //second click on the same column (or a click without a column)
        //deselects
        const same_column = this.parent.selected_column?.mark === mark;
        //
        // Selecting the selected panel again, on the same column, deselects it
        if (selected === this && same_column) {
            this.envelop.classList.remove('selected_panel');
            this.parent.selection = undefined;
            this.parent.selected_column = undefined;
            this.parent.show_selected_column();
            return;
        }
        //
        // Remove the visual selection from the previously selected panel
        if (selected && selected !== this)
            selected.envelop.classList.remove('selected_panel');
        //
        // Make this panel the current selection
        this.parent.selection = this;
        //
        //highlight this panel using animation
        this.envelop.classList.add('selected_panel');
        //
        //Select the clicked column, if any, and show it
        this.parent.selected_column = (mark && position) ? { panel: this, mark, position } : undefined;
        this.parent.show_selected_column();
    }
    //
    //Add drag and drop event listeners to the anchor element
    add_drag_drop_functionality() {
        //
        //Get the draggable element. Take a shortcut for now. Improve later
        const draggable = this.envelop;
        //
        //When dragging starts, Save the virtual entity being dragged at the 
        // page level
        draggable.addEventListener('dragstart', evt => page.dragged_ventity = evt.target);
        //
        //Allow us to drag over the draggable. Without it drop will not be allowed
        draggable.addEventListener('dragover', evt => evt.preventDefault());
        //
        //When a dragged entity is dropped on this one, we shall insert the dragged
        // one before this one
        draggable.addEventListener('drop', evt => {
            //
            //Allow the drop ro take effect. By default, browsers ignore it for
            // security reason
            evt.preventDefault();
            //
            //Get the dragged visual entity 
            const dragged = page.dragged_ventity;
            //
            //Return if nothing is being dragged
            if (!dragged)
                return;
            //
            //Get the parent of the dragged element
            const parent = dragged.parentElement;
            //
            //Insert the anchor of the dragged entity before that of this entity
            parent?.insertBefore(dragged, draggable);
        });
    }
    //
    //Restore the selection state of this panel after a refresh, e.g., the
    //clicked visit shows selected again after a tick redraws the page. The
    //selected record may be outside the window, e.g., after scrolling far
    //down. Why it is then kept, not an error: it stays the panel's selection,
    //and shows selected again when it is drawn
    restore_state() {
        //
        //Get the selected cell; continue only if there is one
        const cell = this.selection;
        if (!cell)
            return;
        //
        //Extract the cell's row and column index strings
        const [row, col] = cell.index;
        //
        //Get the panel's cell that matches this index, if it is drawn
        const cell2 = this.cells_indexed?.[row]?.[col];
        if (!cell2)
            return;
        //
        //Select the cell
        cell2.select();
    }
    //
    //The primary keys of this panel's records in the order the panel shows
    //them, each with whether it meets the given condition, if any, e.g.,
    //[{key: '848', match: true}, ...]. Why the panel's own query, wrapped as
    //for paging (see get_paginated_sql): positions then agree with the pages,
    //so a record at position 612 is drawn when the window starts near it
    async record_order(condition) {
        //
        //The panel's query; without one there are no records to order
        const driver = this.driver;
        if (!(driver instanceof drivers.sql_fuel) || !driver.sql)
            return [];
        //
        //The condition as a flag, if any, e.g.,
        //  , (x.`user.name` like '%otieno%') as m
        const flag = condition ? `, ${condition} as m` : '';
        //
        //The keys in the panel's order, with the flag, e.g.,
        //  select x.`user.user` as k, (...) as m from (...) as x
        const query = `select x.\`${this.row_index}\` as k${flag} from (${driver.sql}) as x`;
        //
        //Run it on the panel's database
        const rows = await this.exec_php('database', [this.get_dbase().name, false], 'get_sql_data', [query]);
        //
        //Return the keys, each flagged: a record matches if there was no
        //condition, or if it meets it
        return rows.map((row) => ({
            key: String(row.k),
            match: row.m === undefined || Number(row.m) === 1
        }));
    }
    //
    //Show a short notice at the top of this panel that fades away by itself,
    //e.g., "This visit already exists: 2026-11-02/Alice Njeri -- it is now
    //selected". Why not a dialog: the user may be typing, and a notice needs
    //no click
    notify(text) {
        //
        //Remove an earlier notice, if any
        this.envelop.querySelector('div.zone_notice')?.remove();
        //
        //Show the new one
        const notice = document.createElement('div');
        notice.className = 'zone_notice';
        notice.textContent = text;
        this.envelop.appendChild(notice);
        //
        //Fade it after 3 s, and remove it after 4 s
        window.setTimeout(() => notice.classList.add('fading'), 3000);
        window.setTimeout(() => notice.remove(), 4000);
    }
    //
    //Go to the given record: if it is not drawn, move the window to the page
    //holding it, then scroll it into view. Returns its cell of the given
    //column (or its first cell), or undefined if the panel does not list it,
    //e.g., a record left out by a search. Why: Go to and the right-click
    //Search can then reach any record, e.g., a user at position 612 moves the
    //window to rows 551-700
    async go_to(key, mark) {
        //
        //Hold the organizer's busy flag until the record is in view, unless it
        //is held already. Why: the jump can leave a sentinel in view, e.g.,
        //the top one, and its report would move the window again before the
        //record is shown
        const holds = !this.organizer.busy;
        this.organizer.busy = true;
        try {
            //
            //Draw the record, and show it
            return await this.draw_record(key, mark);
        }
        finally {
            //
            //Release the flag, if this call took it...
            if (holds)
                this.organizer.busy = false;
            //
            //...and look again at the sentinels, now that the record is in
            //view, e.g., to load more rows into a short panel
            if (holds)
                this.organizer.recheck();
        }
    }
    //
    //Draw the given record, moving the window to it if needed, and scroll it
    //into view; the steps of go_to. Returns its cell of the given column, or
    //its first cell, or undefined if the panel does not list it. Why a method
    //of its own: go_to wraps these steps in the busy flag, e.g., for the user
    //at position 612 the window moves to rows 551-700
    async draw_record(key, mark) {
        //
        //Draw the record, if it is not drawn
        if (!this.cells_indexed?.[key]) {
            //
            //The page size; without paging every record is drawn already
            const size = this.options?.paginated?.size;
            if (!size)
                return undefined;
            //
            //The records in the panel's order
            const order = await this.record_order();
            //
            //The record's position among them; unlisted records are not found
            const position = order.findIndex((record) => record.key === key);
            if (position < 0)
                return undefined;
            //
            //Move the window to the page holding it, a page earlier for
            //context, e.g., position 612 gives a start of 550
            const start = Math.max(0, (Math.floor(position / size) - 1) * size);
            await this.organizer.slide(start);
        }
        //
        //The record's cells, now drawn
        const row = this.cells_indexed?.[key];
        if (!row)
            return undefined;
        //
        //Its cell of the given column, if any, e.g., user.name...
        const in_column = mark ? row[mark] : undefined;
        //
        //...otherwise its first cell
        const found = in_column ?? Object.values(row)[0];
        //
        //Show it
        found?.td.scrollIntoView({ block: 'center', inline: 'nearest' });
        //
        //Return it
        return found;
    }
    //
    //The key of the next record after the given one, in the panel's order,
    //whose given column contains every word of the given text, wrapping round
    //at the end, e.g., the next user whose name contains "otieno". Undefined
    //if no record matches. Why: the toolbar's Go to button uses it to find a
    //record among all the panel's records, not just the drawn ones
    async find_next(mark, text, after) {
        //
        //Only a plain column name may go into the sql, e.g., user.name
        if (!/^[\w.]+$/.test(mark))
            return undefined;
        //
        //Some words are needed, e.g., "otieno"
        if (ventity.words(text).length === 0)
            return undefined;
        //
        //The records in order, flagged if they match
        const order = await this.record_order(ventity.words_condition(`x.\`${mark}\``, text));
        //
        //Where to start looking: just after the given record, or at the top
        //if there is none, e.g., position 613 after the record at 612
        const from = after === undefined
            ? 0
            : order.findIndex((record) => record.key === after) + 1;
        //
        //The records from there to the end, then from the top. Why: so that
        //pressing Go to again wraps round to the first match
        const rest = [...order.slice(from), ...order.slice(0, from)];
        //
        //The first of them that matches, if any
        return rest.find((record) => record.match)?.key;
    }
    //
    //Show the context menu on the clicked cell
    async oncontext_menu(cell, evt) {
        //
        //Do the inherited context menu
        await super.oncontext_menu(cell, evt);
        //
        //Call the context menu at the canvas level
        //
        //Get the page of this virtual entty
        const page = this.parent;
        //
        //Assume the parent of a ventity is a canvas
        if (!(page instanceof canvas))
            throw new mutall_error('Only canvas support context menu');
        //
        //Continue context menu on canvas
        await page.oncontext_menu(cell, evt);
    }
    //
    // Override the panel's driver initialization to configure the SQL 
    // used for displaying panel data.
    async init_driver() {
        //
        //Only sql drivers are considered
        if (!(this.driver instanceof drivers.sql_fuel))
            throw new mutall_error('Only sql fuel drivers are considered');
        //
        // Initialize/generate the SQL query used to display all data, saving 
        // it into a local property for later use.
        const cte = await this.get_display_cte();
        //
        //Update the sql statement of the driver; It is later compiled into
        //an sql string
        this.driver.sql_stmt = cte;
        //
        //Now that we have changed the driver specification proceed with 
        // compiling it by carring out the parent initialization.
        await super.init_driver();
    }
    //
    //Returns the fields for reviewing a panel: the row index, the friend and the local 
    //attributes all without the extra columns needed for sorting.
    get_review_fields(raw) {
        //
        //Determines if a field is valid for viewing or not. It is valid if 
        //it is based on the current panel's entity, or it is a friend
        const valid = (field) => {
            //
            //A friend is valid
            if (field instanceof sql.friend)
                return true;
            //
            //If a field is not a column, then it is not considered
            if (!(field instanceof column))
                return false;
            //
            //Ony columns whose entity match that of this panel are considered
            if (field.entity === this.row_index_col.entity)
                return true;
            //
            //This is an invalid field
            return false;
        };
        //
        //Filter the valid fields of a review
        const fields = raw.fields.filter(field => valid(field));
        //
        //Retrn the fields
        return fields;
    }
    // 
    //Override the homozone review method to show the organizing heterozone
    // instead
    async review(cycle = { type: 'initial' }) {
        //
        //Start the window again from the first row. Why: this review is a new
        //look at the panel, e.g., after a tick re-sorts the rows (related ones
        //first) or a search changes them, so the old window means nothing
        this.window = undefined;
        //
        //Get the conditions from the parent page; there should be node if
        // this is the first time we are reviewing as the children are not yet
        //set
        const conditions = cycle.type === 'initial' ? [] : [...this.parent.collect_conditions()];
        //
        //If there are no conditions,then the filter is undefined
        if (conditions.length === 0)
            this.filter = undefined;
        //
        //Otherwise set and initialize the filter
        else {
            //
            //Use the given conditions to create a filter sql
            this.filter = new sql.filter(conditions, this, { id: 'myfilter' });
            //
            //Initialize the sql so that the conditions can influence the joins
            await this.filter.init();
        }
        //
        //Review the organizing heterozone
        await this.organizer.review(cycle);
        //
        //Highlight all the panel's data
        this.highlight();
        //
        //A redraw, e.g., after a tick, may make the identifiers of a new
        //record known: check the touched new-record rows soon
        this.parent.schedule_new_record_check();
    }
    //
    //Show selection by highlighting the given results
    async highlight() {
        //
        //Clear earlier results of the current table by removing the  'result' 
        // class name
        this.remove_class_name('result');
        //
        //Return if the filter is not defined
        if (!this.filter)
            return;
        //
        //Execute the sql statement to get some result
        const results = await this.filter.exec();
        //
        // Discontinue this show if the result is empty. The conditions should
        //not change
        if (results.length === 0)
            return;
        //
        //Show all the results
        this.highlight_results(results);
    }
    //
    //Example of the results afrer clicking on the school. You get all the
    //classes in the shool
    //    [{'class.class':1, {'class.class':2}, {'class.class':3}]
    //To show the result is to mark all the cells in the result with the 'result'
    //class.
    //If the result is undefined then highlight all the records of the panel
    highlight_results(results) {
        //
        //Map the results to the indexing rows, by getting the primary key
        //as a string
        const rows = results.map(result => String(result[this.row_index]));
        //
        //Loop through all the records of the result.  
        for (const row of rows) {
            //
            //Loop through the ticks on the horizontal axis
            for (const tick of this.axes[1].ticks) {
                //
                //The cells column index is the tick mark
                const col = tick.mark;
                //
                //Get the row/column indexed cell
                const cell = this.cells_indexed?.[row]?.[col];
                //
                //If the cell to be highlight is not n the current view -- which
                // is probable when the limit option is in place -- then igore it
                if (!cell)
                    continue;
                //
                //Access the cell's td and add the result class
                cell.td.classList.add('result');
            }
        }
    }
    //
    //Retuens the sql for displaying this panel's data
    async get_display_cte() {
        //
        //Create a raw review select statement. It comprises of sorted rcords
        // and extraneous fields needed to support sorting in a distinct situation
        const Review = new sql.review(this, { id: 'review' });
        //
        //Initialize the raw review;
        await Review.init();
        //
        //A comma is necessary where a filter is available
        const comma = this.filter ? ', ' : '';
        //
        return `
with
    #
    #Display all the data reviewed by this panel unconditionally. Add a comma
    #to prepare for the filter query if necessry
    ${Review.cte}${comma}
    #
    #Display the filter, if applicable
    ${this.filter?.cte ?? ''}
    #
    #Display the final select statement of the with calues
    ${this.get_withselect(Review)}    
`;
    }
    //
    //Returns the final select satement of a display cte
    get_withselect(review) {
        //
        //Backtick the row index
        const rowindex = `\`` + this.row_index + `\``;
        //
        //Get the review fields
        const fields = this.get_review_fields(review);
        //
        //Convert fields to string version
        const field_strs = fields.map(field => `review.${field.alias}`);
        //
        //The join of a filter depends on the display option. The default is all
        const filtered = this.search_option('display_filter') ?? false;
        //
        //Displaying filtered data only corresponds to an inner join; otherwise 
        // it is  left join
        const join = filtered ? 'inner' : 'left';
        //
        //The filter join is needed only if a filter is available
        const filter_join = !this.filter ? '' : `${join} join myfilter on review.${rowindex} = myfilter.${rowindex}`;
        //
        //The order by the filters row index  is needed only if a filter
        //is available. Note the last comma added
        const filter_order_by = !this.filter ? '' : `myfilter.${rowindex} desc, `;
        //
        //The search condition, if this panel is being searched, e.g.,
        //  where (review.`visit.complaint` like '%wheez%' or review.`visit` in ('848'))
        const search_where = this.get_search_where(fields, rowindex);
        //
        //Compile the cte; the mal-indeting is intentional
        const sql = `select
    ${field_strs.join(`,\n\t\t`)}
from
    review
    ${filter_join}
${search_where}
order by
    #
    #Group filtered results together, if the filter is available
    ${filter_order_by}
    #
    #Order by friend column parts
    ${this.get_order_clause(review)}
`;
        //
        //Return the sql
        return sql;
    }
    //
    //Quote a value as an sql string, e.g., O'Brien becomes 'O''Brien'. Why:
    //search text is typed by users, so quotes and backslashes in it must not
    //break, or change, the sql
    static quote(value) {
        return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
    }
    //
    //The words of a search text, e.g., "night  whe" gives ['night', 'whe']
    static words(text) {
        return text.split(/\s+/).filter(word => word !== '');
    }
    //
    //A LIKE pattern for the given word, anywhere in a value or at its start,
    //with LIKE's own special characters taken literally, e.g., 50% gives
    //'%50\%%', which matches "50%" but not "500"
    static like_pattern(word, where) {
        const literal = word.replace(/[\\%_]/g, c => '\\' + c);
        return where === 'anywhere' ? `%${literal}%` : `${literal}%`;
    }
    //
    //The condition that a column contains every word of a search text, in
    //any order, e.g., for "night whe" on visit.complaint
    //  (review.`visit.complaint` like '%night%' and review.`visit.complaint` like '%whe%')
    //Why every word: a few words typed from anywhere in a long value, e.g., a
    //complaint, are enough to find it
    static words_condition(column, text) {
        const likes = ventity.words(text)
            .map(word => `${column} like ${ventity.quote(ventity.like_pattern(word, 'anywhere'))}`);
        return `(${likes.join(' and ')})`;
    }
    //
    //The where clause that keeps only the records whose searched column
    //contains every word of the search text (the panel's own search option),
    //or '' if the panel is not searched, e.g., for {mark:'visit.complaint',
    //text:'night whe'}
    //  where ((review.`visit.complaint` like '%night%' and review.`visit.complaint` like '%whe%')
    //         or review.`visit` in ('848'))
    //Why the ticked and clicked records are kept: they are what the user has
    //picked, and a redraw that loses them fails (see restore_state)
    get_search_where(fields, rowindex) {
        //
        //The panel's own search, if any, with some words
        const search = this.options?.search;
        if (!search || ventity.words(search.text).length === 0)
            return '';
        //
        //The review field of the searched column. Why look it up: only a real
        //column of this panel may go into the sql, e.g., visit.complaint
        const field = fields.find(f => String(f.alias).replace(/`/g, '') === search.mark);
        if (!field)
            return '';
        //
        //The keys of the panel's ticked and clicked records
        const selector = this.organizer.children?.by_position
            .find((zone) => zone instanceof margins.selector);
        const keys = [...(selector?.selections ?? [])]
            .map(c => String(c.index[c.parent.orientation]));
        if (this.selection)
            keys.push(String(this.selection.index[this.selection.parent.orientation]));
        //
        //Keep those records too, if any
        const keep = keys.length
            ? ` or review.${rowindex} in (${[...new Set(keys)].map(ventity.quote).join(', ')})`
            : '';
        //
        //The where clause
        return `where (${ventity.words_condition(`review.${field.alias}`, search.text)}${keep})`;
    }
    //
    //Suggest the records whose given column contains every word of the given
    //text, for the Search box's list, e.g., for visit.complaint and "night
    //whe": [{value:'Wheezing at night', friend:'2026-11-08/Simon K.'}, ...].
    //Values that start with the first word come first. Why the friend: it
    //says which record a value belongs to, e.g., two visits with the same
    //complaint. Empty text suggests the first values. The search is done by
    //the database, so it covers all the records of the table
    async suggest(mark, text, limit = 15) {
        //
        //The panel's review, which has every column under its mark, including
        //the computed friend
        const review = new sql.review(this, { id: 'review' });
        await review.init();
        const fields = this.get_review_fields(review);
        //
        //The searched column's field, and the friend's; only a real column of
        //this panel may go into the sql
        const alias_of = (name) => fields.find(f => String(f.alias).replace(/`/g, '') === name)?.alias;
        const column = alias_of(mark);
        if (!column)
            return [];
        const friend = mark.endsWith('_friend') ? undefined : alias_of(`${this.entity_name}_friend`);
        //
        //The words typed, if any, e.g., ['night', 'whe']
        const words = ventity.words(text);
        //
        //Without words, any value that is not empty, e.g., the first dates of
        //visits. Why compared as text (cast as char): a date or number
        //compared with '' is an error in MySQL's strict mode ("Incorrect DATE
        //value"), while as text the same test suits every column
        const any_value = `where review.${column} is not null and cast(review.${column} as char) <> ''`;
        //
        //With words, the values that contain every one of them
        const with_words = `where ${ventity.words_condition(`review.${column}`, text)}`;
        //
        //The condition to use
        const where = words.length ? with_words : any_value;
        //
        //The order: with words, values starting with the first word come first
        const first = words.length ? `(review.${column} like ${ventity.quote(ventity.like_pattern(words[0], 'start'))}) desc, ` : '';
        //
        //The query
        const query = `
with
    ${review.cte}
select
    review.${column} as v${friend ? `, review.${friend} as f` : ''}
from review
${where}
order by ${first}v${friend ? ', f' : ''}
limit ${limit}`;
        //
        //Run it on the panel's database
        const rows = await this.exec_php_nonparam('database', 'get_sql_data', [query], [this.get_dbase().name, false]);
        //
        //Return the values, each with its record's friend
        return rows
            .filter(row => row.v !== null && row.v !== undefined && row.v !== '')
            .map(row => ({ value: String(row.v), ...(row.f ? { friend: String(row.f) } : {}) }));
    }
    //
    //Returns the order by caluse by using all the fields udef to formulate a
    // friend
    get_order_clause(qry) {
        //
        //Collect all the identification columns from foreign keys in reverse
        //order. Do not mutate the original list
        const ids = [...qry.id_attributes].reverse();
        //
        //Get the query id, it must exist
        const qry_id = qry.search_option('id');
        //
        //Get the cnames
        const cnames = ids.map(col => `${qry_id}.${col.alias}`).join(',\n\t');
        //
        return cnames;
    }
    ///
    // Returns all sibling panels on the same page as this panel.
    get siblings() {
        //
        // Get the page of this panel; its the same as the parent
        const page = this.parent;
        //
        // Retrieve all panels from the page, excluding this panel.
        const siblings = page.panels.filter(panel => panel !== this);
        return siblings;
    }
    // 
    //Redefine the search to be specific for paanel the panel class
    search_option(key) {
        // 
        return super.search_option(key);
    }
}
//
// The `editor` panel supports CRUD (Create, Read, Update, Delete) operations
// for foreign key fields, specifically tailored for use within the Metavisuo application.
export class editor extends heterozone {
    //
    //The body of this heterozone
    body;
    //
    constructor(
    //
    anchor, 
    //
    parent, 
    //
    // Options provided by the user to configure the editor
    options) {
        //
        //Define the sql data source
        const ds = {
            type: 'sql',
            sql: `select * from ${parent.col.ref.ename}`,
            row_index: `${parent.col.ref.ename}.${parent.col.ref.ename}`,
            dbname: parent.col.ref.dbname
        };
        //
        //Define the  body section of the homozone
        const body = new homozone(ds, undefined, parent);
        //
        // The `creator` subpanel is a homozone aligned vertically (columnwise),
        // and uses this editor panel as its host.
        const creator = new margins.creator(1, body);
        //
        // The `plan` defines the layout of the editor using a nested array structure.
        // It includes headers, review panels for open/write operations, and the creation row.
        const plan = [
            //
            // Header row with spacing homozones on both sides.
            [new glade(), body.get_header(), new glade()],
            //
            // Middle row:
            // - Left reviewer (unchecked): opens a record when selected.
            // - Right reviewer (checked): writes the selected record.
            [
                new margins.updater(0, false, 'open', body),
                body,
                new margins.updater(0, true, 'write', body)
            ],
            //
            // Bottom row:
            // - Right-side reviewer (unchecked): writes a newly created record from the creator.
            [
                new glade(),
                creator,
                new margins.updater(0, false, 'write', creator)
            ],
        ];
        //
        super(plan, parent, { ...options, anchor: anchor });
        //
        //Save the bdoy homozone for easier reference
        this.body = body;
    }
    //
    // The I/O element of the editor is the same as its parent foreign key I/O.
    get io() {
        return this.parent;
    }
    //
    // Editors do not modify the SQL driver during display
    get_modified_driver_sql() {
        return;
    }
    //
    // Returns a tuple containing the selected primary key and its
    // friendly string representation from the editor view.
    get_selection() {
        //
        // Get the currently selected cell
        const cell = this.get_selected_cell();
        //
        // If no selection is made, return undefined
        if (!cell)
            return;
        //
        // Extract the primary key using the zone’s orientation
        const pk = cell.index[this.body.orientation];
        //
        // Build the friend column name from the reference
        const fname = `${this.parent.col.ref.ename}_friend`;
        //
        // Get the friend's cell coordinates
        const [row, col] = this.orientate([pk, this.body.orientation], fname);
        //
        // Access the cell containing the friend value
        const friend = this.body.cells_indexed[row][col];
        //
        // Return the selected primary key and friend string
        return [parseInt(pk), String(friend.io.value)];
    }
    //
    //Returns the currently selected cell
    get_selected_cell() {
        return this.body.selection;
    }
    //
    // Highlights and scrolls to the selected record based on the editor’s I/O value.
    // Ignores input/output conditions because editors are not members of a page.
    async show_selection(given) {
        //
        // If no marker is selected, skip the selection
        if (!this.io.value)
            return given ?? [];
        //
        // Locate the coordinates of the cell corresponding to the selected value
        const [row, col] = this.orientate([String(this.io.value), this.body.orientation], this.body.selection_cname);
        //
        // Retrieve the corresponding cell from the indexed layout
        const cell = this.body.cells_indexed[row][col];
        //
        // Select the cell in the grid
        cell.select();
        //
        return given ?? [];
    }
}
//
//The sql namespace
export var sql;
(function (sql_1) {
    //A clause is a component of an sql statement. It is characterised by the 
    // toString() function which yields a valid sql clause
    class clause extends view {
        //
        constructor(parent, options) {
            super(parent, options);
        }
    }
    sql_1.clause = clause;
    //
    //Modelling the inner join clauses of an sql statement. The string version has
    //the following general shape:
    //inner join $base as $as on $link1 and $link2...and...$link 
    class join extends clause {
        condition_fields;
        //
        //The base entity of this join
        base;
        //
        //The foreign keys that are used for formulating the join condition
        condition_foreigns;
        //
        //The parent of a join is important for searching missing data, e.g., 
        // database name in the view hierarchy 
        constructor(
        //
        //The base entity of this join is either a fully qualified entity name
        //or the entity itself
        base, 
        //
        //The foreign key field names or the ready foreign keys used for 
        // formulating the join clasue of this condition 
        condition_fields, 
        // 
        parent, options) {
            //
            super(parent, options);
            this.condition_fields = condition_fields;
            //
            //Compile the base name, ignoring the alias clause
            const [entity, alias] = this.get_base_entity(base);
            this.base = entity;
        }
        //
        //Use the foreign key condition fields to initialiase the condition foreign 
        // keys field columns
        async init() {
            //
            this.condition_foreigns = this.get_join_conditions();
        }
        //
        //Get the base of a join as its database entity and optional alias, coded
        // as in this example 
        // e.g., balansys.business:consumer 
        // where consumer is the alias name of entity business in database balansys
        //The typical usage of a bas is in a join clause, e.g.,   
        //  inner join balansys.business as consumer...
        //generalising to:-
        //  inner join $base $as .... 
        get_base_entity(input) {
            //
            //Return the entity and no alias if the input is fully resolved into an 
            // entity
            if (input instanceof entity)
                return [input];
            //
            //The input is a fully qualified entity name, eg. business.name:consumer
            //
            //Use the colon (:) to separate the alias from the entity
            const [ename, alias] = input.split(':');
            //
            //Get the entity that matces the fully qualified name
            const Entity = this.get_entity(ename);
            //
            //Reurn the result
            return [Entity, alias];
        }
        //
        //Returns the entity that matches the fully qualified name, e.g., business.name
        get_entity(fqname) {
            //
            //Use the dot (.) to split the name into the database and entity parts
            const parts = fqname.split('.');
            //
            //Define the database to bind to the database name
            let dbase;
            //
            //Let ename be the entity name (withou)
            let ename;
            //
            //Depending on the number of dot separated parts of the name...
            switch (parts.length) {
                //
                //The dabase component is missing. 
                case 1:
                    //
                    //Use the view hierarchy to search for the nearest database
                    dbase = this.get_dbase();
                    //
                    //The name is of the form, e.g., business
                    ename = parts[0];
                    //
                    break;
                //
                //Both datase and entity names are present. Use them to get the entity 
                case 2:
                    //
                    //Open the database named in the first parrt
                    dbase = this.get_dbase(parts[0]);
                    //
                    //The ename is the 2nd part
                    ename = parts[1];
                    //
                    break;
                //  
                //Unexpected situation
                default: throw new mutall_error(`Invalid entity name '${fqname}'`);
            }
            //
            //Get the base entity, it might not exist
            const base = dbase.entities?.[ename];
            //
            //It is an error if the requested entity does not exist in the database
            if (!base)
                throw new mutall_error(`Entity ${ename} does not exist in database ${dbase.name}`);
            //
            //Compile and return the result
            return base;
        }
        //
        //Return the link conditions of a this join, given the foreign key field names
        //or the fields themselves
        get_join_conditions() {
            //
            //Get the foreing key fields -- a mixture of names and columns
            const fields = this.condition_fields;
            //Convert the link field names to foreign key columms, starting with an
            //empty list
            const foreigns = [];
            //
            //Loop through all the link condition field names 
            for (const field of fields) {
                //
                //If the condition is resolved to a foreign key feld, collect it..
                if (field instanceof foreign) {
                    foreigns.push(field);
                }
                //
                //..otherwise convert it to a column, then collect it
                else {
                    //
                    //If the field is is resolved, namefname
                    //
                    //Convert the link field name to a foreign key column. No assumption
                    // is made about the base table. Discard the alis of the lnk 
                    const [col] = this.get_metadata_col(field);
                    //
                    //The column must be a foreign
                    if (!(col instanceof foreign))
                        throw new mutall_error(`A foreign key column is expected for link ${link}`);
                    //
                    //Collect the foreign key field
                    foreigns.push(col);
                }
            }
            //
            //Return the result
            return foreigns;
        }
        //
        //Convert a join to an sql string, resulting to:-
        //mutall.business  on consumer.business= business.budiness.
        toString() {
            //
            //The base is he entities string version. The enyoty must exist by now
            const base = this.base.toString();
            //
            //If there are no join link field name , then the base is the string version
            if (this.condition_foreigns.length === 0)
                return base;
            //
            //Convert the links of foreign keys to an 'and' separated clause
            const links = this.condition_foreigns.map(condition => condition.link).join(' and ');
            //
            //Return the join expression
            return `inner join ${base} on ${links}`;
        }
    }
    sql_1.join = join;
    //
    // SQL as JSON objects enable property-based access and cleaner organization 
    // compared to raw strings. This approach lets you package related queries in a
    //  class structure for easier reuse and modification. Converting to JSON format 
    // eliminates repetitive SQL code when implementing similar database behaviors, 
    // improving maintainability.
    class select extends clause {
        fields;
        from_inputs;
        where;
        orderby;
        //
        //The From clause of an sql compilef from the From property
        from;
        //
        // Class properties defining SQL query components: the query string, fields 
        // to select, source table, filter conditions, sort order, and execution functions.
        constructor(
        //
        //The select's field list as an array of user ; the i
        fields, 
        //
        //The from clause is simply a mixture of join and joints. Joints are
        // the uncompiled joins 
        // convertred to full joins
        from_inputs, 
        //
        //The parent of an sql is important because it helps us to resolve
        // references to a database. It is not optional, but may be undefined
        parent, 
        //
        where, orderby, options) {
            super(parent, options);
            this.fields = fields;
            this.from_inputs = from_inputs;
            this.where = where;
            this.orderby = orderby;
        }
        //
        //Initialize the `From` clause using the `From` inputs
        async init() {
            //
            //Compile the From property to a from clause
            this.from = await this.get_from_clause();
        }
        ///
        //Compile and return the FROM clause for this SQL statement.
        //The `from_inputs` property can either be:
        // - an instance of the `from` class (already compiled), or
        // - an array of `joint` objects used to construct a new `from` clause.
        //
        //If it's already compiled, return it directly.
        //Otherwise, construct a new `from` clause from the array and initialize it.
        //Overrides this method to do things differently
        async get_from_clause() {
            //
            //Tis an error if you call this function withouut initializing the 
            //from clause
            if (!this.from_inputs)
                throw new mutall_error(`Please initialize the from clause `);
            //
            //If the FROM clause is already compiled, return it as is.
            if (this.from_inputs instanceof from)
                return this.from_inputs;
            //
            //Construct a new FROM clause using the array of joints and current SQL context.
            const result = new from(this.from_inputs, this);
            //
            //Initialize the FROM clause asynchronously (e.g., resolve table metadata, aliases).
            await result.init();
            //
            //Return the fully initialized FROM clause.
            return result;
        }
        // 
        // This method returns the sql statement that corresponds to this select sql 
        // instance
        toString() {
            //
            //Use the distinct keyword if requested via options
            const distinct = this.search_option('distinct') ? 'distinct' : '';
            //
            //Get the field of this sql and convert them to strings. 
            const fields = this.get_field_list_clause();
            // 
            //Use the from clause to construct the string version
            const from = this.from.toString();
            // 
            // Construct the where clause - only add "WHERE" if there are conditions
            const where = this.where && this.where.length > 0
                ? `where \n ${this.where.join(" and ")}`
                : "";
            // 
            // Construct the orderby clause
            const orderby = this.orderby
                ? `order by \n ${this.orderby}`
                : "";
            // 
            // Compile the final sql and returns it. Note the use of distinct keyword
            return `
    select ${distinct}
        ${fields}
    from
        ${from}
    ${where} 
    ${orderby}
    `;
        }
        //
        //Retirns the cte of this sql
        get cte() {
            //
            //This sql must have an id, for it to be used in a cte
            const id = this.search_option('id');
            //
            return `
        ${id} as (
        ${this.toString()}
        )    
    `;
        }
        //
        //Get the field list clause
        get_field_list_clause() {
            //
            //The fields must be known by now
            if (!this.fields)
                throw new mutall_error(`Fields of ths sql not defined`);
            //
            //Convert a field to a string
            const to_str = (field) => {
                //
                //Formuate the alias, if it is available
                const alias = field.alias ? `as ${field.alias}` : '';
                //
                //Combine the alias and the epression and return it
                return field.exp + alias;
            };
            //
            //Map the fields to clauses
            const strs = this.fields.map(field => to_str(field));
            // 
            //Convert the array of strings into a single string with comma new separated fields
            const fields = strs.join(",\n\t\t");
            //
            //Empty fields is a sign of trouble
            if (fields === "")
                throw new mutall_error(`Empty fields are invalid`);
            //
            return fields;
        }
        // 
        //Redefine the search to be specific for paanel the panel class
        search_option(key) {
            // 
            return super.search_option(key);
        }
        // 
        //Builds the SQL query, executes it via PHP,and returns the retrieved data
        async exec() {
            //  
            // Get the sql statement as a string
            const sql = this.toString();
            //
            //Get the nearest database
            const dbase = this.get_dbase();
            // 
            // executing the sqls from the build metho
            const results = await this.exec_php("database", [dbase.name, false], "get_sql_data", [sql]);
            return results;
        }
    }
    sql_1.select = select;
    //
    //Review is an sql that returns all the records of a panel
    class review extends select {
        panel;
        //
        //The entity being reviewed
        entity;
        //
        //Foreign key identitication columns used for formulating the friend of a
        //select. These are also useful for sorting the results
        id_attributes;
        //
        //The initial sql of a panel is drived wholy from the panel
        //Initialize the super select as a selection of the row indexing column 
        // from the entity of the row index
        constructor(panel, options) {
            //
            //Get the entity that owns the row indexing column.
            const entity = panel.row_index_col.entity;
            //
            //The only initial joint is the row index entity.
            const joint = [entity.name];
            //
            //Select the row indexing column from the entity of the row index. The
            //definition of the where and order by clauses are deferred
            super([panel.row_index_col], [joint], panel, undefined, undefined, options);
            this.panel = panel;
            //
            //Save the entity for futhter references
            this.entity = entity;
        }
        //
        //Override the init method so we can use the identification network to 
        // initialize the from clause
        async init() {
            //
            //Do thethe default initialization to prepare the first version of the 
            // select statement
            await super.init();
            //
            //Create the identifier network
            //
            //Use the entity to create a network of identifier paths.
            const network = new identifier(this.entity, this);
            //
            //Initialize the network to populate its paths.
            await network.init();
            //
            //Add the network's paths to this review's FROM clause.
            await this.from.add_network(network);
            //
            //Collect foreign key id attributes
            this.id_attributes = [...this.collect_id_attributes()];
            //
            //Add the review fields.
            this.fields.push(...this.collect_fields());
            //
            //Sort the fields: the friend first, then the entity's identifying
            //columns in the order of its identification index, then the others
            //in the order of the table (see field_rank)
            this.fields = this.fields.sort((a, b) => this.field_rank(a) - this.field_rank(b));
        }
        //
        //The rank of a field in the review's order, lowest first: the friend
        //(position 0) is 0; an identifying column of the entity ranks 1 + its
        //place in the identification index; any other column ranks 1000 + its
        //position in the table. Why: a user filling in a new record meets what
        //identifies it first, e.g., an invoice's customer before its total
        field_rank(field) {
            //
            //The friend, and anything else not in the table, comes first
            if (field.ordinal_position === 0)
                return 0;
            //
            //The entity's identifying columns, in index order, e.g., medicine's
            //name, strength and form
            const ids = this.entity.ids ?? [];
            const place = field instanceof column && field.entity === this.entity
                ? ids.findIndex((id) => id.name === field.name)
                : -1;
            if (place >= 0)
                return 1 + place;
            //
            //The other columns, in the order of the table
            return 1000 + field.ordinal_position;
        }
        ///
        //Yield the identifier attributes from all the base entities.
        *collect_id_attributes() {
            //
            //The FROM clause must be initialized; get its base entities.
            const bases = this.from.bases;
            //
            //Loop through each base entity...
            for (const base of bases) {
                //
                //...and iterate over its columns.
                for (const cname in base.columns) {
                    //
                    //Get the column object.
                    const col = base.columns[cname];
                    //
                    //Only attributes are considered
                    if (!(col instanceof attribute))
                        continue;
                    //
                    //The column must be an indentifier
                    if (!col.is_id())
                        continue;
                    //
                    yield col;
                }
            }
        }
        //
        //Collect the fields for reviewing. NB. The row index was he first field
        //to be collected., so dont re-collect
        *collect_fields() {
            //
            // Collect the friendly field based on the current entity -- a concatenated 
            // string of attributes derived from identifier foreign keys
            yield new friend(this.panel.row_index_col.entity, this);
            //
            //Collect local attributes not used for identification
            yield* this.collect_local_attributes();
            //
            //Collect attributes for supporting the sorting operation. They are all the 
            // columns local or foreign attributes, used for identification purposes
            for (const col of this.id_attributes)
                yield col;
        }
        //
        //Collect attributes belonging to the entity referenced by the index column
        //and not used for identification
        *collect_local_attributes() {
            //
            //Retrieve all the columns of the entity
            const columns = Object.values(this.entity.columns);
            //
            //Only attributes are considered
            const attributes = columns.filter(col => col instanceof attribute);
            //
            //Yield all the columns that are not identifiers
            for (const col of attributes)
                if (col.is_id())
                    continue;
                else
                    yield col;
        }
    }
    sql_1.review = review;
    //
    //Filter is an sql that selects from review records using user specified
    //conditions
    class filter extends review {
        conditions;
        //
        constructor(conditions, parent, options) {
            //
            //Add the distinct keyword to the select, so only unique results
            //are returned
            const options2 = { distinct: true, ...options };
            //
            //Now initialize the super review
            super(parent, options2);
            this.conditions = conditions;
        }
        //
        //Override initialization so we can add joins drived from the conditions
        async init() {
            //
            //Proceed with the initialization of the inherited review
            await super.init();
            //
            // Use the interaction network to compile the from clasues based on the
            // conditions. Rule I4 (OR): there is one from clause per combination
            // of tied paths; the filter is the union of their selects
            this.froms = await this.update_from_clauses();
            this.from = this.froms[0];
            //
            //Convert the given conditions to a string
            const givens = this.conditions.map(cond => cond.toString());
            // 
            // Construct the where conditions for the query
            // Combine any existing conditions from this panel with given ones 
            this.where = givens;
        }
        //
        //The from clauses of this filter, one for each combination of the tied
        //paths of its conditions' networks. Rule I4 (OR): a row is related if
        //it is linked by ANY of the tied paths, not by all of them. Why: joining
        //all the tied paths in one from clause requires every path to hold at
        //once, and because a table is joined only once, two paths through the
        //same table must agree on its row. For example, a visit relates to
        //users through its patient and through its doctor; joined together, a
        //user had to be both the visit's patient and its doctor, so no user
        //was marked. With one from clause per path, both are marked
        froms;
        //
        //The maximum number of from clauses (i.e., unioned selects) of a filter.
        //Why a limit: each condition multiplies the combinations, e.g., 3 ticks
        //with 3 tied paths each would make 27 selects
        static max_froms = 16;
        //
        //Compile one from clause for every combination of the tied paths of the
        //networks of this filter's conditions, e.g., with one tick whose network
        //has the tied paths visit>patient>user and visit>doctor>user, two from
        //clauses: one joining patient, the other joining doctor
        async update_from_clauses() {
            //
            //Start with a copy of this filter's (display) from clause
            let variants = [await this.copy_from(this.from)];
            //
            //Extend the variants with the paths of each condition in turn
            for (const condition of this.conditions) {
                //
                //The variants extended with this condition's paths
                const next = [];
                //
                //Extend each variant
                for (const variant of variants) {
                    //
                    //Find the paths that relate this variant to the condition
                    const network = new interaction(variant, condition, this);
                    await network.init();
                    network.reverse_paths();
                    const paths = network.paths ?? [];
                    //
                    //Without paths, the variant stays as it is
                    if (paths.length === 0) {
                        next.push(variant);
                        continue;
                    }
                    //
                    //One new variant per tied path, each from its own copy so
                    //that the paths do not mix
                    for (const path of paths) {
                        const From = await this.copy_from(variant);
                        for (const step of path)
                            await From.add_step(step);
                        From.networks.push(network);
                        next.push(From);
                    }
                }
                //
                //Keep at most max_froms variants
                variants = next.slice(0, filter.max_froms);
            }
            //
            //Return the variants
            return variants;
        }
        //
        //Copy a from clause, with copies of its joins. Why copy the joins too:
        //adding a step may extend the conditions of an existing join in place,
        //so a shared join would carry one path's conditions into another path,
        //e.g., the patient path's condition into the doctor path's select
        async copy_from(given) {
            //
            //Copy each join, with its own list of conditions
            const joins = [];
            for (const j of given.joins) {
                const J = new join(j.base, [...j.condition_foreigns], this);
                await J.init();
                joins.push(J);
            }
            //
            //Make a from clause of the copies
            const copy = new from(joins, this);
            await copy.init();
            return copy;
        }
        //
        //The sql of a filter is the union of the selects of its from clauses,
        //e.g., select ... from visit ... patient ... union select ... from
        //visit ... doctor .... Why union (not union all): a row linked by two
        //paths should appear once
        toString() {
            //
            //With one from clause, the filter is an ordinary select
            if (!this.froms || this.froms.length < 2)
                return super.toString();
            //
            //Otherwise compile the select of each from clause, by making it
            //this filter's from clause in turn, then restore the original
            const original = this.from;
            const selects = [];
            for (const f of this.froms) {
                this.from = f;
                selects.push(super.toString());
            }
            this.from = original;
            //
            //Combine the selects
            return selects.join('\n    union\n');
        }
        // Use the interaction network to compile the From claases based on the
        // current conditions
        async update_from_clause() {
            //
            // Build a network of paths from this panel’s From claues
            // to the entities referenced in the conditions.
            //
            // Use the `from` clause to collect all required joins. Initialize it
            // with the joins already defined in this filters joins.
            const From = new from(this.from.joins, this);
            //
            // Initialize the `from` clause to prepare it for use.
            await From.init();
            //
            // Loop through each condition and determine what joins are required to
            // support it within this panel’s display SQL.
            for (const condition of this.conditions) {
                //
                // Construct an interaction network from the row index column to
                // the condition's target entity. This model is based on Isaac’s
                // school exams interaction model.
                const network = new interaction(From, condition, this);
                //
                // Initialize the network to compute its path structure.
                await network.init();
                //
                //Take care of the fact that the conditin earching was in the direction 
                //from he conditin entity to the From bases. Before we add this network
                //to the From clause, we need to reverse the the paths
                network.reverse_paths();
                //
                // Add the resulting network to the `from` clause.
                await From.add_network(network);
            }
            //
            // Return the final `from` clause with all necessary joins.
            return From;
        }
    }
    sql_1.filter = filter;
    ///
    // Step represents a directed relationship between entities in a database schema,
    // modeled as a foreign key with an explicit direction. The `Hasa` direction 
    // signifies a typical "has-a" relationship (e.g., a customer has an order). 
    // The `Pointer` direction denotes the inverse, allowing navigation in the 
    // opposite direction of the foreign key.
    class step extends view {
        foreign;
        dir;
        //
        constructor(foreign, dir, parent) {
            super(parent);
            this.foreign = foreign;
            this.dir = dir;
        }
        //
        //If the direction of a link is has-a then the home entity is the entity
        // of the foreign key relation; otherwise its the referenced entity
        get home() {
            return this.dir === 'hasa' ? this.foreign.entity : this.foreign.get_ref_entity();
        }
        //
        //If the direction of link is has-a, then the away entity is teh referenced one
        // otherwise it is the the foreign keys entity.
        get away() {
            return this.dir === 'hasa' ? this.foreign.get_ref_entity() : this.foreign.entity;
        }
        //
        //Tests if adding this step to the given path is likely to cause a cyclic 
        //loop. It is if the away entity is in the path
        cyclic(path) {
            //
            //Find a step in the path that has an entity that matches the away
            // version of this step 
            const found = path.find(step => [step.home, step.away].some(entity => entity == this.away));
            //
            //If ffoun then the posibility of cyclic looping is real
            if (found === undefined)
                return false;
            else
                return true;
        }
        //
        //Returns name of a step, for debugging purposes, eg.g. school>class or
        //class<school
        get name() {
            //
            //Ue the > and < symbolsto represent the has and ponter directions
            const dir = this.dir === 'hasa' ? '>' : '<';
            //
            //Compile the full name
            return this.home.name + dir + this.away.name;
        }
    }
    sql_1.step = step;
    //
    //A link is a foreign key qualified with which end is the base
    class link extends view {
        base;
        link;
        //
        constructor(base, link, parent, options) {
            super(parent, options);
            this.base = base;
            this.link = link;
        }
    }
    //
    // A network represents a set of paths within a relational database model. 
    // Each path consists of steps defined by foreign key relationships, starting 
    // from a known entity. The composition of these steps, as well as the criteria 
    // for terminating a path, depend on the intended purpose of the network.
    //
    // Examples include:
    // - **Identifier Network**: Comprised of foreign key fields used to uniquely 
    //   identify entities.
    // - **Interactions Network**: Built from structural foreign keys that enable 
    //   queries representing interactions between entities (e.g., the school 
    //   project use case). 
    class network extends tabulator {
        source;
        //
        //The collection of paths that form this network as a double array. You must
        // call the init() for the paths to be initialized. This is deliberately so
        // designed so that you are reminded to call init before using a network
        paths;
        //
        constructor(
        //
        //The entity that is the root or origin of all the paths of this network
        source, 
        //
        //Components of the view hierarchy 
        parent, options) {
            //
            super(parent, options);
            this.source = source;
        }
        ;
        //
        //Reverse the paths in a network
        reverse_paths() {
            //
            //For each path in the network, reverse the steps; then the direction
            for (const path of this.paths) {
                //
                //Reverse the steps in the path
                path.reverse();
                //
                //Reverse the directions
                path.forEach(step => step.dir = step.dir === 'hasa' ? 'pointer' : 'hasa');
            }
        }
        ;
        //Initialize the network by building its paths
        async init() {
            //
            //Build and set the paths from from the source entity of this network
            //until a termination condition is met
            this.set_network_paths();
        }
        //
        //Redefine the search to search the network option interface
        search_option(key) {
            //
            return super.search_option(key);
        }
        //
        // Builds a network of paths originating from the current source entity,
        // and extending to nodes that satisfy the user-defined termination condition.
        set_network_paths() {
            //
            //Collect all the path branches from the current source entity, starting with
            //an empty path
            const paths = [...this.branch_from_entity(this.source, [])];
            //
            //Select the bast paths
            const bests = this.select_best_paths(paths);
            //
            //Verify integrity
            this.verify_integrity(bests);
            //
            //Use the shortest paths as the valid one for this network
            this.paths = bests;
        }
        //
        //In general, selecting teh best does nothin
        select_best_paths(paths) { return paths; }
        //
        //By default this does nothing. Differemt networdks have different 
        // requirements
        verify_integrity(result) { }
        /// 
        // Yields all path branches that originate from the given entity.
        *branch_from_entity(from, original_path) {
            //
            //Log the path generation
            //this.log(1, original_path, from);
            //
            //Discontinue this search if the entity is excluded
            if (this.entity_is_excluded(from))
                return;
            //
            //Get the terminal conditin
            const is_terminal = this.is_terminal(from, original_path);
            //
            // If the entity meets the terminal condition, yield the current path
            // and dont continue thhis path.
            if (is_terminal) {
                yield original_path;
                return;
            }
            //
            // Get all directed steps (foreign key relationships) from this entity.
            const steps = this.get_entity_steps(from);
            //
            // For each step, explore all branches that extend from it.
            for (const step of steps) {
                //
                // Copy the current path so each step works on its own version.
                // Arrays are passed by reference in JS, so without copying the
                // original path would be shared and unintentionally modified.
                const copy_path = [...original_path];
                //
                // Extend the copied path with the step and yield resulting branches.
                yield* this.add_step_to_path(step, copy_path);
            }
        }
        //
        //Log the network path gneration
        log(id, path, from) {
            //
            //If not in debug mode, ignore
            //if (!view.debug) return;
            //
            //Convert path to string
            const steps = path.map(step => step.away.name).join(', ');
            //
            console.log(steps);
        }
        //
        //Tests if the given entity is exluded from a path or not
        entity_is_excluded(entity) {
            //
            //Search for the exclude option
            const exclude = this.search_option('exclude');
            //
            //The entity is not excluded of the option is not found
            if (exclude === undefined)
                return false;
            //
            //If the entity name is among the exclues, then it is excluded
            return exclude.includes(entity.name);
        }
        ///
        // Build and return all possible steps (directed relationships) that can be
        // used for path construction from the given entity. These include both:
        // - "has-a" steps, derived from foreign key fields of the entity
        // - Reverse steps, derived from pointer columns pointing back to the entity
        get_entity_steps(given) {
            //
            // Collect steps in the "has-a" direction (foreign keys defined 
            // within the entity itself).
            const hasa = this.get_hasa_steps(given);
            //
            // Collect reverse steps (foreign keys from other entities that 
            // reference this entity via pointers).
            const pointers = this.get_pointer_steps(given);
            //
            // Combine reverse steps with the "has-a" steps.
            hasa.push(...pointers);
            //
            // Return the complete set of steps.
            return hasa;
        }
        //
        //Get the steps that flow in the has-a direction. These are steps 
        // constructed the foreign key fields of the current
        get_hasa_steps(given) {
            //
            //Start with an empty list of steps
            const result = [];
            //
            //Collect steps from the foreign keys of the given entity
            for (const cname in given.columns) {
                //
                //Get the named column
                const col = given.columns[cname];
                //
                //Only foreign key columns are considered
                if (!(col instanceof foreign))
                    continue;
                //
                //Use the  column to create a new has step
                const Step = new step(col, 'hasa');
                //
                //Save the step
                result.push(Step);
            }
            return result;
        }
        //
        //Get the steps that flow opposite to the has-a direction. These are steps
        //compiled from pointers of the given entity
        get_pointer_steps(given) {
            //
            //Start with an empty list of steps
            const result = [];
            //
            //Collect steps from the pointers of this entity
            for (const foreign of given.pointers) {
                //
                //Create a pinter step
                const pointer = new step(foreign, 'pointer');
                //
                //Sav ethe pnter
                result.push(pointer);
            }
            return result;
        }
        //
        //A network is specialised by ignoring certain links. In general, optional 
        // links not used for identification are ignored are excluded from a network
        //path. You may choose to override this fact if you so desire
        exclude_link(link) {
            //
            //Destructure a link step
            const { dir, foreign } = link;
            //
            //The link is optional and not used for identification. The direction is
            //imaterial 
            const soft = foreign.is_nullable === 'YES' && !foreign.is_id();
            //
            //Exlcude the link if soft
            return soft;
        }
        ///
        // Attempts to extend the given path with the provided step, but only if
        // all constraints are satisfied:
        // - The step is not excluded by network rules
        // - The step does not create a cycle
        // - The new path is not longer than an existing equivalent one
        *add_step_to_path(given, path) {
            //
            // Abort if path-length optimization is enabled and extending this path
            // would make it longer than any known alternative.
            //if (this.path_is_longer(path)) return;
            //
            // Abort if the given step is marked for exclusion by network rules.
            if (this.exclude_link(given))
                return;
            //
            // Check for potential cyclic conditions:
            // - hierarchical relationships (which could loop back upward)
            // - revisiting an entity already present in the path
            if (given.foreign.is_hierarchical())
                return;
            if (given.cyclic(path))
                return;
            //
            // Extend the path with the new step.
            path.push(given);
            //
            // Continue exploring from the "away" entity of this step.
            yield* this.branch_from_entity(given.away, path);
        }
        ///
        // Determines if extending the given path by one step would exceed the
        // length of any existing path in the network.
        path_is_longer(path) {
            //
            // Only perform this test if the "use shortest path" option is enabled.
            //The default is that it is not
            if (!this.search_option('use_shortest_path'))
                return false;
            //
            // Collect the lengths of all existing paths.
            // Paths may be uavailable unless if we are in initializing the network
            const existings = this.paths?.map(path => path.length);
            //
            //If there is no previous path, then adding this step cannot result into
            //a longer path
            if (!existings)
                return false;
            //
            // Get the length of the current path.
            const current = path.length;
            //
            // If adding one more step makes the current path longer than any
            // existing path, return true.
            return existings.some(existing => current + 1 > existing);
        }
    }
    sql_1.network = network;
    //
    // This network is designed to support interactions between panels in general.
    // It is currently applied in the School Exams Results Management System (SERMS),
    // a service being developed by Isaac Gatonye.
    //
    // It extends the general network with the following constraints:
    // - Each path terminates at a specific, known entity in the data model.
    // - The known entities, a.k.a., targets, are maintained in a collection
    // - Only structural links are considered — these include both mandatory and optional
    //   foreign key relationships that are used to identify entities.
    class interaction extends network {
        from;
        //
        constructor(
        //
        //The starting point of a path of steps is the given from clause 
        from, 
        //
        //The ending point of the path is an entity in the condition of an 
        // interaction selection 
        target, 
        //
        //Requirements for the view class
        parent, options1) {
            //The default is to use the shortest path in a network. The user can
            //override this option 
            const options = { use_shortest_path: true, ...options1 };
            //
            //The source entity is derived from the target condition
            const entity = target.col.entity;
            //The source entity of an intercation comes from the enrow index of a panel
            super(entity, parent, options);
            this.from = from;
            //
            //Determine the databases to participate in this network in order to
            // optimise the search operation
        }
        //
        // Interaction filters must be able to traverse nullable relationships.
        // A nullable foreign key is still a valid join path for a selected row.
        exclude_link(link) {
            return link.foreign.is_hierarchical();
        }
        //
        //Let participants be entities found on the current page
        get participants() {
            //
            //Get the nearest panel; it must exist
            const panel = this.get_nearest_ventity(this);
            //
            //Its anusual if no panel is nearby
            if (!panel)
                throw new mutall_error('No panel is found nearby');
            //
            //The paret of a panel is a page, which has other supporing panels,
            //known as siblings
            const siblings = panel.parent.panels;
            //
            //Collect all the entities associated with all the siblings
            const dbs = siblings.map(panel => panel.row_index_col.entity.dbase);
            //
            //Uniquefy the databases
            return new Set(dbs);
        }
        //In addition to explicitly excluded entities, exlude any other whose 
        // database is not amng those in the current page
        entity_is_excluded(entity) {
            //
            //Exlude the explicititly stated (via options) entities
            if (super.entity_is_excluded(entity))
                return true;
            //
            //If the we dont need to search across pages, then an entity outside
            //of the participants will be excluded
            //
            //Do we need to search across datases; the default is no
            const yes = this.search_option('cross_db') ?? false;
            //
            //If yes, then we should not exclude this entity, no matter where
            //it comes from
            if (yes)
                return false;
            //
            //We should not search across databases, so the entity's database
            // must be among the partcicipants
            const found = this.participants.has(entity.dbase);
            //
            //If found, we should not exclude the entity
            return found ? false : true;
        }
        //
        //An interaction network is terminated when we hit the target
        is_terminal(entity, path = []) {
            //
            //Rule I2': a path ends at the panel's own entity, or at one of the
            //other bases of the panel's from clause -- its identification
            //ancestry, joined for display (e.g., user and clinic for a patient) --
            //but only if that base is reached going down (by a pointer step) or
            //is where the path starts, i.e., the ticked entity itself. Why the
            //direction matters: reaching an ancestor going down, e.g., clinic <
            //user, relates the panel's rows through their identity (a clinic's
            //patients). Reaching it going up, e.g., doctor > user, only says
            //that the rows share that parent -- here a patient sharing the
            //doctor's user account, which can not happen, since a doctor is not
            //a patient -- so the path must continue to the panel's own entity
            //(doctor < visit > patient: the doctor's patients)
            const target = this.get_nearest_ventity(this)?.row_index_col.entity;
            if (target) {
                //
                //The panel's own entity always ends a path
                if (entity === target)
                    return true;
                //
                //An entity outside the panel's from clause never does
                if (!this.from.bases.includes(entity))
                    return false;
                //
                //An ancestor in the from clause ends a path only if reached
                //going down, or if the path starts there
                const last = path[path.length - 1];
                return last === undefined || last.dir === 'pointer';
            }
            //
            //Without a panel, fall back to any base of the join.
            //We are an the end of an interacton path if the given entity hits one of
            // the bases in a join. Get the join entoties
            const entities = this.from.bases;
            //
            //Test if any of the bases match the entity
            const ontarget = entities.some(base => base === entity);
            //
            return ontarget;
        }
        //
        //Select the best paths from the given lists
        select_best_paths(given) {
            //
            //0. Discard paths that merely meet at a shared parent, when there are
            //others. A path that goes up to a referenced row and back down to
            //another row that references it, e.g., doctor > user < patient, only
            //says that the two rows share that parent (here, one user account),
            //not that they are related -- a doctor is not a patient. A path that
            //meets at a shared child, e.g., doctor < visit > patient, says a
            //record links them. NB. A path ends where it hits any base of the
            //panel's from clause, which includes entities joined only for
            //display, e.g., user (for the patient's name); a path that ends by
            //going up into such an entity turns there too, since the panel's
            //entity is joined below it
            const paths = this.drop_shared_parent_paths(given);
            //
            //Apply length, relevance, population tests to each path
            const tests = paths.map(path => this.test_path(path, paths));
            //
            //Define a function for summing up scores
            const sum = (scores) => {
                //
                //Collect all the scores
                const allvalues = Object.values(scores);
                //
                //Remve undefined
                const values = allvalues.filter(x => x !== undefined);
                //
                //Get the sum of the numbers
                return values.reduce((a, b) => a + b, 0);
            };
            //
            //Sum up all the test scores for each path
            const results = tests.map(([path, scores]) => [path, sum(scores)]);
            //
            //Collect the marks of all the paths
            const scores = results.map(([path, mark]) => mark);
            //
            //Get the maximum score
            const min = Math.max(...scores);
            //
            //Select all the paths that have this length
            const choices = results.filter(([path, mark]) => mark === min);
            //
            //The best paths so far
            const bests = choices.map(([path, _]) => path);
            //
            //All the chosen paths are joined together (inner joins), so a row is
            //related only if it is linked by every one of them. When paths tie,
            //joining them all can lose rows whose optional links are empty --
            //e.g., a patient whose invoice has no clinic would relate to no
            //clinic, although the patient's user is registered at one. So break
            //ties in favour of the firmest paths, i.e., those with the fewest
            //optional (nullable) links
            if (bests.length < 2)
                return bests;
            //
            //The number of optional links in a path, e.g., 1 for
            //clinic < invoice > patient, since invoice.clinic is nullable
            const optional = (p) => p.filter(s => s.foreign.is_nullable === 'YES').length;
            //
            //The fewest optional links of any path
            const fewest = Math.min(...bests.map(optional));
            //
            //Return the choices as the best paths
            return bests.filter(p => optional(p) === fewest);
        }
        //
        //Rule I3' (most specific meeting point). Keep only the paths whose
        //weakest turn is the most specific. A turn is a has-a step (up to a
        //referenced row) followed by a pointer step (down to another row that
        //references it): the two rows meet at that parent. Meeting at a
        //specific record, e.g., a visit (doctor's prescription and a finding of
        //the same visit), relates them; meeting at a broad one, e.g., the
        //clinic, relates almost everything. The specificity of a meeting point
        //is the dependency level of its entity (clinic 0, user 1, patient 2,
        //visit 4, ...); a path is as specific as its shallowest turn, and a
        //path without turns, e.g., doctor < visit > patient, is the most specific
        drop_shared_parent_paths(paths) {
            //
            //Nothing to choose between
            if (paths.length < 2)
                return paths;
            //
            //The specificity of a path: the dependency level of its shallowest
            //turn, or Infinity if it has no turn. For example, for
            //medicine > clinic < user < patient < visit < finding the turn is at
            //clinic (level 0), while medicine < dose > prescription > visit <
            //finding turns at visit (level 4), so the second path is preferred
            const specificity = (p) => {
                //
                //The levels of the path's turns
                const levels = p
                    .filter((s, i) => s.dir === 'hasa' && p[i + 1]?.dir === 'pointer')
                    .map(s => this.dependency_level(s.away));
                //
                //A path without turns is the most specific
                return levels.length === 0 ? Infinity : Math.min(...levels);
            };
            //
            //Keep the most specific paths
            const best = Math.max(...paths.map(specificity));
            return paths.filter(p => specificity(p) === best);
        }
        //
        //The dependency levels already worked out, by entity
        levels = new Map();
        //
        //The dependency level of an entity: 0 if it has no foreign keys (to other
        //entities); otherwise one more than the highest level of the entities
        //it references, e.g., clinic 0, user 1, patient 2, appointment 3,
        //visit 4. Why levels: they measure how specific a record is -- a visit
        //is one event, a clinic the whole context. Cycles are ignored
        dependency_level(e, visiting = new Set()) {
            //
            //Use the level already worked out, if any
            const known = this.levels.get(e);
            if (known !== undefined)
                return known;
            //
            //An entity being visited closes a cycle; ignore that link
            if (visiting.has(e))
                return 0;
            visiting.add(e);
            //
            //One more than the highest level of the referenced entities
            let level = 0;
            for (const col of Object.values(e.columns)) {
                //
                //Only foreign keys to other entities count
                if (!(col instanceof foreign) || col.is_hierarchical())
                    continue;
                //
                //Get the referenced entity; skip a reference that can not be
                //resolved, e.g., to a database that is not open
                let ref;
                try {
                    ref = col.get_ref_entity();
                }
                catch {
                    continue;
                }
                level = Math.max(level, this.dependency_level(ref, visiting) + 1);
            }
            //
            //Remember the level and return it
            visiting.delete(e);
            this.levels.set(e, level);
            return level;
        }
        //
        //Apply length, relevance, population tests to each path
        test_path(path, paths) {
            //
            const scores = {
                //
                //Get the length score
                length: this.get_length_score(path, paths),
                //
                //Get a score that shows how irrelevant a path is
                irrelevance: this.get_irrelevance_score(path, paths),
                //
                //Get the score that shows that well a path is populated
                population: this.get_population_score(path, paths),
                //
                //A measure of what contribution a path makes to a desired outcome
                contribution: this.get_contribution_score(path, paths)
            };
            //Retirn the result
            return [path, scores];
        }
        //
        //Retuns the length score of a path clculated is 1-l/L where l is the
        //legth of the path and L the total lenght f all the paths. The less the
        //better
        get_length_score(path, paths) {
            //
            //Get the length oof all the paths
            const lengths = paths.map(path => path.length);
            //
            //Sum the lengths
            const L = Math.max(...lengths);
            //
            //The smaller the length, the higher he score
            return 1 - path.length / L;
        }
        //
        //Reurns a score that shows how irrelevant a path is. A path is irrelevant
        //if it contains an rferemes an entity that is not in the current page
        get_irrelevance_score(path, paths) {
            //
            //Get the nearest panel. 
            const panel = this.get_nearest_ventity(this);
            //
            //There must e a panel around
            if (!panel)
                throw new mutall_error(`No panel found nearby`);
            //
            //Get the panels pahge, then siblings
            const siblings = panel.parent.panels;
            //
            //Count the number of irrelevant steps in the comparative paths
            const P = this.count_irrelevant_steps(paths, siblings);
            //
            //Conud the number of irrelevant steps in the given path
            const p = this.count_irrelevant_steps([path], siblings);
            //
            //If P is 0, then the test is not defined
            if (P === 0)
                return undefined;
            //
            //The more irrerevant a path is the worse the score, .e, the smaller
            //the p, the better the score
            return 1 - p / P;
        }
        //
        //Return the number of irrelevant steps in a path. A path is irrelevant
        //if it is away entity is not among the current pages's panels 
        count_irrelevant_steps(paths, panels) {
            //
            //Get the entities in the panels; they are the revelant ones
            const relevants = panels.map(panel => panel.row_index_col.entity);
            //
            //Start counting the irrelavents
            let count = 0;
            //
            //Any entity in a step that is not associated with a panel irrelevant
            for (const path of paths) {
                for (const step of path) {
                    if (!relevants.includes(step.away))
                        count++;
                }
            }
            //
            //Return the count
            return count;
        }
        //
        //Return the number of empty steps in a path. A step is empty
        //if it is away entity is has no data 
        count_empty_steps(paths, panels) {
            //
            //Get the entities in the panels; they are the revelant ones
            const relevants = panels.map(panel => panel.row_index_col.entity);
            //
            //Start counting the irrelavents
            let count = 0;
            //
            //Any entity in a step that is has no data is empty
            for (const path of paths) {
                for (const step of path) {
                    if (step.away.rows === 0)
                        count++;
                }
            }
            //
            //Return the count
            return count;
        }
        //Returns the score that shows that well a path is populated. The more the 
        //better. We calculate this score by fnd out the proptin of 0 records
        //tat the current path contributes. The more the lower the score
        get_population_score(path, paths) {
            //
            //Get the nearest panel. 
            const panel = this.get_nearest_ventity(this);
            //
            //There must e a panel around
            if (!panel)
                throw new mutall_error(`No panel found nearby`);
            //
            //Get the panels pahge, then siblings
            const siblings = panel.parent.panels;
            //
            //Count the number of empty steps in the comparative paths. An
            //empty step has 0 way records
            const P = this.count_empty_steps(paths, siblings);
            //
            //Count the number of empty steps in the given path
            const p = this.count_empty_steps([path], siblings);
            //
            //If P is 0, then the test is not defined
            if (P === 0)
                return undefined;
            //
            //The more irrerevant a path is the worse the score, .e, the smaller
            //the p, the better the score
            return 1 - p / P;
        }
        //    
        //A measure of what controbution a path makes to a desired outcome. The outcome
        //is a set of entities that are included in  path
        get_contribution_score(path, paths) {
            //
            //Get the desired outcomes. 
            const outcomes = this.search_option('include');
            //
            //The test is invalid if there are no outcomes, i.e., entities that
            //should be included in a path
            if (!outcomes)
                return undefined;
            //
            //Count the number of contributions in the comparative paths. A
            //contriution occurs if the away entity of a step is in a desired
            // list
            const P = this.count_contribution_steps(paths, outcomes);
            //
            //Count the number of empty steps in the given path
            const p = this.count_contribution_steps([path], outcomes);
            //
            //If P is 0, then the test is not defined
            if (P === 0)
                return undefined;
            //
            //The more the contribution the hiher th score
            return p / P;
        }
        //Count the number of contributions in the comparative paths. A
        //contriution occurs if the away entity of a step is in a desired
        //list
        count_contribution_steps(paths, includes) {
            //
            //Start counting the irrelavents
            let count = 0;
            //
            //Any entity in a step that is has no data is empty
            for (const path of paths) {
                for (const step of path) {
                    if (includes.includes(step.away.name))
                        count++;
                }
            }
            //
            //Return the count
            return count;
        }
    }
    sql_1.interaction = interaction;
    //
    //Modelling the 'from' clause of an sql statement
    class from extends clause {
        join_inputs;
        //
        //The ready joins of this from clause compiled from join inputs
        joins;
        //
        //The networks that were used for fomulating this From clause. These are kept 
        // for debugging purposes
        networks = [];
        //
        constructor(
        //
        //The list of join inputs that make up this clause
        join_inputs, 
        // 
        parent, options) {
            super(parent, options);
            this.join_inputs = join_inputs;
        }
        //
        //Bases are the entities that make up the joins of this clause
        get bases() {
            return this.joins.map(join => join.base);
        }
        //
        //Initialize the joins of this clause. If this method is not called as soon
        //as a From clause is created, the any reference to from.joins! will fail
        async init() {
            //
            this.joins = await this.get_joins();
        }
        //
        //Convert the 'from' join interfaces to join class objects 
        async get_joins() {
            //
            //Start with an empty list of joins
            const result = [];
            //
            //Define a join to add to the list
            let Join;
            //
            //Loop through all the joint, compile them to joins and  collect them
            for (const input of this.join_inputs) {
                //
                //If the input is ready then it is a join
                if (input instanceof join)
                    Join = input;
                //
                //..otherwise compile the joint into a join
                else {
                    //
                    //Destructure input joint, the static join
                    const [base, ...links] = input;
                    //
                    //Create a user defined join instance from he joint data
                    Join = new join(base, links, this.parent);
                    //
                    //Initialize the join
                    await Join.init();
                }
                //
                //Collect this join
                result.push(Join);
            }
            //
            //Return the result
            return result;
        }
        ///
        //Mutatively add the steps of the given `network` to this FROM clause.
        //Each network consists of one or more paths, and each path consists of 
        // sequential steps.
        async add_network(network) {
            //
            //Keep a reference to the network for debugging or introspection.
            this.networks.push(network);
            //
            //Iterate over each path in the network...
            for (const path of network.paths) {
                //
                //...and add each step in the path to this FROM clause.
                for (const step of path) {
                    await this.add_step(step);
                }
            }
        }
        //
        //Adding a foreign key step to the From clause may end up:-
        //- doing nothing, if the foreign key is found in one of the joins
        //- adding a new join if the step's complimentary entity does not exist in the
        //  list of joins of this From clause
        //- expanding the most recent join's conditions 
        async add_step(step) {
            //
            //Do nothing if the foreign key of the step exist in this from clause
            if (this.condition_exist(step))
                return;
            //
            //If the home entity of the step already exists in the joins of the 
            // this From clause and its away does not then create a new join with 
            // away as the base and the step as the only condition
            if (this.base_exist(step.home) && !this.base_exist(step.away))
                return await this.expand_joins(step.away, step.foreign);
            //
            //If the away entity of he step already exists in the joins of the 
            // this From clause and its home does not then create a new join with 
            // home as the base and the step as the only condition
            if (!this.base_exist(step.home) && this.base_exist(step.away))
                return await this.expand_joins(step.home, step.foreign);
            //
            //If both the home and away entities exist in this From clause 
            // then expand the conditions of the most recent join
            if (this.base_exist(step.home) && this.base_exist(step.away))
                return this.expand_join_conditions(step);
            //
            //At this point neither the home nor the away entities are found in
            // this From clause. The step cannot be added to the join
            throw new mutall_error(`This step '${step.foreign}' cannot be added to this from clause '${this}'`);
        }
        //
        //Tests if the given step exists in the conditions of this From clause
        condition_exist(step) {
            //
            //Tests if the given foreign key field exist in a join
            const link_exists = (join, link) => {
                //
                //Find the foreign key in the conditions of the given join
                const condition = join.condition_foreigns.find(condition => link === condition);
                //
                //The link exists in the given join if there is a condition that 
                // matches it
                return condition !== undefined;
            };
            //
            //Find out if the foreign key of the step exists in any of the joins of 
            // this From clause
            const join = this.joins.find(join => link_exists(join, step.foreign));
            //
            //The step exists in this From clause if there is a join that contains it
            return join !== undefined;
        }
        //
        //Tests if the given entity exists in the joins of this from clause. Aliasing
        // is not supported in this version
        base_exist(given) {
            //
            //Find the given base in the list of this From clause's joins. Remember
            //to initialize this From clause
            const join = this.joins.find(join => given === join.base);
            //
            //If there is a join whose base matches the given one then the base
            //exist
            return join !== undefined;
        }
        //
        //Use the given step to expand the joins of this from clause
        async expand_joins(base, condition) {
            //
            //Use the given base entity and the only condition to create a new join
            const Join = new join(base, [condition], this.parent);
            //
            await Join.init();
            //
            //Add the join to this From clause. Ensure from.init() is called to 
            //ensure joins are initialized 
            this.joins.push(Join);
        }
        //
        //Use the given step to expand the conditions of the most recent join since
        //both the home of the  step and its home entities are already found in the 
        // joins of this From clause
        expand_join_conditions(step) {
            //
            //Get the position of the step's home entity in this From clause's joins
            const home = this.joins.findIndex(join => join.base === step.home);
            //
            //The base must be present
            if (home === -1)
                throw new mutall_error(`The base of of step ${step.foreign} is not found`);
            //
            //Get the position of the step's home entity in this From clause's joins
            const away = this.joins.findIndex(join => join.base === step.away);
            //
            //Pick the most recent join
            const join = this.joins[Math.max(home, away)];
            //
            //Expand the join's conditions with the steps foreign key field
            join.condition_foreigns.push(step.foreign);
        }
        //
        //The following example is a string version of the form clause:-
        // stream 
        //      inner join 
        // class on stream.class=class.class
        //      inner join
        //  school on class.school = school.school
        //The general form is:-
        //
        // $join1 inner join $join2, ... inner join joinN
        // 
        // where joini is the string version of the i'ith join clause
        toString() {
            //
            //Collect all the join clauses. Ensurethe From clause is initialized 
            const joins = this.joins.map(join => join.toString());
            //
            //Verify that the join is not empty
            if (joins.length === 0)
                throw new mutall_error(`An empty join is invalid`);
            //
            //Return the joins as a tab/new line seperated string
            return joins.join('\t\n');
        }
    }
    sql_1.from = from;
    //
    // The Identifier class extends a Network composed of Steps, where each Step 
    // represents a directed foreign key field. It constrains traversal to only 
    // those Steps necessary to identify entities in a relational model. Traversal 
    // ends when the final entity in the path lacks any foreign key identifier fields.
    class identifier extends network {
        //
        constructor(source, parent, options) {
            super(source, parent, options);
        }
        //
        //An idetifier path ends when the current entity does not have any more
        // foreign key fields that are identifiers
        is_terminal(current) {
            //
            //Get the entity steps
            const steps = this.get_entity_steps(current);
            //
            //Terminate the id search if there are no more identfier foriegn keys
            return (steps.length === 0);
        }
        //
        //The hasa steps comprise of only foreign keys used as an identifiers
        get_hasa_steps(given) {
            //
            //Get all the hasa steps
            const steps = super.get_hasa_steps(given);
            //
            //Only identifiers are considered
            const result = steps.filter(step => step.foreign.is_id());
            //
            return result;
        }
        //
        //An Identifier path has no pointer steps
        get_pointer_steps(entity) { return []; }
    }
    sql_1.identifier = identifier;
    //
    //A condition clause comprising of a column and a value
    class condition extends clause {
        col;
        values;
        //
        constructor(col, values) {
            super();
            this.col = col;
            this.values = values;
        }
        //
        //Converting a condition to a string, e.g., student.name in ['a', 'b', etc]
        toString() {
            //
            //Convert the column to a string
            const col = this.col.toString();
            //
            //Convet the basic values to a comma separated string
            const values = this.values.map(value => `'${String(value)}'`).join(', ');
            //
            //Remember to quote the value, just in case. Do a better job of stringifying
            //a basic value
            return `${col} in (${values})`;
        }
    }
    sql_1.condition = condition;
    //
    //A review (as opposed to a create ) field. Such a field is encountered 
    //in an sql statement. The review field is encountered in a panel. In future
    //these 2 fields will be merged, but for now, this is the review field
    class sql_field extends view {
        name;
        //
        //The name of a field compries of an expression and an optinal
        //alias
        constructor(parent, name, options) {
            super(parent, options);
            this.name = name;
        }
        //
        //Returns a fully qualified sql compliant field list clause
        get clause() {
            //
            //The value must be defined by now
            if (!this.name)
                throw new mutall_error(`The value of this field is undefined`);
            //
            //Destructure the full field name
            const [exp, alias] = this.name;
            //
            //Define the alias if it is present
            const as = alias ? `as \`${alias}\`` : '';
            //
            //Return the expression and its alias as          
            return `${exp} ${as}`;
        }
        //
        //Returns the alias of a field; it may be undefined
        get alias() {
            //
            //The value must be defined by now
            if (!this.name)
                throw new mutall_error(`The value of this field is undefined`);
            //
            //Destructure the full field name
            const [exp, alias] = this.name;
            //
            //Return the alias
            return alias;
        }
        //
        //Returns the expression of a field
        get exp() {
            //
            //The value must be defined by now
            if (!this.name)
                throw new mutall_error(`The value of this field is undefined`);
            //
            //Destructure the full field name
            const [exp, alias] = this.name;
            //
            //Return the alias
            return exp;
        }
        //
        //Returns the ordinal psoition of an sql field. This needs to be thought
        //about a little bit more as we need to consuider the colmn metadata
        //associate with the field. For now set it to 0 to satisfy the sql_field
        //interface
        get ordinal_position() { return 0; }
    }
    sql_1.sql_field = sql_field;
    //
    class friend extends view {
        entity;
        //
        //The pparent of a frind is a review sql 
        //
        constructor(entity, parent, options) {
            super(parent, options);
            this.entity = entity;
        }
        //The expression of a friend
        get exp() {
            //
            //Collect all the identification columns from foreign keys
            const ids = this.parent.id_attributes;
            //
            //Get the cnames
            const cnames = ids.map(col => col.toString()).join(', ');
            //
            //Define the field expression
            const exp = `concat_ws('/', ${cnames})`;
            //
            return exp;
        }
        //
        //The alias of a frield is dreived from the entity
        get alias() {
            //
            //Get the entity name associated with this panel
            const ename = this.entity.name;
            //
            //Define the field's alias
            const alias = `${ename}_friend`;
            //
            return alias;
        }
        //
        //The ordinal position of a field is 0
        get ordinal_position() { return 0; }
    }
    sql_1.friend = friend;
    //
})(sql || (sql = {}));
