//
//The signed-in user of an application, with the welcome, login and logout
//buttons that go with it. Why a module of its own: the slimmed schema.ts no
//longer carries it, yet the authoriser and the apps that sign in through it,
//e.g., the tracker, still share it
import { view, mutall_error } from "./schema.js";
//
//The signed-in user of an application. It shows a welcome message and a logout
//button if the user's data is known; otherwise a login button that opens the
//authoriser in a popup
export class user extends view {
    authoriser_url;
    iuser;
    //
    //Key for saving a user to the local storage
    static user_key = "last_logged_in_user";
    //
    //The local storage key of the user logged in to the given database, e.g.,
    //"last_logged_in_user/tracker_current"; the shared key if there is no
    //database. Why one key per database: every app on a site, e.g.,
    //mutall.co.ke, shares the local storage, and the user number differs per
    //app, e.g., intern 21 in the tracker is user 1361 in mutall_users
    static storage_key(dbname) {
        return dbname === undefined ? user.user_key : `${user.user_key}/${dbname}`;
    }
    //
    //The welcome message
    welcome_button;
    //
    //The login button
    login_button;
    //
    //The logout button
    logout_button;
    //
    //Place holder for the user's photo
    avator;
    //
    //The roles that this user plays in the application that they are logged in
    role_ids;
    //
    //Create the user, given where the authoriser is, e.g., the authoriser_url
    //exported by authoriser.ts. If the user's data is not given, it is read from
    //the local storage, where the last login left it
    constructor(authoriser_url, iuser, parent, options) {
        super(parent, options);
        this.authoriser_url = authoriser_url;
        this.iuser = iuser;
        //
        //If the user's data is not given, try the local storage
        if (!iuser)
            this.iuser = this.get_iuser_from_storage();
        //
        //Create the proxy element of this user under its anchor. It holds the
        //welcome, login and logout buttons
        const proxy = this.create_element('div', this.anchor);
        //
        //If the user's data is available, welcome the user and get ready to
        //logout...
        if (this.iuser)
            this.welcome(proxy);
        //
        //...otherwise invite the user to login
        else
            this.invite(proxy);
    }
    //
    //Log out the user, by forgetting them and reloading the page
    logout() {
        //
        //Clear the user of this application's database from the local storage,
        //e.g., "last_logged_in_user/tracker_current"
        window.localStorage.removeItem(user.storage_key(this.search_option('dbname')));
        //
        //Reload the page
        window.location.reload();
    }
    //
    //Welcome the user and prepare to logout, e.g., "Peter Muraya" beside a
    // Logout button. Why just the name: it is short enough for a phone's header
    welcome(proxy) {
        //
        //Create the welcome message
        const welcome = this.create_element('div', proxy, {});
        this.create_element('span', proxy);
        //
        //Place holder for the user's photo
        this.avator = this.create_element('div', proxy, { id: 'avator' });
        //
        //Show the user's name, e.g., "Peter Muraya", as text (never as markup),
        // and say what it means on hovering
        welcome.textContent = this.iuser.name;
        welcome.title = `Signed in as ${this.iuser.name}`;
        //
        //Remove the login button, if it exists
        if (this.login_button)
            this.login_button.remove();
        //
        //Create the logout button
        this.logout_button = this.create_element('button', proxy, { textContent: 'Logout' });
        this.logout_button.onclick = () => this.logout();
    }
    //
    //Invite the user to login, with a button that opens the authoriser
    invite(proxy) {
        //
        //Create the login button
        this.login_button = this.create_element('button', proxy, { textContent: 'Login' });
        //
        //On clicking it, authorise the user, then reload the page
        this.login_button.onclick = async () => {
            //
            //Do the authorisation
            const iuser = await this.get_iuser_from_popup();
            //
            //Discontinue if the authorisation was aborted
            if (!iuser)
                throw new mutall_error("Authorisation aborted");
            //
            //Save the user's data and welcome them
            this.iuser = iuser;
            this.welcome(proxy);
            //
            //Reload the page, so that it is repainted for this user
            window.location.reload();
        };
    }
    //
    //The data of the last user logged in to this application's database, from
    //the local storage, e.g., intern 21 for the tracker's tracker_current;
    //undefined if nobody is logged in to it
    get_iuser_from_storage() {
        //
        //The database of this application, e.g., "tracker_current"
        const dbname = this.search_option('dbname');
        //
        //Read the stored user, as text
        const iuser_str = window.localStorage.getItem(user.storage_key(dbname));
        //
        //Discontinue if no user is logged in
        if (!iuser_str)
            return;
        //
        //Parse the user's data
        const stored = JSON.parse(iuser_str);
        //
        //Ignore a user of another database, e.g., a mutall_users number saved
        //by another app. Why: the number would be taken for this app's own
        return dbname === undefined || stored.dbname === dbname ? stored : undefined;
    }
    //
    //Open the authoriser in a popup and return the user data it posts back;
    //undefined if the user closes the popup
    async get_iuser_from_popup() {
        //
        //Set the popup window size and position
        const features = "width=500,height=500,top=100,left=400";
        //
        //Open the authoriser in a popup window; abort if that fails
        const popup = window.open(this.authoriser_url, '_blank', features);
        if (!popup)
            throw new mutall_error(`Window opening failed for URL: ${this.authoriser_url}`);
        //
        //Expose this user on the current window, so that the popup can search
        //this application's view hierarchy, e.g., for the database
        window.view = this;
        //
        //Wait for the popup window to post the user's data
        const result = await new Promise((resolve, reject) => {
            //
            //Accept the message only from this origin, then close the popup
            const message_handler = (evt) => {
                //
                //Reject a message from another origin
                if (evt.origin !== window.location.origin)
                    reject(`Message from unexpected origin: ${evt.origin}`);
                //
                //Stop listening, resolve with the posted data and close the popup
                window.removeEventListener("message", message_handler);
                resolve(evt.data);
                popup.close();
            };
            window.addEventListener("message", message_handler, false);
            //
            //If the user closes the popup window, resolve with no result
            popup.onclose = () => resolve(undefined);
        });
        //
        //Ensure the popup is closed
        if (!popup.closed)
            popup.close();
        //
        return result;
    }
}
//
//The nearest user in the view hierarchy of the given view, i.e., the first
//ancestor (or the view itself) with a user property, e.g., the tracker's user
//when searching from one of its nodes; undefined if there is none
export function search_user(start) {
    //
    //Climb the view hierarchy, testing each view for a user property
    for (let v = start; v; v = v.parent) {
        //
        //Return the user, if this view has one
        const candidate = v.user;
        if (candidate instanceof user)
            return candidate;
    }
    //
    //No user was found
    return undefined;
}
