//The pm2 configuration of the mutall application server. Start it from this
//folder with:
//  pm2 start ecosystem.config.cjs --env production
//The .cjs ending is needed because package.json declares "type": "module"
module.exports = {
    apps: [{
        //
        //The name shown by pm2 list, pm2 logs mutall_server, etc.
        name: "mutall_server",
        script: "server.js",
        cwd: __dirname,
        //
        //One process: the loaded app classes are kept in its memory
        exec_mode: "fork",
        instances: 1,
        //
        //Restart after a crash, waiting longer after each quick failure. Why:
        //the server must never stay down, but a crash loop must not hog the CPU
        autorestart: true,
        exp_backoff_restart_delay: 200,
        min_uptime: "30s",
        max_memory_restart: "300M",
        //
        //Never watch files: apps are reloaded by the server itself on request
        watch: false,
        merge_logs: true,
        time: true,
        env: {
            PORT: 3000
        },
        env_production: {
            NODE_ENV: "production",
            PORT: 3000
        }
    }]
};
