//
//Named scenarios of a canvas page. A scenario records the screen as it was
//saved -- which panels (tables) of a database are hidden, their order and
//sizes, the ticked records, the selected panel and column, the toolbar
//settings and the scroll positions -- so that different working arrangements
//can be developed, saved and reproduced, e.g., "patient registration" showing
//clinic, user and patient only, with Nairobi clinic ticked and the patient
//panel selected. Why stored in the metavisuo database rather than the browser:
//a scenario then belongs to the database, so the clinic page and metavisuo's
//canvas on the same database share it, on any computer. They are kept in the
//(older) scenario table:-
//  scenario(scenario, name, dbase->dbase, data:json, last_used:datetime)
//The data extends the shape of the older shared scenario interface, i.e.,
//  {hidden:Array<ename>, ...}
//so that other metavisuo tools can still read the hidden panels
import {canvas, cell, margins, ventity} from "./zone.js";

//
//The data of a scenario. Only hidden is required; a scenario saved before the
//screen was recorded has nothing else, and plays as it always did, e.g.,
//  {hidden:['allergy', 'note', 'vital']}
//A version 2 scenario records the whole screen, e.g.,
//  {version:2, hidden:['note'], order:['clinic', 'user', ...],
//   sizes:{visit:{flex:'0 0 520px', width:'520px'}},
//   ticks:{clinic:['3']}, selection:{panel:'visit', mark:'visit.complaint'},
//   page:{friends_hidden:true, creators_hidden:false, related_only:false,
//         wrap_text:false, selectors_shown:true},
//   panels:{user:{friends:false}, visit:{creators:true}},
//   scroll:{page:[0, 400], panels:{patient:[0, 1200]}}}
export type scenario_data = {
    //
    //The tables whose panels are hidden
    hidden: Array<string>,
    //
    //2 for a scenario that records the whole screen
    version?: 2,
    //
    //The tables in the order their panels appear on the page. Why: panels can
    //be dragged into another order
    order?: Array<string>,
    //
    //The sizes given to panels by dragging their edges, as inline styles
    sizes?: {[ename: string]: panel_size},
    //
    //The primary keys of the ticked records of each table
    ticks?: {[ename: string]: Array<string>},
    //
    //The selected panel and the column whose header was clicked, e.g.,
    //{panel:'visit', mark:'visit.complaint'}; mark is absent if only the
    //panel was selected
    selection?: {panel: string, mark?: string},
    //
    //The page-wide toolbar settings
    page?: page_settings,
    //
    //The panels' own settings, which override the page's; true means hidden
    //(friends, creators) or on (related_only). A panel without its own
    //setting follows the page, so it is left out
    panels?: {[ename: string]: panel_settings},
    //
    //The scroll positions, [left, top], of the page and of each panel
    scroll?: {page: [number, number], panels: {[ename: string]: [number, number]}}
};
//
//A panel's size as set by dragging its edges: clinic's resize handle sets the
//flex and width, zone's own resizing sets the width and height
type panel_size = {flex?: string, width?: string, height?: string};
//
//The page-wide settings of the toolbar buttons, e.g., friends_hidden is true
//after Hide Friend Columns is pressed with no panel selected
type page_settings = {
    friends_hidden: boolean,
    creators_hidden: boolean,
    related_only: boolean,
    wrap_text: boolean,
    selectors_shown: boolean
};
//
//A panel's own settings, e.g., {creators:true} for a visit panel whose new row
//alone is hidden
//The search, e.g., {mark:'visit.complaint', text:'wheez'}, shows only the
//records whose column contains the text
type panel_settings = {friends?: boolean, creators?: boolean, related_only?: boolean, search?: {mark: string, text: string}};
//
//A view whose options may hold the display_filter setting (Show Related Only)
type filtered = {options?: {display_filter?: boolean, search?: {mark: string, text: string}}};

//
//A saved scenario as read from the database. The last_used time decides which
//scenario plays when a page opens
type saved = {name: string, data: scenario_data, last_used: string|null};

//
//Manages the scenarios of one canvas page and its toolbar controls:
//  #save            - the Save Scenario button
//  #scenarios       - the dropdown for choosing a scenario
//  #delete_scenario - the Delete Scenario button
//  #reset_screen    - the Reset button, for the initial screen
export class scenarios {
    //
    //The database holding the scenarios
    static meta_dbname: string = 'metavisuo';
    //
    //The scenarios of this page's database, as last read from the server
    public list: Array<saved> = [];
    //
    constructor(
        //
        //The page whose panels the scenarios show and hide
        public page: canvas,
        //
        //Called after a scenario is applied. Why: another window may need to
        //know, e.g., metavisuo's ticks follow the canvas it opened
        public onapply?: ()=>void
    ) {}
    //
    //The name of the database whose scenarios these are, e.g., clinic
    get dbname(): string {
        return this.page.dbname;
    }
    //
    //Quote a value as an sql string literal, e.g., O'Brien becomes 'O''Brien'.
    //Why: scenario names are typed by users, so quotes and backslashes in them
    //must not break, or change, the sql
    static quote(value: string): string {
        //
        //Double each backslash and each single quote, then surround the value
        //with single quotes
        const escaped: string = value.replace(/\\/g, '\\\\').replace(/'/g, "''");
        return `'${escaped}'`;
    }
    //
    //Run a select statement on the metavisuo database and return its rows
    async select<T>(sql: string): Promise<Array<T>> {
        return await this.page.exec_php_nonparam(
            'database', 'get_sql_data', [sql], [scenarios.meta_dbname, false]
        );
    }
    //
    //Run a statement that returns no data, e.g., an insert, on the metavisuo
    //database
    async run(sql: string): Promise<void> {
        await this.page.exec_php_nonparam(
            'database', 'query', [sql], [scenarios.meta_dbname, false]
        );
    }
    //
    //Read the scenarios of this database from the server, ordered by name, and
    //keep them in this list
    async load(): Promise<Array<saved>> {
        //
        //Read the rows. Why the join: a scenario refers to its database by the
        //dbase table's key, while the page knows the database by name
        const q: (value: string)=>string = scenarios.quote;
        const rows: Array<{name: string, data: string|scenario_data, last_used: string|null}> =
            await this.select(`
                select s.name, s.data, s.last_used
                from scenario s inner join dbase d on d.dbase = s.dbase
                where d.name = ${q(this.dbname)}
                order by s.name`);
        //
        //Convert the rows to saved scenarios. Why the parse: the json data may
        //arrive as text, depending on the server
        this.list = rows.map(row=>({
            name: row.name,
            data: typeof row.data === 'string' ? JSON.parse(row.data) : row.data,
            last_used: row.last_used
        }));
        //
        //Return the list
        return this.list;
    }
    //
    //The names of the tables whose panels are currently hidden, e.g.,
    //['allergy', 'note'] -- what a saved scenario records
    get hidden(): Array<string> {
        return this.page.panels
            .filter(panel=>panel.entity_name && panel.envelop?.classList.contains('hidden'))
            .map(panel=>panel.entity_name);
    }
    //
    //The selector margin (the tick boxes) of the given panel, if any
    static selector_of(panel: ventity): margins.selector|undefined {
        return panel.organizer.children?.by_position
            .find((zone): zone is margins.selector => zone instanceof margins.selector);
    }
    //
    //The header cell of the given panel for the given column, e.g., the cell
    //showing "complaint" for visit.complaint. Why the exact class test: the
    //selector and creator margins are margins too, but the header is the plain
    //margin above the panel's body
    static header_cell(panel: ventity, mark: string): cell|undefined {
        //
        //Find the header margin
        const header: margins.margin|undefined = panel.organizer.children?.by_position
            .find((zone): boolean => zone.constructor === margins.margin) as margins.margin|undefined;
        //
        //Find its cell for the column
        for (const row of Object.values(header?.cells_indexed ?? {})) {
            for (const c of Object.values(row as {[col: string]: cell})) {
                if (String(c.index[1]) === mark) return c;
            }
        }
        return undefined;
    }
    //
    //Record the screen as it is now: what a version 2 scenario saves. Why
    //everything that can be seen: the user asked that a scenario reproduce the
    //screen as closely as possible
    capture(): scenario_data {
        //
        //The panels with a table, in the order they appear on the page
        const panels: Array<ventity> = this.page.panels
            .filter(p=>p.entity_name && p.envelop)
            .sort((a, b)=>
                a.envelop.compareDocumentPosition(b.envelop) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
            );
        //
        //The sizes, ticks, own settings and scroll positions of the panels
        const sizes: {[ename: string]: panel_size} = {};
        const ticks: {[ename: string]: Array<string>} = {};
        const own: {[ename: string]: panel_settings} = {};
        const scrolls: {[ename: string]: [number, number]} = {};
        for (const panel of panels) {
            //
            //The panel's table and envelope
            const name: string = panel.entity_name;
            const envelop: HTMLElement = panel.envelop;
            //
            //Its size, if it was dragged to one
            const style: CSSStyleDeclaration = envelop.style;
            if (style.flex || style.width || style.height) {
                sizes[name] = {flex: style.flex, width: style.width, height: style.height};
            }
            //
            //Its ticked records' primary keys, as collect_conditions reads them
            const selector: margins.selector|undefined = scenarios.selector_of(panel);
            const keys: Array<string> = [...(selector?.selections ?? [])]
                .map(c=>String(c.index[c.parent.orientation]));
            if (keys.length) ticks[name] = keys;
            //
            //Its own settings, if any
            const settings: panel_settings = {};
            const classes: DOMTokenList = envelop.classList;
            if (classes.contains('friend_hidden')) settings.friends = true;
            if (classes.contains('friend_shown')) settings.friends = false;
            if (classes.contains('creators_hidden')) settings.creators = true;
            if (classes.contains('creators_shown')) settings.creators = false;
            const related: boolean|undefined = (panel as filtered).options?.display_filter;
            if (related !== undefined) settings.related_only = related;
            const search: {mark: string, text: string}|undefined = (panel as filtered).options?.search;
            if (search) settings.search = search;
            if (Object.keys(settings).length) own[name] = settings;
            //
            //Its scroll position, if scrolled
            if (envelop.scrollLeft || envelop.scrollTop) {
                scrolls[name] = [envelop.scrollLeft, envelop.scrollTop];
            }
        }
        //
        //The selected panel and column, if any
        const selected: ventity|undefined = this.page.selection as ventity|undefined;
        const mark: string|undefined = this.page.selected_column?.mark;
        const selection: {panel: string, mark?: string}|undefined = selected
            ? {panel: selected.entity_name, ...(mark ? {mark} : {})}
            : undefined;
        //
        //The page-wide settings
        const body: DOMTokenList = document.body.classList;
        const page: page_settings = {
            friends_hidden: body.contains('hide_friends'),
            creators_hidden: body.contains('hide_creators'),
            related_only: Boolean((this.page as filtered).options?.display_filter),
            wrap_text: body.contains('wrap_text'),
            selectors_shown: (document.getElementById('entities')?.innerHTML ?? '') !== ''
        };
        //
        //Put it all together
        return {
            version: 2,
            hidden: this.hidden,
            order: panels.map(p=>p.entity_name),
            sizes,
            ticks,
            selection,
            page,
            panels: own,
            scroll: {page: [window.scrollX, window.scrollY], panels: scrolls}
        };
    }
    //
    //Reproduce the given scenario's screen. An older scenario, which records
    //only the hidden panels, shows all the other panels and changes nothing
    //else, as before. Why record the hidden panels rather than the showing
    //ones: tables added after the scenario was saved are then shown, rather
    //than silently left out
    async apply(data: scenario_data): Promise<void> {
        //
        //Show or hide the panels
        this.apply_hidden(data.hidden ?? []);
        //
        //A version 2 scenario reproduces the rest of the screen too
        if (data.version === 2) {
            this.apply_layout(data);
            this.apply_settings(data);
            await this.apply_ticks(data.ticks ?? {});
            await this.apply_selection(data.selection);
            await this.apply_scroll(data.scroll);
        }
        //
        //Let the page act on the change, e.g., relabel its toolbar buttons, or
        //tell metavisuo
        this.onapply?.();
    }
    //
    //Show all the panels except the given hidden ones, keeping the table tick
    //boxes in step
    apply_hidden(hidden: Array<string>): void {
        for (const panel of this.page.panels) {
            //
            //The panel's table name; skip panels without one
            const name: string = panel.entity_name;
            if (!name) continue;
            //
            //Show or hide the panel
            const visible: boolean = !hidden.includes(name);
            panel.envelop?.classList.toggle('hidden', !visible);
            //
            //Tick or untick its box in the table selectors
            const box: HTMLInputElement|null = document.querySelector(
                `#entities input[type="checkbox"][value="${name}"]`
            );
            if (box) box.checked = visible;
        }
    }
    //
    //Put the panels in the saved order, give them their saved sizes, and show
    //or hide the table selectors. Panels missing from the saved order, e.g., a
    //table added since, come after the ordered ones
    apply_layout(data: scenario_data): void {
        //
        //The panels by table name
        const panels: Array<ventity> = this.page.panels.filter(p=>p.entity_name && p.envelop);
        const by_name: Map<string, ventity> = new Map(panels.map(p=>[p.entity_name, p]));
        //
        //Reorder only if all the panels share one parent element, as they do
        //on these pages. Why insert before the node after the last panel: other
        //elements of that parent keep their places
        const parent: HTMLElement|null = panels[0]?.envelop.parentElement ?? null;
        const order: Array<string>|undefined = data.order;
        if (parent && order && panels.every(p=>p.envelop.parentElement === parent)) {
            //
            //The node that follows the last panel
            const last: HTMLElement = panels
                .map(p=>p.envelop)
                .reduce((a, b)=>a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? b : a);
            const marker: ChildNode|null = last.nextSibling;
            //
            //The saved order, then any panel not in it
            const ordered: Array<ventity> = [
                ...order.map(n=>by_name.get(n)).filter((p): p is ventity=>p !== undefined),
                ...panels.filter(p=>!order.includes(p.entity_name))
            ];
            for (const panel of ordered) parent.insertBefore(panel.envelop, marker);
        }
        //
        //Give each panel its saved size, or its natural size if none was saved
        for (const panel of panels) {
            const size: panel_size = data.sizes?.[panel.entity_name] ?? {};
            panel.envelop.style.flex = size.flex ?? '';
            panel.envelop.style.width = size.width ?? '';
            panel.envelop.style.height = size.height ?? '';
        }
        //
        //Show or hide the table selectors through their own button, so that its
        //label follows. Why after the panels are shown or hidden: the rebuilt
        //list ticks the panels that are showing
        const shown: boolean = (document.getElementById('entities')?.innerHTML ?? '') !== '';
        const wanted: boolean|undefined = data.page?.selectors_shown;
        if (wanted !== undefined && wanted !== shown) document.getElementById('show')?.click();
    }
    //
    //Set the page-wide and the panels' own toolbar settings: the classes that
    //zone.css uses to hide friend columns and new rows, and the display_filter
    //option that Show Related Only sets. Panels without saved settings follow
    //the page
    apply_settings(data: scenario_data): void {
        //
        //The page-wide settings
        const page: page_settings|undefined = data.page;
        const body: DOMTokenList = document.body.classList;
        body.toggle('hide_friends', page?.friends_hidden ?? false);
        body.toggle('hide_creators', page?.creators_hidden ?? false);
        body.toggle('wrap_text', page?.wrap_text ?? false);
        const page_view: filtered = this.page as filtered;
        page_view.options = {...(page_view.options ?? {}), display_filter: page?.related_only ?? false};
        //
        //Each panel's own settings, after clearing any it has now
        for (const panel of this.page.panels) {
            //
            //Clear the panel's own settings
            const classes: DOMTokenList|undefined = panel.envelop?.classList;
            classes?.remove('friend_hidden', 'friend_shown', 'creators_hidden', 'creators_shown');
            const view: filtered = panel as filtered;
            const options: {display_filter?: boolean, search?: {mark: string, text: string}} = {...(view.options ?? {})};
            delete options.display_filter;
            delete options.search;
            //
            //Set its saved ones, if any
            const settings: panel_settings|undefined = data.panels?.[panel.entity_name];
            if (settings?.friends !== undefined) {
                classes?.add(settings.friends ? 'friend_hidden' : 'friend_shown');
            }
            if (settings?.creators !== undefined) {
                classes?.add(settings.creators ? 'creators_hidden' : 'creators_shown');
            }
            if (settings?.related_only !== undefined) options.display_filter = settings.related_only;
            if (settings?.search) options.search = settings.search;
            view.options = options;
        }
    }
    //
    //Tick the saved records and redraw the page under them, e.g., Nairobi
    //clinic ticked turns its patients green. Why through restored_ticks: a
    //saved record may lie beyond the first page of its panel, so it has no
    //cell to tick until the page is reviewed with it as a condition, which
    //draws it at the top. Records deleted since are skipped
    async apply_ticks(ticks: {[ename: string]: Array<string>}): Promise<void> {
        //
        //Clear the current ticks, and hand the saved ones to the page
        for (const panel of this.page.panels) {
            const selector: margins.selector|undefined = scenarios.selector_of(panel);
            if (selector) selector.selections = new Set();
        }
        this.page.restored_ticks = new Map(Object.entries(ticks));
        //
        //Redraw the page under the saved ticks; with none, this clears the
        //filtering of the scenario before
        try {
            await this.page.review({type: 'repeat'});
        }
        finally {
            this.page.restored_ticks = new Map();
        }
        //
        //Tick the drawn records' cells, which keeps them ticked from now on
        for (const panel of this.page.panels) {
            //
            //The saved keys of this panel, if any, and its selector
            const keys: Array<string> = ticks[panel.entity_name] ?? [];
            const selector: margins.selector|undefined = scenarios.selector_of(panel);
            if (!keys.length || !selector) continue;
            //
            //Tick the cell of each key that was drawn
            for (const key of keys) {
                const row: {[col: string]: cell}|undefined = selector.cells_indexed?.[key];
                const found: cell|undefined = row ? Object.values(row)[0] : undefined;
                if (!found) continue;
                found.io!.value = true;
                selector.selections.add(found);
            }
        }
    }
    //
    //Select the saved panel and column, or none
    async apply_selection(selection?: {panel: string, mark?: string}): Promise<void> {
        //
        //Clear the current selection
        const current: ventity|undefined = this.page.selection as ventity|undefined;
        current?.envelop?.classList.remove('selected_panel');
        this.page.selection = undefined;
        this.page.selected_column = undefined;
        this.page.show_selected_column();
        //
        //Select the saved panel, through its header cell for the column if
        //one was saved, as a click on that header does
        const panel: ventity|undefined = this.page.panels.find(p=>p.entity_name === selection?.panel);
        if (!panel) return;
        const header: cell|undefined = selection?.mark ? scenarios.header_cell(panel, selection.mark) : undefined;
        await panel.select_panel(header);
    }
    //
    //Restore the scroll positions of the panels, then of the page. Why after a
    //frame: the redrawn panels must be laid out before they can scroll
    async apply_scroll(scroll?: {page: [number, number], panels: {[ename: string]: [number, number]}}): Promise<void> {
        //
        //Wait for the layout to settle
        await new Promise<void>(resolve=>requestAnimationFrame((): void=>resolve()));
        //
        //Scroll each panel to its saved position, or to the top
        for (const panel of this.page.panels) {
            const [left, top] = scroll?.panels[panel.entity_name] ?? [0, 0];
            panel.envelop?.scrollTo(left, top);
        }
        //
        //Scroll the page
        const [x, y] = scroll?.page ?? [0, 0];
        window.scrollTo(x, y);
    }
    //
    //Make sure this database is registered in metavisuo, so a scenario can
    //refer to it. Why: a database opened in the canvas may never have been
    //saved in metavisuo, and a scenario needs its dbase record. An existing
    //registration is left as it is, e.g., clinic keeps its description
    async register(): Promise<void> {
        //
        //Insert a minimal registration only if there is none: the name as name,
        //id and title, and blanks or zeros for the other required columns
        const q: (value: string)=>string = scenarios.quote;
        const db: string = q(this.dbname);
        await this.run(`
            insert into dbase (name, id, title, description, is_primary, developer,
                pan_x, pan_y, zoom_x, zoom_y, comments)
            select ${db}, ${db}, ${db}, '', 0, '', 0, 0, 0, 0, ''
            from dual
            where not exists (select 1 from dbase where name = ${db})`);
    }
    //
    //Save the current panels under the given name, replacing any scenario of
    //the same name, e.g., saving "intake" again after hiding payment updates
    //it. It becomes the last used scenario, so it plays when the page reopens
    async save(name: string): Promise<void> {
        //
        //Make sure the database is registered first
        await this.register();
        //
        //Insert the scenario, or update its data if the name exists. Why one
        //statement: the scenario table's id index (dbase, name) detects the
        //duplicate, so no separate check is needed
        const q: (value: string)=>string = scenarios.quote;
        const data: string = JSON.stringify(this.capture());
        await this.run(`
            insert into scenario (name, dbase, data, last_used)
            select ${q(name)}, d.dbase, ${q(data)}, now()
            from dbase d
            where d.name = ${q(this.dbname)}
            on duplicate key update data = values(data), last_used = now()`);
    }
    //
    //Record that the named scenario was used just now. Why: the last used
    //scenario is the one played when the page opens
    async touch(name: string): Promise<void> {
        const q: (value: string)=>string = scenarios.quote;
        await this.run(`
            update scenario s inner join dbase d on d.dbase = s.dbase
            set s.last_used = now()
            where d.name = ${q(this.dbname)} and s.name = ${q(name)}`);
    }
    //
    //Give the named scenario of this database a new name, e.g., "intake"
    //becomes "patient intake". Why an update rather than save-and-delete: the
    //scenario keeps its panels and its last used time, so if it was the last
    //one used it still plays when the page reopens
    async rename(old_name: string, new_name: string): Promise<void> {
        const q: (value: string)=>string = scenarios.quote;
        await this.run(`
            update scenario s inner join dbase d on d.dbase = s.dbase
            set s.name = ${q(new_name)}
            where d.name = ${q(this.dbname)} and s.name = ${q(old_name)}`);
    }
    //
    //Delete the named scenario of this database
    async remove(name: string): Promise<void> {
        const q: (value: string)=>string = scenarios.quote;
        await this.run(`
            delete s from scenario s inner join dbase d on d.dbase = s.dbase
            where d.name = ${q(this.dbname)} and s.name = ${q(name)}`);
    }
    //
    //Return the screen to how the page first draws it, before any scenario
    //plays (the Reset button): reload the page, asking it to skip the last
    //scenario, e.g., clinic.html?scenario=none. Why a reload: the page then
    //draws exactly as on opening, with nothing left over from the screen
    //before. Nothing is written to the database, so the scenarios and their
    //last used times stay as they are, e.g., a later refresh plays the last
    //scenario again. Tables chosen in metavisuo (entity) are dropped, so that
    //every panel shows; other parameters stay, e.g., db=clinic
    reset(): void {
        //
        //The page's address, without metavisuo's tables, e.g.,
        //canvas.html?db=clinic
        const url: URL = new URL(window.location.href);
        url.searchParams.delete('entity');
        //
        //Ask the page to skip the last scenario
        url.searchParams.set(scenarios.skip_param, 'none');
        //
        //Reload the page at that address
        window.location.assign(url.toString());
    }
    //
    //The address parameter that asks a page to open without playing the last
    //scenario, e.g., ?scenario=none after Reset
    static skip_param: string = 'scenario';
    //
    //Whether the page was asked to open without playing the last scenario,
    //i.e., by Reset. The request is then removed from the address, e.g.,
    //clinic.html?scenario=none becomes clinic.html. Why remove it: a later
    //refresh (F5) should play the last scenario again, as usual
    static reset_requested(): boolean {
        //
        //The page's address
        const url: URL = new URL(window.location.href);
        //
        //Without the request, the scenario plays as usual
        if (url.searchParams.get(scenarios.skip_param) !== 'none') return false;
        //
        //Remove the request from the address, without reloading
        url.searchParams.delete(scenarios.skip_param);
        window.history.replaceState(null, '', url.toString());
        //
        //Skip the scenario
        return true;
    }
    //
    //Apply the most recently saved or chosen scenario, if there is one, and
    //show it as selected in the dropdown. Why: the user asked for a page to
    //open as it was last arranged. Returns the scenario's name
    async play_last(): Promise<string|undefined> {
        //
        //Read the scenarios
        await this.load();
        //
        //Order the used scenarios by when they were last used, latest first
        const used: Array<saved> = this.list
            .filter(s=>s.last_used !== null)
            .sort((a, b)=>b.last_used!.localeCompare(a.last_used!));
        //
        //The latest one, if any
        const last: saved|undefined = used[0];
        //
        //Show it in the dropdown, and apply it
        this.fill(last?.name ?? '');
        if (last) await this.apply(last.data);
        //
        //Return its name
        return last?.name;
    }
    //
    //The dropdown for choosing a scenario
    get select_element(): HTMLSelectElement|null {
        return document.getElementById('scenarios') as HTMLSelectElement|null;
    }
    //
    //Fill the dropdown with the current list, selecting the given name, e.g.,
    //"(choose a scenario)", "billing", "intake" with "intake" selected
    fill(selected: string): void {
        //
        //Get the dropdown; without it there is nothing to fill
        const select: HTMLSelectElement|null = this.select_element;
        if (!select) return;
        //
        //Start afresh, with an option for choosing nothing
        select.innerHTML = '';
        const blank: HTMLOptionElement = document.createElement('option');
        blank.value = '';
        blank.textContent = '(choose a scenario)';
        select.appendChild(blank);
        //
        //Add an option for each scenario
        for (const s of this.list) {
            const option: HTMLOptionElement = document.createElement('option');
            option.value = s.name;
            option.textContent = s.name;
            select.appendChild(option);
        }
        //
        //Select the given name, if it is in the list
        select.value = this.list.some(s=>s.name === selected) ? selected : '';
    }
    //
    //Report a failure to the user, e.g., "Could not save the scenario: ...".
    //Why not stop: a failed scenario should not stop the page from working
    static fail(action: string, err: unknown): void {
        const message: string = err instanceof Error ? err.message : String(err);
        alert(`Could not ${action}: ${message}`);
    }
    //
    //Connect the toolbar controls and fill the dropdown
    async wire(): Promise<void> {
        //
        //Get the controls
        const save_button: HTMLElement|null = document.getElementById('save');
        const rename_button: HTMLElement|null = document.getElementById('rename_scenario');
        const delete_button: HTMLElement|null = document.getElementById('delete_scenario');
        const select: HTMLSelectElement|null = this.select_element;
        //
        //Save Scenario: ask for a name and save the screen as it is now. The
        //name offered is the scenario chosen in the dropdown, so updating a
        //scenario only needs a confirmation
        if (save_button) {
            save_button.onclick = async (): Promise<void> => {
                //
                //Ask for the name
                const current: string = select?.value ?? '';
                const answer: string|null = prompt('Name of this scenario:', current);
                const name: string = (answer ?? '').trim();
                //
                //A cancelled or empty answer saves nothing
                if (!name) return;
                //
                //The scenario table allows names of up to 50 characters
                if (name.length > 50) {
                    alert('A scenario name can have at most 50 characters.');
                    return;
                }
                //
                //Save it, asking first if a scenario of that name exists
                try {
                    await this.load();
                    const exists: boolean = this.list.some(s=>s.name === name);
                    if (exists && !confirm(`Replace the scenario "${name}" with the screen as it is now?`)) return;
                    await this.save(name);
                    await this.load();
                    this.fill(name);
                }
                catch (err) {
                    scenarios.fail('save the scenario', err);
                }
            };
        }
        //
        //Choosing a scenario applies it and records it as used
        if (select) {
            select.onchange = async (): Promise<void> => {
                //
                //Find the chosen scenario; choosing nothing does nothing
                const name: string = select.value;
                const chosen: saved|undefined = this.list.find(s=>s.name === name);
                if (!chosen) return;
                //
                //Apply it
                await this.apply(chosen.data);
                //
                //Record it as used, so it plays when the page reopens
                try {
                    await this.touch(name);
                }
                catch (err) {
                    scenarios.fail('record the scenario as used', err);
                }
            };
        }
        //
        //Rename Scenario: give the chosen scenario a new name, offering its
        //current name for editing, e.g., "intake" edited to "patient intake"
        if (rename_button) {
            rename_button.onclick = async (): Promise<void> => {
                //
                //A scenario must be chosen first
                const old_name: string = select?.value ?? '';
                if (!old_name) {
                    alert('Choose a scenario to rename first.');
                    return;
                }
                //
                //Ask for the new name, starting from the current one
                const answer: string|null = prompt('New name of this scenario:', old_name);
                const new_name: string = (answer ?? '').trim();
                //
                //A cancelled, empty or unchanged answer renames nothing
                if (!new_name || new_name === old_name) return;
                //
                //The scenario table allows names of up to 50 characters
                if (new_name.length > 50) {
                    alert('A scenario name can have at most 50 characters.');
                    return;
                }
                //
                //Rename it, unless another scenario already has the new name.
                //Why refuse rather than replace: renaming should never lose a
                //scenario; to replace one, save over it instead
                try {
                    await this.load();
                    if (this.list.some(s=>s.name === new_name)) {
                        alert(`A scenario called "${new_name}" already exists. Choose another name.`);
                        return;
                    }
                    await this.rename(old_name, new_name);
                    await this.load();
                    this.fill(new_name);
                }
                catch (err) {
                    scenarios.fail('rename the scenario', err);
                }
            };
        }
        //
        //Delete Scenario: delete the chosen one, after asking
        if (delete_button) {
            delete_button.onclick = async (): Promise<void> => {
                //
                //A scenario must be chosen first
                const name: string = select?.value ?? '';
                if (!name) {
                    alert('Choose a scenario to delete first.');
                    return;
                }
                //
                //Ask before deleting
                if (!confirm(`Delete the scenario "${name}"?`)) return;
                //
                //Delete it and refresh the dropdown
                try {
                    await this.remove(name);
                    await this.load();
                    this.fill('');
                }
                catch (err) {
                    scenarios.fail('delete the scenario', err);
                }
            };
        }
        //
        //Reset: return the screen to its initial mode, whatever the scenario
        const reset_button: HTMLElement|null = document.getElementById('reset_screen');
        if (reset_button) {
            reset_button.onclick = async (): Promise<void> => {
                try {
                    await this.reset();
                }
                catch (err) {
                    scenarios.fail('reset the screen', err);
                }
            };
        }
        //
        //Fill the dropdown
        try {
            await this.load();
            this.fill('');
        }
        catch (err) {
            scenarios.fail('load the scenarios', err);
        }
    }
}
