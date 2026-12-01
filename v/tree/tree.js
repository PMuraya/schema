//
// Import necessary types and classes from the schema module
import { mutall_error, view, selector, dialog, quiz } from "../../../schema/v/code/schema.js";
//
// Import zone-related classes for data handling and UI components
import { panel, margins } from "../../../schema/v/zone/zone.js";
//
//An editor is a popup window that houses a panel to support data entry. This 
// particular version is designed specfically to support the Tracker project. 
// The output is arn array  of child nodes 
export class editor extends quiz {
    operation;
    //
    //Panel for editing node contents will be constructed when the editor is 
    // created
    panel;
    //
    constructor(
    //
    //The node operation being executed, insert or update
    operation) {
        //The portal is a dialog box named editor
        const portal = new dialog('editor', operation.ref.tree);
        super(portal, operation);
        this.operation = operation;
    }
    //
    //Collect the created or edited child nodes
    async get_result() {
        //
        //Delegate this method to the current upsert operation
        return this.operation.get_new_nodes(this.panel);
    }
    // 
    //During the check input method ensure that all data are written to the database
    async check() {
        //
        //Look for unfinished save. If any, complete it
        return this.operation.finish_editing();
    }
    //
    //Paint the editor with panel details
    async paint() {
        //
        //Update the anchoring position of this editor
        await super.paint();
        //
        //Clear the painting area
        this.elements.paint.innerHTML = '';
        //
        //Define options for editor panel
        const options = {};
        //
        //Do not show sorter and parent fields of the editor
        //
        //Hide the 'parent' and sorter tick marks
        const topt1 = ['parent', { hidden: true }];
        const topt2 = ['sorter', { hidden: true }];
        const topt3 = ['modified_date', { hidden: true }];
        //
        //Options for hidding certain column names
        options.ticks = [topt1, topt2, topt3];
        //
        //Add option for opening the panel in edit mode, if the operation is update
        if (this.operation instanceof update)
            options.mode = 'edit';
        //
        //If in insert mode, reset the parent and sorter nodes' ios after reviewing
        //the panel, so that new entries can be parented correctly and the new sorter
        // updated
        const operation = this.operation;
        if (operation instanceof insert)
            options.on_after_review = async () => await operation.on_after_review(this.panel);
        //
        //Let the tree check or modify the labels of every record before it is written
        options.on_before_write = async (labels) => await operation.tree.on_before_write(labels);
        //
        //The sql that runs to populate the editor panel. For inserts, we only display
        // newly added records; for update we show only the referenced record
        const sql = this.operation.sql;
        //
        //In the operation driver sql, define the row indexing column
        const row_index = this.operation.row_index;
        //
        //Set the editor panel; the row index for the panel comes  from the driver tree 
        this.panel = new panel(row_index, sql, this.elements.paint, this, options);
        //
        //Drop the creator margin if the operation is update
        if (this.operation instanceof update)
            this.panel.organizer.plan.pop();
        //
        //Paint the editor panel. In insert mode, the after-review option sets the
        // creator's parent, sorter and modified date, here and after every save
        await this.panel.review();
        //
        //Open the editor next to the node being edited, now that it has its size,
        // e.g., under "mytest" when updating it, or under the parent when
        // inserting its children
        tree.place_near(this.portal.anchor, this.operation.ref);
    }
}
//
// A tree view embodies the complete set of root node and all her ancestors
export class tree extends view {
    //
    // The driver keeps track of the root node
    root = new root(this);
    //
    //Track the primary keys of the nodes to be opened as the tree is being built; 
    open_children;
    //
    //Track the primary key of the node to be selected after the tree is built
    init_selection;
    //
    //Track the current selected tree node
    node;
    //
    //Show primary key ids of the child nodes. This is set by clicking on some
    // button and is important for debuddging seesions. Every node carries its id
    // span; showing or hiding them is a matter of styling the tree's anchor, so
    // no rebuilding is needed
    get show_ids() {
        return this.root.details.classList.contains('show_ids');
    }
    set show_ids(show) {
        this.root.details.classList.toggle('show_ids', show);
    }
    //
    //Update the given nodes from fresh values, e.g., after a crud operation
    // changes their summaries (child counts, statuses, etc.). By default there is
    // nothing to do; the sql tree refetches the values
    async update_nodes(nodes) {
        //
        //Mark the argument as deliberately unused
        void nodes;
    }
    //
    //Returns true if the given node may be selected now. A tree may refuse,
    // e.g., the assignment tree refuses while the selected node has unsaved
    // changes that cannot be saved. By default, any node may be selected
    async may_select(next) {
        //
        //Mark the argument as deliberately unused
        void next;
        return true;
    }
    //
    // Constructor passes to parent view
    constructor(
    //
    parent, options) {
        //
        // Call parent constructor
        super(parent, options);
    }
    //
    //Override the search_option to apply to tree options
    search_option(key) {
        //
        return super.search_option(key);
    }
    //
    //The available crud operations are...
    get_crud_operations(ref) {
        //
        const operations = [];
        //
        // ...demoting this child to become the last child of the adjacent sibling
        // before this one, if there is such a sibling
        if (ref.previous_sibling)
            operations.push({ name: 'Demote Node', value: new demote(ref) });
        //
        //...promoting this node from the curent parent to the grand parent, if
        // the current parent is not the root
        if (ref.parent_node instanceof child)
            operations.push({ name: 'Promote Node', value: new promote(ref) });
        //
        operations.push(
        //
        //...console logging the current node for debugging purposes.
        { name: 'Inspect Node', value: new inspect(ref) }, 
        //
        //...refreshing the driver and end up selection this node.
        { name: 'Refresh Node', value: new refresh(ref) });
        //
        return operations;
    }
    //
    // Review driver nodes (roots)
    async review() {
        //
        //Clear the tree -- incase this is a refresh
        this.clear();
        //
        // Create root nodes
        this.root.children = await this.root.get_children();
    }
    //
    //Rebuild this tree from the database, keeping the open nodes open and the
    // selected node selected, e.g., after the tracker's Mark as Visited, so that
    // the new-item counts are recalculated without losing the user's place.
    // (Refreshing a node, by contrast, opens only that node's ancestors)
    async reload() {
        //
        //Remember how the tree is set up for building, so that it can be
        // restored afterwards, e.g., for a later Refresh Node
        const open_before = this.open_children;
        const selection_before = this.init_selection;
        //
        //Ask the rebuilding to open the nodes that are open now, e.g., [786, 790],
        // and to select the node that is selected now, if any
        this.open_children = tree.open_ids(this.root);
        this.init_selection = this.node?.id;
        //
        //Rebuild the tree, restoring the set-up whatever happens
        try {
            await this.review();
        }
        finally {
            this.open_children = open_before;
            this.init_selection = selection_before;
        }
    }
    //
    //Place a popup (the editor or the menu) next to the given node: just below
    // the node's row, or just above it when there is no room below, with its
    // left edge at the node's name, e.g., under "mytest". It is kept within the
    // window, at least 8px from its edges. Why: the popups otherwise opened at
    // the top left corner of the page, away from the node being worked on
    static place_near(popup, node) {
        //
        //The gap between the popup and the row, and the least distance from the
        // window's edges, in pixels
        const gap = 4;
        const edge = 8;
        //
        //Where the node's row and name are in the window
        const row = node.summary.getBoundingClientRect();
        const name = node.text_span.getBoundingClientRect();
        //
        //Find where the popup lands at left and top 0, and its size. Why: its
        // left and top are measured from its positioned parent, wherever that
        // is, e.g., the body, so a place in the window is converted through this
        // origin
        popup.style.left = '0px';
        popup.style.top = '0px';
        const origin = popup.getBoundingClientRect();
        //
        //The window's width and height, without a scroll bar
        const view_width = popup.ownerDocument.documentElement.clientWidth;
        const view_height = popup.ownerDocument.documentElement.clientHeight;
        //
        //Below the row, or above it if it does not fit below but does above
        let top = row.bottom + gap;
        const above = row.top - gap - origin.height;
        if (top + origin.height > view_height - edge && above >= edge)
            top = above;
        //
        //Keep it within the window, as far as it fits, e.g., a popup taller than
        // the window starts at its top
        top = Math.max(edge, Math.min(top, view_height - edge - origin.height));
        //
        //Start at the node's name, moved left if it would run off the right side
        const left = Math.max(edge, Math.min(name.left, view_width - edge - origin.width));
        //
        //Move the popup there, through the origin
        popup.style.left = `${left - origin.left}px`;
        popup.style.top = `${top - origin.top}px`;
    }
    //
    //The ids of the open nodes below the given node, at any depth, e.g., [786,
    // 790] when Joe (786) and his "Tracker of Our Assignments" (790) are open. A
    // node counts only if its children were loaded (i.e., it is visited) and it
    // is expanded; the children of a closed node are skipped, as they will not
    // be shown
    static open_ids(node) {
        //
        //The ids collected so far
        const ids = [];
        //
        //Take each open child, then the open nodes below it
        for (const child of node.children ?? []) {
            //
            //Skip a closed child, and so all below it
            if (!child.details.open)
                continue;
            //
            //Take the child and the open nodes below it
            ids.push(child.id);
            ids.push(...tree.open_ids(child));
        }
        return ids;
    }
    //
    //Clear this tree by emptying teh root node
    clear() {
        this.root.details.innerHTML = '';
    }
    //
    //Follow up on the nodes that an update or insert operation has just written
    // to the database. By default there is nothing to do; a tree overrides this
    // for its own needs, e.g., the assignment tree records a visit to each node
    async on_after_upsert(nodes) {
        //
        //Mark the argument as deliberately unused
        void nodes;
    }
    //
    //Check or modify the labels of a node record that is about to be written to
    // the database by an editor or list view panel. By default there is nothing
    // to do; the sql tree checks for duplicate names
    async on_before_write(labels) {
        //
        //Mark the argument as deliberately unused
        void labels;
    }
    //
    //Follow up on any successful writing of nodes by a tree operation, i.e.,
    // an insert, an update or a reparenting (move, promote, demote). By default
    // there is nothing to do; a tree overrides this for its own needs, e.g., the
    // tracker tells the other users that the assignments have changed
    async on_after_write() { }
}
//
// A tree view that is driven by data coming from an sql database
export class tree_sql extends tree {
    dbname;
    ename;
    sql;
    row_index;
    parent_row_index;
    sorter;
    //
    constructor(
    //
    //The database  that contains the table we are building the tree from
    dbname, 
    //
    //The name of the entity that the tree is built from
    ename, 
    //
    //The sql statement, built around ename, from which nodes of a parent are
    // drived. It must be known at construction time. Typeically this is read 
    //from some file
    sql, 
    //
    //The column to be used as the row index. If undefined, use the first 
    //column of the sql 
    row_index, 
    //
    //Name of the parent row index column in the sql. 
    parent_row_index, 
    //
    //Name of the sortinng column
    sorter, 
    //
    //Link to the view hierarchy
    parent, 
    //
    //Options mainly used for controlling the zone-based editor menu
    options) {
        //
        // Call parent constructor
        super(parent, options);
        this.dbname = dbname;
        this.ename = ename;
        this.sql = sql;
        this.row_index = row_index;
        this.parent_row_index = parent_row_index;
        this.sorter = sorter;
    }
    //
    //The list available crud operations includes...
    get_crud_operations(ref) {
        //
        return [
            //...inserting one or more nodes as siblings of this referencve child node
            { name: 'Insert Siblings', value: new insert_siblings(ref) },
            //
            //...inserting one or more nodes as children of this referencve child node
            { name: 'Insert Children', value: new insert_children(ref) },
            //
            //...updatingg the database record behind this child node
            { name: 'Update Node', value: new update(ref) },
            //
            //Add those operations that are not specific to the sql driver
            ...super.get_crud_operations(ref)
        ];
    }
    //
    //Rebuild this tree and end up by selection the identified node
    async refresh(id) {
        //
        //Track the primary key of the node to select after the tree is built
        this.init_selection = id;
        //
        //For the sql driver, the id is expected to be a primary key number
        const id2 = parseInt(String(id));
        //
        //Get the ancestors of the identified node. They will be opended when we 
        // rebuild the nodes
        this.open_children = await this.get_ancestors(id2);
        //
        //Review the driver, thus rebuilding the tree
        await this.review();
    }
    //
    //Retrieve the primary keys of teh ancestor of the given node (primary key)
    async get_ancestors(id) {
        //
        //Get the entity name that drives this tree
        const ename = this.ename;
        //
        //Formulate the recursive sql to retrieve ancestors
        const sql = `
            with
                recursive ancestor as (
                    #
                    #Start with the known node
                    select 
                        ${ename}.${ename}, ${ename}.parent 
                    from 
                        ${ename} 
                    where ${ename}.${ename} = ${id}
                    #
                    # Add the ancestors of the known node
                    union all
                    #
                    # The ancestors
                    select 
                        ${ename}.${ename}, ${ename}.parent 
                    from 
                        ${ename}
                        inner join ancestor on ancestor.parent = ${ename}.${ename}
                )
                select ${ename} as id from ancestor        

        `;
        //Execute the sql
        const dbname = this.dbname;
        const result = await this.exec_php('database', [dbname], 'get_sql_data', [sql]);
        //
        //Extract the primary key basic values
        const values = result.map(value => value.id);
        //
        //Return the ancestors
        return values;
    }
    //
    //Before a node record is written, ensure that no other node of the same
    // parent has the same name. Otherwise the questionnaire, which identifies
    // a record by its name and parent, would quietly overwrite that sibling (for
    // a new record) or fail with a database error (for an update)
    async on_before_write(labels) {
        //
        //Get the value of the identified column of the driving entity, if it
        // is among the labels
        const value_of = (cname) => labels.find(([, ename, c]) => ename === this.ename && c === cname)?.[0];
        //
        //The name of the node being written; there is nothing to check without it
        const name = value_of('name');
        if (name === undefined || name === null)
            return;
        //
        //The parent of the node; null for root nodes
        const parent = value_of(this.parent_row_index);
        //
        //The primary key of the node; null for a new one
        const pk = value_of(this.ename);
        //
        //Write a basic value as an sql literal
        const literal = (x) => x === undefined || x === null ? 'null' : `'${String(x).replace(/'/g, "''")}'`;
        //
        //Formulate the sql for counting the other nodes of the same parent that
        // have the same name
        const sql = `
            select
                count(*) as n
            from
                \`${this.ename}\`
            where
                name = ${literal(name)}
                and \`${this.parent_row_index}\` <=> ${literal(parent)}
                and \`${this.ename}\` <> ifnull(${literal(pk)}, -1)`;
        //
        //Execute the sql
        const result = await this.exec_php('database', [this.dbname], 'get_sql_data', [sql]);
        //
        //Stop the writing if such a sibling exists
        if (Number(result[0].n) > 0)
            throw new mutall_error(`There is already a node named '${name}' under this parent. Please use another name`);
    }
    //
    //Initialize this sql tree, thus setting the hierarchical entity
    async initialize() {
        //
        //Open the given database to verify that the driving entity exist
        const dbase = await this.open_dbase(this.dbname);
        //
        //Crashes if the named entity doee not exist
        dbase.get_entity(this.ename);
        //
        //Initialize the cpntext menu
        await super.initialize();
    }
    //
    // Get root values of this driver; those are cases where the parent is 
    // null
    async get_root_values() {
        //
        //Call the get children method without the id
        return await this.get_children_values(undefined);
    }
    //
    // Returns all the node values that have the given id as the parent
    async get_children_values(id) {
        //
        // Build SQL query by replacing teh :parent and :intern parameters with
        // the actual data
        // subquery 
        const sql = this.get_conditioned_sql(id);
        //
        //Get the default database name
        const dbase = this.get_dbase();
        //
        // Execute SQL via PHP to  get the node cvalues
        const result = await this.exec_php(
        //
        // The PHP class name
        'database', 
        //
        // Constructor arguments
        [dbase.name, false], 
        //
        // The method name
        'get_sql_data', 
        //
        // The method arguments
        [sql]);
        //
        // Return array of node values
        return result;
    }
    //
    //Update the given nodes from their fresh values, fetched with one query
    async update_nodes(nodes) {
        //
        //Remove duplicates; discontinue if there is nothing to update
        const unique = [...new Set(nodes)];
        if (unique.length === 0)
            return;
        //
        //Fetch the fresh values of the nodes
        const sql = this.get_selection_sql(unique.map(node => node.id));
        const values = await this.exec_php('database', [this.dbname, false], 'get_sql_data', [sql]);
        //
        //Update each node whose value was found. (Ids may come back as strings)
        for (const node of unique) {
            //
            const value = values.find(value => Number(value.id) === node.id);
            //
            if (value)
                node.update(value);
        }
    }
}
//
// Node class represents a single item in the tree hierarchy. Node is a view which has
// no options as there is seldomly a need to customise nodes individually. We use
// the tree options to control its family of nodes
export class node extends view {
    tree;
    //
    // Array of child nodes (if any)
    children;
    //
    constructor(
    //
    // Tree is the source of data for this node's value
    tree) {
        //The parent of a node its its tree, and a node is not desogned to be 
        // customised individually
        super(tree);
        this.tree = tree;
        //
        // Get anchor option (or default to body)
        const anchor = this.search_option('anchor') ?? this.document.body;
        //
        // Ensure anchor is valid HTMLElement
        if (!(anchor instanceof HTMLElement))
            throw new mutall_error(`Anchor not HTML element`);
    }
    //
    //Returns the first child of this node
    get first_child() {
        return this.children[0];
    }
    //
    //Returns the last child of thios node
    get last_child() {
        return this.children[this.children.length - 1];
    }
    //
    //Override the search_option to apply to tree options
    search_option(key) {
        //
        return super.search_option(key);
    }
    //
    // Get the anchor element for tree
    get_tree_anchor() {
        //
        // Search anchor option
        const option = this.search_option('anchor');
        //
        // If option is HTMLElement, return it
        if (option instanceof HTMLElement)
            return option;
        //
        // If the anchor option is missing, return document body
        if (!option)
            return this.document.body;
        //
        // Option is CSS selector – find element
        const anchor = this.document.querySelector(option);
        //
        // Return anchor element
        return anchor;
    }
    //
    //Construct and return the children of this node
    async get_children() {
        //
        // Get child values from driver
        const values = await this.tree.get_children_values(this.id);
        //
        //Use the values to construct children 
        const children = values.map(value => this.tree.create_child(value, this));
        //
        //Initialize the children
        //
        //Open children that need to be opened
        for (const child of children)
            if (child.need_open()) {
                //
                //Populate the children
                await child.open();
                //
                //Expand the details element
                child.details.open = true;
            }
        //
        //Mark the current child
        children.forEach(child => child.mark_current());
        //
        //Return the children
        return children;
    }
}
//
//The root node is characterised by no parent and not being visible.
export class root extends node {
    //
    //The primary key of a root node is null
    get id() { return null; }
    ;
    //
    //The details element of the root is a plain html (not a details tag)
    details;
    //
    constructor(tree) {
        super(tree);
        //
        //Set the details tag to the anchor tag in the driver
        this.details = this.get_tree_anchor();
    }
}
//
//A child node is one which has a definite parent node
export class child extends node {
    value;
    parent_node;
    //
    // Unique identifier for the node, typically the primary key
    get id() { return this.value.id; }
    //
    // Display name for the node
    name;
    //
    //Child sorting order
    sorter;
    //
    //The details tag of a child node
    details;
    //
    // HTML summary element showing node header
    summary;
    //
    //The text span inside the summary ag. This is what we lick on to select a node
    text_span;
    //
    // Static reference to currently highlighted node
    static highlighted_node = null;
    //
    // Static reference to the node being dragged
    static dragged_node = null;
    //
    //The index of a node is its position in her siblings
    get index() {
        //
        //Get the position of this node in its siblings
        const p = this.siblings.indexOf(this);
        //
        //The node must be present in the siblings
        if (p === -1)
            throw new mutall_error('This node is not found among its siblings');
        //
        return p;
    }
    //
    //The time to support long press
    timer = [undefined];
    //
    //The context menu associated with this child node. It is created on context
    menu;
    //
    // Constructor initializes a new node
    constructor(
    //
    // The value, i.e., name and id(pk),  that defines this child node
    value, 
    //
    // The parent of a branch is a node, i.e., root or another child node
    parent_node) {
        //
        // Use the parent node's tree as parent in the view hierarchy
        super(parent_node.tree);
        this.value = value;
        this.parent_node = parent_node;
        //
        // Destructure the value to obtain its basic components
        const { name, sorter } = value;
        //
        // Save node properties, id and name
        this.name = name;
        this.sorter = sorter;
        //
        //Create the details tag, attached to the details html element of the parent node
        this.details = this.create_element('details', this.parent_node.details);
        //
        //Add the onhover event listener to the details element, without bubbling up
        this.details.onmouseenter = async (evt) => await this.onmouseenter(evt);
        //
        // Create summary element inside details
        this.summary = this.create_element('summary', this.details);
        //
        //Create the hambuger menu to support context menu
        this.create_element('span', this.summary, { textContent: '≡' })
            .onclick = async (evt) => await this.oncontextmenu(evt);
        //
        // Create span element with name text only
        this.text_span = this.create_element('span', this.summary, { className: 'name', textContent: `${name}` });
        //
        //Add the unique node's id; it shows only when the tree's show_ids is on
        this.create_element('span', this.summary, { className: 'id', textContent: `id=${this.id}` });
        //
        // Attach open event to details element
        this.details.onclick = (evt) => this.onclick('open', evt);
        //,
        // Attach select (highlight) event to the span
        this.text_span.onclick = (evt) => this.onclick('select', evt);
        //
        // Attach right-click event to the details tag
        this.details.oncontextmenu = async (evt) => await this.oncontextmenu(evt);
        //
        //Attach the long-click event to the text span element. This is conflicting
        //with teh drag and drop. Disable it for now in favor of drag and drop. 
        // Redesign a node to avoid this conflict
        //long_press(this.timer, this.text_span, ()=>this.oncontextmenu());
        //
        //Add drag/drop capability
        this.add_drag_drop();
        //
        //Based on the type of tree we are displaying complete the node
        this.decorate(value);
    }
    //
    //The elements that the tree added to this node's summary when completing it
    // (e.g., the child count, checkbox and newsflash of the assignment tree)
    decorations = [];
    //
    //Complete this node using the tree, after removing what an earlier completion
    // added, so that a node can be brought up to date without rebuilding it
    decorate(value) {
        //
        //Remove the earlier decorations
        this.decorations.forEach(element => element.remove());
        //
        //Note the summary elements before completing the node. (Array.from, as
        // an html collection is not iterable without the dom.iterable library)
        const before = new Set(Array.from(this.summary.children));
        //
        //Complete the node
        this.tree.complete_node(this, value);
        //
        //The new summary elements are the decorations
        this.decorations = Array.from(this.summary.children).filter(element => !before.has(element));
    }
    //
    //Bring this node up to date with the given (fresh) value
    update(value) {
        //
        //Save the value and its basic components
        this.value = value;
        this.name = value.name;
        this.sorter = value.sorter;
        this.text_span.textContent = value.name;
        //
        //Redo the decorations
        this.decorate(value);
    }
    //
    //This node and its ancestors, nearest first, up to (but excluding) the root.
    // These are the nodes whose summaries change when this one changes
    get lineage() {
        //
        const parent = this.parent_node;
        //
        return [this, ...(parent instanceof child ? parent.lineage : [])];
    }
    //
    //Utiloties for helping to position a child node relative to some reference 
    //
    //Returns the next sibling of this node; there may be none
    get next_sibling() {
        //
        return this.siblings[this.index + 1];
    }
    //
    //Retirns the previous sibling pf ths node; there may be none
    get previous_sibling() {
        return this.siblings[this.index - 1];
    }
    //
    //Refresh this node by rebuilding the entore tree and end up selecting this
    //node
    async refresh() {
        //
        //Refresh this node
        await this.tree.refresh(this.id);
    }
    //
    //Add drag and drop capability to the details tag of a child node
    add_drag_drop() {
        //
        //Let the text span be the draggable element
        const element = this.text_span;
        //
        // Add the drag-and-drop event listeners to the summary element
        element.draggable = true;
        //
        // Assign the drag start event handler
        element.ondragstart = (evt) => this.ondragstart(evt);
        //
        // Assign the drag over event handler
        element.ondragover = (evt) => this.ondragover(evt);
        //
        // Assign the drag enter event handler
        element.ondragenter = (evt) => this.ondragenter(evt);
        //
        // Assign the drag leave event handler
        element.ondragleave = (evt) => this.ondragleave(evt);
        //
        // Assign the drop event handler
        element.ondrop = (evt) => this.ondrop(evt);
    }
    //
    //Test if this node need to be opened or not, during the rebuiding of a
    // a tree
    need_open() {
        //
        //Use the driver to get the ids of nodes that need to be opened as a
        // tree is being built
        const ids = this.tree.open_children;
        //
        //If there are no nodes that need to be opends return false
        if (!ids)
            return false;
        //
        //Find out if the id of this node is among the ids of nodes to be opened
        const pos = ids.findIndex(id => id === this.id);
        //
        //If this node's id is among the list, then it needs to be opened
        const result = pos === -1 ? false : true;
        //
        //Return the result
        return result;
    }
    //
    //Mark this child node as current, if the driver suggests so
    mark_current() {
        //
        //If the driver has no selection then discontinue the this step
        if (!this.tree.init_selection)
            return;
        //
        //If the driver's selection does not matches the id of this then discontinue
        if (this.tree.init_selection !== this.id)
            return;
        //
        //Mark the this node as current
        this.select();
    }
    //
    //Tests whether this  child node descends from the given reference node
    descends_from(ref) {
        //
        //This node descends from the reference if they are the same
        if (this === ref)
            return true;
        //
        //Get the parent of this child
        const parent = this.parent_node;
        //
        //If the parent a root node, i.e., not a child node then this one 
        // is not a descendant a descendant of the reference
        if (!(parent instanceof child))
            return false;
        //
        //Repeat this test with the parent of this child and the same reference
        return parent.descends_from(ref);
    }
    //
    //The siblings of a node are the children of its parent
    get siblings() {
        //
        //The siblings of this node are the children of its parent, including self. 
        // The children must be available when this request is made
        return this.parent_node.children;
    }
    // Called when the drag operation starts.
    ondragstart(evt) {
        //
        // Record this node as the node currently being dragged.
        child.dragged_node = this;
        //
        // Store the node ID as drag data for compatibility with the
        // browser's drag-and-drop mechanism.
        evt.dataTransfer?.setData("text/plain", String(this.id));
        //
        // Indicate that the dragged node is intended to be moved.
        if (evt.dataTransfer)
            evt.dataTransfer.effectAllowed = "move";
        //
        // Provide visual feedback to identify the dragged node.
        this.summary.classList.add("dragging");
    }
    // Determines whether this node can accept the dragged node.
    is_valid_drop_target() {
        //
        // Retrieve the node currently being dragged.
        const dragged = child.dragged_node;
        //
        // Reject the drop if there is no dragged node or if this node
        // is a descendant of the dragged node.
        if (!dragged || this.descends_from(dragged))
            return false;
        //
        // The target is valid if neither rejection condition applies.
        return true;
    }
    //
    // Called repeatedly while a dragged node is over this node.
    ondragover(evt) {
        //
        // A valid target must cancel the default behavior to allow a drop.
        if (this.is_valid_drop_target()) {
            evt.preventDefault();
            //
            // Indicate that dropping here will move the dragged node.
            if (evt.dataTransfer)
                evt.dataTransfer.dropEffect = "move";
            //
            // Highlight this node as a potential drop target.
            this.summary.classList.add("drag-over");
        }
        else {
            //
            // Indicate that dropping here is not permitted.
            if (evt.dataTransfer)
                evt.dataTransfer.dropEffect = "none";
            //
            // Remove any stale target highlight.
            this.summary.classList.remove("drag-over");
        }
    }
    //
    // Called when a dragged node enters this node's area.
    ondragenter(evt) {
        //
        // Prevent the browser's default handling of the drag-enter event.
        evt.preventDefault();
        //
        // Highlight this node only if it can accept the dragged node.
        if (this.is_valid_drop_target())
            this.summary.classList.add("drag-over");
    }
    //
    // Called when a dragged node leaves this node's area.
    ondragleave(evt) {
        //
        // Remove the highlight indicating a potential drop target.
        this.summary.classList.remove("drag-over");
    }
    //
    // Called when a dragged node is dropped on this node.
    async ondrop(evt) {
        //
        // Prevent the browser from handling the dropped data by default.
        evt.preventDefault();
        //
        // Remove the highlight indicating a potential drop target.
        this.summary.classList.remove("drag-over");
        //
        // Retrieve the node being dragged.
        const dragged = child.dragged_node;
        //
        // Remove the visual indication that the node is being dragged.
        dragged?.summary.classList.remove("dragging");
        //
        // Reject invalid drops and drops without a dragged node.
        if (!dragged || !this.is_valid_drop_target()) {
            child.dragged_node = null;
            return;
        }
        //
        //Reject the drop if the tree does not allow the dragged node to be
        // selected now (the move ends with it selected)
        if (!await this.tree.may_select(dragged)) {
            child.dragged_node = null;
            return;
        }
        //
        // Execute the move directly; it is an internal operation rather
        // than a user-selectable menu command.
        try {
            //
            //Create the move operation
            const Move = new move(dragged, this);
            //
            //Now exceute the move; it initializes itself and updates the affected
            // nodes, so no refreshing is needed
            await Move.exec();
        }
        finally {
            //
            // Clear the reference whether the move succeeds or fails.
            child.dragged_node = null;
        }
    }
    //
    // Rebuild this node by clearing and remaking its children, e.g., after
    // children were added through some other view. Only nodes whose children
    // were loaded need this; the others load them when first opened
    async rebuild_children() {
        //
        //Discontinue if the children were never loaded
        if (!this.details.classList.contains('visited'))
            return;
        //
        // Remove the existing child detail elements
        Array.from(this.details.children)
            .filter(element => element.tagName === 'DETAILS')
            .forEach(element => element.remove());
        //
        // Fetch new children from driver and create new node instances. (The
        // node stays visited, so that opening it does not load them again)
        const children_values = await this.tree.get_children_values(this.id);
        this.children = children_values.map(value => this.tree.create_child(value, this));
        //
        //Mark the node as empty or not
        this.details.classList.toggle('empty', this.children.length === 0);
    }
    //
    // Show the context meny when you right-click onthe text_span tag that 
    // displays the node name
    async oncontextmenu(evt) {
        //
        //If this menu was called from an event listener...
        if (evt) {
            //
            //...then prevent browser default context menu.
            evt.preventDefault();
            //
            // Stop the event from bubbling up to parent elements. Not doig so
            // passes the click event to the details tag and opens it -- not a 
            //desired behaviour
            evt.stopPropagation();
        }
        //
        //Discontinue if the tree does not allow this node to be selected now
        if (!await this.tree.may_select(this))
            return;
        //
        // Highlight this node
        this.select();
        //
        //Set the context menu
        this.menu = new menu(this);
        //
        //Initialize the menu
        await this.menu.initialize();
        //
        //Select an operation to perform on this node. 
        const operation = await this.menu.administer();
        //
        //Discontinue if the user aborted the operation
        if (!operation)
            return;
        //
        //Execute the operation using this node as the reference
        await operation.exec();
    }
    //
    //The position of a child node is the top left corner of the text span tag which
    //displays the node's name
    get position() {
        //
        //Get teh size and location of the text span tag
        const rect = this.text_span.getBoundingClientRect();
        //
        //Extract teh x and y coordinated from the rectagle
        return { x: rect.x, y: rect.y };
    }
    //
    // Handle selecting/highlighting node
    select() {
        //
        //Set this node as teh selected one
        this.tree.node = this;
        //
        // Get anchor element of the tree
        const anchor = this.get_tree_anchor();
        //
        // Find all currently selected elements in teh tree
        const selected = anchor.querySelectorAll('.selected');
        //
        //The  element that handles the node select event is the text_span (unlike
        // the details element that handles the open event)
        const elem = this.text_span;
        //
        // Remove 'selected' class from all of them
        Array.from(selected).forEach(elem => elem.classList.remove('selected'));
        //
        // Add 'selected' class to this element
        elem.classList.add('selected');
    }
    //
    // Handle opening/expanding node
    async open() {
        //
        //The  element that handles the node opening event is the details (unlike
        // the text_span element that handles the select event)
        const elem = this.details;
        //
        // If already visited (i.e., children are loaded), stop
        if (elem.classList.contains('visited'))
            return;
        //
        // Mark as visited
        elem.classList.add("visited");
        //
        // Load children
        const children = await this.review_children();
        //
        // If no children found, mark this child as empty
        if (children.length === 0)
            elem.classList.add('empty');
    }
    //
    // Handle click operation to select or open a child node
    //Returns true if the operation was done; false if the tree refused the
    // selection
    async onclick(operation, evt) {
        //
        // Switch to the correct operation based on operation type
        switch (operation) {
            //
            // Handle open operation
            case 'open':
                //
                // Expand the node to see her children
                this.open();
                return true;
            //
            // Handle select operation
            case 'select':
                //
                // Stop bubbling, so that we can select a node without opening it
                //(this alone still does not achieve the intended purpose without the next line)
                evt.stopPropagation();
                //
                //Try this, to allow node selection withot openining or closing it.
                //(It appears as if the two are needed to achieve the intended behaviour)
                evt.preventDefault();
                //
                //Discontinue if the tree does not allow this node to be selected now
                if (!await this.tree.may_select(this))
                    return false;
                //
                // Highlight this node to show it is selected
                this.select();
                //
                return true;
        }
    }
    //
    // Review child nodes of this node
    async review_children() {
        //
        // If children already exist, return them
        if (this.children && this.children.length > 0)
            return this.children;
        //
        //The children don't exist. Rebuild them
        //
        // Create node instances for children
        this.children = await this.get_children();
        //
        // Return created children
        return this.children;
    }
}
;
//General operatin on a child node
export class operation extends view {
    ref;
    //
    //Ref is the child node being operated on
    constructor(ref, options) {
        super(ref, options);
        this.ref = ref;
    }
    //
    //Define the tree associated with this opereation
    get tree() { return this.ref.tree; }
}
//This class was designed to support management of crud operations on an sql-based
// tree. It extends the operation view, which work generally, and not specific
// to sql databases, e.g., refreshing or inspecting a node.
//A crud operation is fully described by its members (the child nodes being
// placed), the new parent and the placement of the members among the new
// parent's children. From these, the visual and logical changes are derived here,
// once, for all operations; derivatives only define the physical change.
export class crud extends operation {
    //
    //The placement of this operation, fixed at the start of execution, i.e.,
    // before the tree changes. The physical, visual and logical steps all use it
    fixed;
    //
    //The sorting order limits for generating sorters for the members of this
    // operation. They are set from the fixed placement when the first sorter is requested
    limits;
    //
    //The use of the reference node depends on the crud operation
    constructor(
    //
    //The reference node involved in this operation
    ref, 
    //
    options) {
        super(ref, options);
    }
    //
    //The child nodes placed by this operation. By default, it is the reference
    // node; inserts place the newly created nodes
    get members() {
        return [this.ref];
    }
    //
    //The nodes whose summaries this operation changes: the members and their
    // ancestors (i.e., the new parent's lineage, once the members are placed),
    // and the old parent's lineage
    get affected() {
        //
        const old = this.old_parent instanceof child ? this.old_parent.lineage : [];
        //
        //Remove duplicates, as the old and new lineages may share ancestors
        return [...new Set([...this.members.flatMap(member => member.lineage), ...old])];
    }
    //
    //The sql tree of this operation. Crud operations are valid for sql trees only
    get sql_tree() {
        //
        if (!(this.tree instanceof tree_sql))
            throw new mutall_error(`This operation '${this.constructor.name}' is defined only for sql trees`);
        //
        return this.tree;
    }
    //
    //Prepare for execution by opening the new parent, so that its children are
    // loaded before we place the members among them. The root is always open
    async initialize() {
        //
        if (!(this.new_parent instanceof child))
            return;
        //
        //Populate the children
        await this.new_parent.open();
        //
        //Expand the details element
        this.new_parent.details.open = true;
    }
    //
    //Returns the next sorting order for a member of this operation, so that
    // consecutive members are placed one after the other between the lower and
    // upper nodes of the fixed placement
    next_sorter() {
        //
        //Set the initial limits from the fixed placement (or the current placement if the
        // operation is not yet executing)
        if (!this.limits) {
            //
            const { lower, upper } = this.fixed ?? this.placement;
            //
            this.limits = { lower: lower?.sorter, upper: upper?.sorter };
        }
        //
        //Destructure the limits
        const { lower, upper } = this.limits;
        //
        let order;
        //
        //If both limits are known, the order is half way between them
        if (lower !== undefined && upper !== undefined)
            order = (lower + upper) / 2;
        //
        //If only the lower limit is known, the order is one after it
        else if (lower !== undefined)
            order = lower + 1;
        //
        //If only the upper limit is known, the order is one before it
        else if (upper !== undefined)
            order = upper - 1;
        //
        //If neither is known, the new parent has no children
        else
            order = 0;
        //
        //The next member goes after this one
        this.limits.lower = order;
        //
        return order;
    }
    //
    //When a crud operation is executed the changes are saved:-
    // - physically into a database
    // - visually in the dom tree
    // - logically into the class model
    async exec() {
        //
        //Load the children of the new parent
        await this.initialize();
        //
        //Fix the placement before the tree changes
        this.fixed = this.placement;
        //
        //Write the changes to a database, for persistence, in the back end. It
        //returns true or false depending on whether the process was successful or not
        const ok = await this.physically();
        //
        //Do not continue if the physical operation was aborted
        if (!ok)
            return;
        //
        //Update the dom tree in the front end to effect the visible changes immediately
        this.visually();
        //
        //Update the logical model that interface the front and back ends.
        this.logically();
        //
        //Bring the affected nodes up to date, e.g., their child counts and other
        // summaries, without rebuilding the tree
        await this.tree.update_nodes(this.affected);
        //
        //Selection is the node to come out selected after this operation. By
        // default, its the reference node; the insert operation selects the first
        // inserted member
        this.selection?.select();
    }
    //
    //The (child( node that should come out selected, by default, is the reference
    //node. In an insert operation, it is the first node to be inserted
    get selection() {
        return this.ref;
    }
    //
    //Update the logical model by moving the members from their current parent's
    // children to the new parent's children, at the fixed placement
    logically() {
        //
        //Destructure the fixed placement
        const { lower, upper } = this.fixed;
        //
        const members = this.members;
        //
        //Remember the members' current parents, as moving the members may leave
        // one with no children, e.g., dragging away a node's only child
        const old_parents = new Set(members.map(member => member.parent_node));
        //
        //Remove the members from their current parents' children, if they are
        // there. (New members are not)
        for (const member of members) {
            //
            const siblings = member.parent_node.children;
            //
            const i = siblings?.indexOf(member) ?? -1;
            //
            if (i !== -1)
                siblings.splice(i, 1);
        }
        //
        //Get the children of the new parent; they were loaded during initialization
        const children = this.new_parent.children ??= [];
        //
        //The members go after the lower node, or before the upper one, or at the
        // end if neither is among the children
        let i = children.length;
        if (lower && children.includes(lower))
            i = children.indexOf(lower) + 1;
        else if (upper && children.includes(upper))
            i = children.indexOf(upper);
        //
        //Insert the members
        children.splice(i, 0, ...members);
        //
        //Set the parent of the members to the new one
        members.forEach(member => member.parent_node = this.new_parent);
        //
        //Update the empty marks of the parents involved, so that their open
        //symbol is right, e.g., a node that gets its first child is no longer
        //shown as empty (see tree.css)
        for (const parent of [...old_parents, this.new_parent])
            parent.details.classList.toggle('empty', (parent.children?.length ?? 0) === 0);
    }
    //
    //Update the dom tree by moving the members' details elements to the fixed placement.
    // Moving an element in the DOM automatically removes it from its old position
    visually() {
        //
        //Destructure the fixed placement
        const { lower, upper } = this.fixed;
        //
        const members = this.members;
        //
        //If the lower node is known, insert the members one after the other,
        // starting after the lower node
        if (lower) {
            //
            let insertion = lower.details;
            //
            for (const member of members) {
                //
                insertion.insertAdjacentElement('afterend', member.details);
                //
                insertion = member.details;
            }
        }
        //
        //If only the upper node is known, insert each member before it
        else if (upper)
            members.forEach(member => upper.details.insertAdjacentElement('beforebegin', member.details));
        //
        //Otherwise append the members to the new parent's details
        else
            members.forEach(member => this.new_parent.details.append(member.details));
    }
}
//
//The upsert class suports updating current and or inserting new nodes to
//a tree. Its the home of methods shared by update and insert classes
export class upsert extends crud {
    //
    //The panel-based editor is created when first needed, so that listing this
    // operation in a context menu does not create one
    _editor;
    //
    //Access to the panel-based editor.
    get editor() {
        //
        return this._editor ??= new editor(this);
    }
    //
    constructor(node, options) {
        super(node, options);
    }
    //
    //The column of the editor sql that is used for indexing the rows is read
    //from the underlying sql tree
    get row_index() {
        //
        return this.sql_tree.row_index;
    }
    //
    //Use the zone library to update/insert nodes guided by the reference
    // node. The return value is true if the operation was succesful; otherwise
    // false
    async physically() {
        //
        //Administer the editor popup
        const result = await this.editor.administer();
        //
        //Do not continue with the process if the user aborted
        if (!result)
            return false;
        //
        //Let the tree do its own follow up on the upserted nodes
        await this.tree.on_after_upsert(result);
        //
        //Let the tree follow up on any writing
        await this.tree.on_after_write();
        //
        return true;
    }
}
//
//Update the reference node
export class update extends upsert {
    //
    //The position of the referemce in updtae mode does not change
    get placement() {
        return { lower: this.ref, upper: this.ref };
    }
    //
    //The previous parent the new node. For inserts, the old parent is undefined
    old_parent;
    //
    //The new parent node of the desired new child node
    new_parent;
    //
    //Ref is the node below which to insert new records
    constructor(ref, options) {
        super(ref, options);
        //
        //The parent node of the ref does not change
        this.new_parent = ref.parent_node;
        this.old_parent = ref.parent_node;
    }
    //
    //Return tth reference as the new node
    get_new_nodes(panel) {
        return [this.ref];
    }
    //
    //The sql the drives an update editor panel
    get sql() {
        //
        //Get the editor sql from the underlying tree
        const editor = this.sql_tree.sql.editor;
        //Construct the editor sql by limiting the output to be that of the current node
        const sql = `
            SELECT
                \`${this.sql_tree.ename}\`.*
            FROM
                #Use the  sql that drives the editor
                (${editor}) as \`${this.sql_tree.ename}\`
            WHERE
                \`${this.sql_tree.ename}\` = ${this.ref.id} `;
        return sql;
    }
    //
    //Logically updating a node is about reading the current name directly from in editor's
    // input panel. The node does not move
    logically() {
        //
        //The update's name must be set by now
        this.ref.name = this.read_name();
    }
    //
    //Visually updating a node is updating the node's name in summary element
    //directly from teh editor panel. The node does not move
    visually() {
        //
        //Set the text span to the node's name; it must have been set by now
        this.ref.text_span.textContent = this.read_name();
    }
    //
    //Read the name of the  node from the given panel
    read_name() {
        //
        //Use the driver to get teh panel of this operation
        const panel = this.editor.panel;
        //
        //Get the row and column coordinates of the cell. One of the  coordinates
        //is the primary key of the node
        const [row, col] = panel.orientate([String(this.ref.id), panel.orientation], 'name');
        //
        //Get the named cell; it must exist
        const cell = panel.cells_indexed?.[row]?.[col];
        //
        //Its an error if the edited cell cannot be found in the panel
        if (!cell)
            throw new mutall_error('Cell not found');
        //
        //Rrtrieve the name
        const name = String(cell.io.value);
        //
        //Rteirn the name
        return name;
    }
    //
    //Complete the editing process if there are pending changes in the panel
    async finish_editing() {
        //
        //Get the current panel
        const panel = this.editor.panel;
        //
        //Get the updater adjacent to the panel by traversing the has-a path
        // starting from the driver of this operation
        const updater = panel.organizer.plan[1][2];
        //
        //If the updater does not match the class, then something is wrong
        if (!(updater instanceof margins.updater))
            throw new mutall_error('Updater expected');
        //
        //Get the relative position of the current selection in the direction of
        // the panel's orientation. Without a selection, but with typed input, use
        // the editor's only record, at row 0. Why: the edited cell is selected a
        // moment after it is left, so clicking Ok straight after typing, e.g., a
        // new name, found no selection and closed the editor without saving
        const typed = panel.organizer.input_has_changed === true;
        const r1 = panel.selection?.relative[panel.orientation] ?? (typed ? 0 : undefined);
        //
        //If there is no selection and nothing was typed, then nothing was
        //edited; r1 is undefined. When this is the case, discontinue, and flag
        //that editing is finished
        if (r1 === undefined)
            return true;
        //
        //Compile the coordnates of the first updater cell on the same row as the current panel selection
        const [r, c] = panel.orientate([r1, panel.orientation], 0);
        //
        //Get the cell of the updater
        const cell = updater.cells_relative[r][c];
        //
        //There are no pending changes if this cell's io value is true -- in which
        // we should complete the editing succesfully
        if (cell.io.value === false)
            return true;
        //
        //There are pending changes. Simulate the clicking of the cell to write
        //the changes to a database and update the panel. NB, The (optional) event
        // is undefined, thus indicating that this event is not raised by a user
        await updater.onchange(cell);
        //
        //If successful, then then the editing is finished
        return true;
    }
}
//
//Insert new child nodes, given some reference
export class insert extends upsert {
    //
    //News are the nodes inserted during this operation
    news = [];
    //
    //Saves the last record in the underlying table of a  database so that we can
    //(in insert mode) show only the added records in the editor panel
    max;
    //
    constructor(ref, options) {
        super(ref, options);
    }
    //
    //The members placed by an insert are the newly created nodes
    get members() {
        return this.news;
    }
    //
    //The node that should come out selected is the first new node, if any
    get selection() {
        return this.news[0] ?? this.ref;
    }
    //
    //After reviewing the editor panel, reset the parent and sorter nodes' ios in
    //an insert node operation
    async on_after_review(panel) {
        //
        //The parent of the records being inserted is defined in the node's operation
        const parent_id = this.new_parent.id;
        //
        //Set the parent io of the panel's creator margin
        panel.creator.set_io('parent', parent_id);
        //
        //Set the sorting order of the next new node
        panel.creator.set_io('sorter', this.next_sorter());
    }
    //
    //Returns the newly added nodes by reading from the given panel
    get_new_nodes(panel) {
        //
        //Get the orientation axes. Its tick mark values are the primary keys of
        // the newly added nodes
        const axis = panel.axes[panel.orientation];
        //
        //Map the axis tick marks to primary keys of the underlying entity
        const keys = axis.ticks.map(tick => tick.mark);
        //
        //Convert the keys to child nodes;
        const children = keys.map(key => this.create_child(Number(key), panel));
        //
        //Return the new children
        return children;
    }
    //
    //Use the given primary key id to create a child node using the values in
    // the given panel.
    create_child(id, panel) {
        //
        //Get the edited node value from the given panel
        const value = this.ref.tree.get_edited_value(id, panel);
        //
        //Create a child node
        const node = this.ref.tree.create_child(value, this.new_parent);
        //
        return node;
    }
    //
    //Returns the sql for controlling the list of nodes shown in the editor panel
    get sql() {
        //
        //Get the sql used for driving the editor panel
        const editor = this.sql_tree.sql.editor;
        //
        // Add a constraint (for selecting all the newly added nodes) to a new panel
        const sql = `
            SELECT
                \`${this.sql_tree.ename}\`.*
            FROM
                #Use the sql that drives the editor
                (${editor}) as \`${this.sql_tree.ename}\`
            WHERE
                \`${this.sql_tree.ename}\` > ${this.max} `;
        return sql;
    }
    //
    //Complete the editing process if there are pending changes in the creator panel
    async finish_editing() {
        //
        //Get the editor panels organizer and use it to determine if there are pending input changes
        const organizer = this.editor.panel.organizer;
        //
        //Continue only if there are pending inputs
        if (!organizer.input_has_changed)
            return true;
        //
        //There are pending changes. Write the changes to the database
        //
        //Get the updater adjacent to the panel traversing the has-a path
        // starting from the tree of this operation
        const updater = organizer.plan[2][2];
        //
        //If the updater does not match the class, then something is wrong
        if (!(updater instanceof margins.updater))
            throw new mutall_error('Updater expected');
        //
        //The updater has only one cell. Get it
        const cell = updater.cells_relative[0][0];
        //
        //Simulate the clicking of the cell to write
        //the changes to a database and update the panel. NB, The (optional) event
        // is undefined, thus indicating that this event is not raised by a user
        await updater.onchange(cell);
        //
        //If successful, then then the editing is finished
        return true;
    }
    //
    //Use a panel (from the zone library() to create new nodes that are siblings
    // of the current reference node. This method sets the newly created child nodes
    //of this operation if successful and returns true; otherwise it returns false
    async physically() {
        //
        //Get the last record in the underlying table of a  database. What for?
        //For filtering records displayed in a pnel so that only new additions are
        //shown
        this.max = await this.get_last_key();
        //
        //Administer the editor portal to get the result -- a list of inserted
        // child nodes
        const result = await this.editor.administer();
        //
        //Discontinue if the user aborted the operation
        if (!result)
            return false;
        //
        //Set the newly added child nodes to this operation
        this.news = result;
        //
        //Let the tree do its own follow up on the inserted nodes
        await this.tree.on_after_upsert(result);
        //
        //Let the tree follow up on any writing
        await this.tree.on_after_write();
        //
        //Return the fact that this nwe node insertion was not aborted
        return true;
    }
    //
    //Returns the last primary key of the entity that drives this tree
    async get_last_key() {
        //
        //Get the entity that drives the sql tree
        const ename = this.sql_tree.ename;
        //
        //Formulate sql for extracting the last primary key
        const sql = `
        select
            max(${ename}) as last
        from
            ${ename}`;
        //
        //Get the nearest database
        const dbase = this.get_dbase();
        //
        //Execute the sql statement
        const result = await this.exec_php('database', [dbase.name, false], 'get_sql_data', [sql]);
        //
        //Retrieve the last field from the only one returned record
        const last = result[0].last;
        //
        //Return the last record in the database
        return last;
    }
}
//
//Create one or more children of the reference node.
/*
    ref
        new_child
        child[0]
*/
export class insert_children extends insert {
    //
    //The new child is placed before the first child of the reference
    get placement() {
        //
        //The lower sibling of the new child is not defined
        const lower = undefined;
        //
        //The upper sibling os the first child of the rfereence node
        const upper = this.ref.first_child;
        //
        //Return the placement
        return { lower, upper };
    }
    //
    //The previous parent the new node. For inserts, the old parent is undefined
    old_parent;
    //
    //The new parent node of the desired new child node
    new_parent;
    //
    constructor(ref, options) {
        super(ref, options);
        //
        //The parent node of the nides to be inserted is teh ereference node
        this.new_parent = ref;
    }
}
//
//Create one or more new siblings of the reference just below the reference
/*
    ref
    new_child
    next_sibling_of_ref
*/
export class insert_siblings extends insert {
    //
    //After inserts new members will be placed next to the referenced child
    get placement() {
        //
        //The lower sibling of the new child is the  reference
        const lower = this.ref;
        //
        //The upper sibling is the next sibling of teh reference
        const upper = this.ref.next_sibling;
        //
        //Ruern the placement
        return { lower, upper };
    }
    //
    //The previous parent the new node. For inserts, the old parent is undefined
    old_parent;
    //
    //The new parent node of the desired new child node
    new_parent;
    //
    //Ref, is the node below which to insert new records, is defined at execution time
    constructor(ref, options) {
        super(ref, options);
        //
        //The parent node of the new siblings is the same as the ranet of the
        // reference
        this.new_parent = ref.parent_node;
    }
}
//
//Change the parent (i.e., reparent) of the reference node and its sorting order.
// This operation does not require an editor. Derivatives only define the old and
// new parents, and the placement
export class reparent extends crud {
    //
    //Ref is the node whose parent needs to chamge, thus demoting, promoting or
    // moving it
    constructor(ref, options) {
        super(ref, options);
    }
    //
    //Reparenting physically is a similar process for all derivatives, i.e.,
    // writing the reference's new parent and sorter to the database. It returns
    // true if successful
    async physically() {
        //
        //Get the sql tree of this operation
        const tree = this.sql_tree;
        //
        //Get the name of the hierarchical entity
        const ename = tree.ename;
        //
        //Compile a questionnaire label, with the reference as the child node
        const child = [
            //
            //The entity's primary key
            this.ref.id,
            //
            //As this is a hierarchical situation, the ename is the same as the cname
            ename,
            ename
        ];
        //
        //Compile label for parent node, as an attribute
        const parent_label = [
            //
            //The expression is the new parent's id
            this.new_parent.id,
            ename,
            //
            //The hierarchical field
            tree.parent_row_index
        ];
        //
        //Compile label for sorting order for the child.
        const sorter = [
            //
            //Get the new sorting order after reparenting
            this.next_sorter(),
            //
            //This is a hierarchical situation
            ename,
            //
            //The field name uesd for sorting
            tree.sorter,
        ];
        //
        //Define the layout labels
        const layout = [child, parent_label, sorter];
        //
        //Let the tree check or modify the labels before they are written, e.g.,
        // to stamp the modification date
        await tree.on_before_write(layout);
        //
        //Write the labels to theh database
        const result = await this.exec_php('questionnaire', [tree.dbname], 'load_common', 
        //
        [layout]);
        //
        //Abort the process if not ok
        if (result !== 'ok')
            throw new mutall_error(result);
        //
        //Let the tree follow up on the node just written, as the update and
        // insert operations do, e.g., the assignment tree records a visit to the
        // moved node, so that moving it is news to the others but not to its mover
        await tree.on_after_upsert([this.ref]);
        //
        //Let the tree follow up on any writing
        await tree.on_after_write();
        //
        return true;
    }
}
//
//Demoting a node makes it the last child of the sibling before it
/*
  parent        children
    p0         [..., s0, ref0, ...]
        |
        !demote
        V
    p1=s0      [..., ref1=ref0]
*/
export class demote extends reparent {
    //
    //The previous parent the reference node
    old_parent;
    //
    //The new parent node of the reference is the sibling before it
    new_parent;
    //
    //Ref is the node to demote
    constructor(ref, options) {
        //
        super(ref, options);
        //
        //The parent of the reference node after demotion will be the sibling
        // before before it.
        const parent = ref.previous_sibling;
        //
        //Demotion is not possible if the ref has no such sibling
        if (!parent)
            throw new mutall_error('Unable to demote this node');
        //
        //Now set the old and new parent nodes of ref
        this.old_parent = ref.parent_node;
        this.new_parent = parent;
    }
    //
    //After demotion, the reference is placed after the last child of the new
    // parent. (The new parent's children are loaded during initialization)
    get placement() {
        return { lower: this.new_parent.last_child, upper: undefined };
    }
}
//
//Promoting a node makes it the next sibling of its parent
/*
new_parent
    initial_parent
        ref0
    ref1
    next_sibling
*/
export class promote extends reparent {
    //
    //The initial parent must be a child
    old_parent;
    //
    //The new parent after promotion can be any node
    new_parent;
    //
    //The reference is placed between its initial parent and the next sibling
    // of the initial parent
    get placement() {
        //
        //The lower placement of the regerence afrer promotion is the initial parent
        const lower = this.old_parent;
        //
        //The upper placement of the reference after promotion is the next sibling
        //of the initial parent
        const upper = this.old_parent.next_sibling;
        //
        return { lower, upper };
    }
    //
    //Ref is the node to promote
    constructor(ref, options) {
        //
        super(ref, options);
        //
        //Get the initial parent node of the reference node
        const p0 = this.ref.parent_node;
        //
        //It must be a child, for promotion to be possible
        if (!(p0 instanceof child))
            throw new mutall_error('Cannot promote this node');
        //
        //Set the initial parent
        this.old_parent = p0;
        //
        //The new parent after promotion is the grand parent
        this.new_parent = this.old_parent.parent_node;
    }
}
//
//Move a node, using drag and drop technique, to be the next sibling of a target
// node. Like demotion and promotion, it is a change of parent and sorter
/*
            source_parent
                source = ref0

    target_parent
        target
        ref1
        target_sibling

*/
export class move extends reparent {
    source;
    target;
    //
    //The initial parent is that of the source node
    old_parent;
    //
    //The new parent is that of the target node
    new_parent;
    //
    //The source is placed between the target and its next sibling
    get placement() {
        //
        //The lower placemenet is the taget node
        const lower = this.target;
        //
        //The upper placement is the next sibling of the target
        const upper = this.target.next_sibling;
        //
        return { lower, upper };
    }
    //
    //Move the source node (the reference) to be the next sibling of the target node
    constructor(source, target) {
        //
        //Let the source be the reference
        super(source);
        this.source = source;
        this.target = target;
        //
        //The initial paremt is that of the source node
        this.old_parent = source.parent_node;
        //
        //The new paremt is that of the target child
        this.new_parent = target.parent_node;
    }
}
//Refreshing a node is an operation, but not a crud, as nothing needs to be
// written physically, visually or logically
export class refresh extends operation {
    //
    constructor(ref) {
        super(ref);
    }
    //
    //Refreshing the reference node
    async exec() {
        //
        //Use this operation's node id to re-open the tree after rebuilding
        await this.ref.tree.refresh(this.ref.id);
    }
}
//
//Inspecting a node
export class inspect extends operation {
    //
    constructor(ref) {
        super(ref);
    }
    //
    //Refreshing the reference node
    async exec() {
        console.log(this.ref);
    }
}
//
//The context menu for supporting single node operations
export class menu extends selector {
    node;
    //
    constructor(
    //
    //The reference child node clicked on
    node) {
        //
        //Use the dialogbox (rather than win) approach create the context menu
        const portal = new dialog('menu', node);
        //
        //The items to select from are the crud operations of the tree associated
        //that contains the reference node
        const choices = node.tree.get_crud_operations(node);
        //
        //Initialize the general selector
        super(portal, choices, 'single', 'Select_Node_Operation', node);
        this.node = node;
    }
    //
    //Paint the menu, then open it next to its node, e.g., under "mytest" when
    // its menu button is clicked
    async paint() {
        await super.paint();
        tree.place_near(this.portal.anchor, this.node);
    }
}
