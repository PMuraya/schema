#!/bin/bash
#
#Set up nginx and pm2 for the mutall apps under /pmuraya on mutall.co.ke. Run
#it once, as root, from anywhere, e.g.,
#  sudo bash /home/mutall/projects/pmuraya/schema/v/server/nginx/setup_root.sh
#Why root: only root may change nginx, restart root's pm2 apps and register a
#service that starts at boot. It is safe to run again: each step checks first
set -euo pipefail
#
#The files this script works with, e.g., the site's nginx file and rapalla's
#push demo, which moves from port 3000 to 3001 to free 3000 for the mutall
#server
here="$(cd "$(dirname "$0")" && pwd)"
site=/etc/nginx/sites-enabled/mutall.co.ke
backup=/etc/nginx/mutall.co.ke.bak_2026_11_27
rapalla=/home/mutall/projects/pmuraya/rapalla
server_dir="$(cd "$here/.." && pwd)"
#
#Print a step's heading, e.g., "== Copy the nginx snippets"
step() {
    echo
    echo "== $*"
}
#
#Put the site's nginx file back as it was, e.g., after a failed nginx -t. Why
#cat, not cp: the file is hard linked to sites-available, and cat keeps the link
restore_site() {
    cat "$backup" > "$site"
    echo "The site's nginx file is restored; nothing else was changed"
}
#
#Make sure this runs as root
if [ "$(id -u)" != 0 ]; then
    echo "Run it with sudo, e.g., sudo bash $0"
    exit 1
fi
#
#Back up the site's nginx file, outside sites-enabled, since nginx loads every
#file there, e.g., /etc/nginx/mutall.co.ke.bak_2026_11_27
step "Back up $site to $backup"
if [ ! -e "$backup" ]; then
    cp -p "$site" "$backup"
fi
#
#Copy the rules for /pmuraya and /app_server into nginx's snippets folder
step "Copy pmuraya.conf and pmuraya_app.conf to /etc/nginx/snippets"
install -m 644 "$here/pmuraya.conf" "$here/pmuraya_app.conf" /etc/nginx/snippets/
#
#Include the rules in the https server block, just before rapalla's own
#locations, and point rapalla's proxy at port 3001. Why a temporary file then
#cat: it keeps the hard link to sites-available
step "Include snippets/pmuraya.conf in the site, and move rapalla's proxy to 3001"
tmp="$(mktemp)"
cp "$site" "$tmp"
if ! grep -q "include snippets/pmuraya.conf;" "$tmp"; then
    sed -i 's#^\([[:space:]]*\)location = /pmuraya/rapalla {#\1include snippets/pmuraya.conf;\n\n&#' "$tmp"
fi
sed -i '/location \^~ \/pmuraya\/rapalla\//,/}/ s#127\.0\.0\.1:3000/#127.0.0.1:3001/#' "$tmp"
if ! grep -q "include snippets/pmuraya.conf;" "$tmp"; then
    echo "Could not find rapalla's location in $site to place the include; nothing changed"
    rm -f "$tmp"
    exit 1
fi
cat "$tmp" > "$site"
rm -f "$tmp"
#
#Test the new configuration before anything else changes, e.g., a typo in a
#snippet. On failure, put the site back and stop
step "Test the nginx configuration"
if ! nginx -t; then
    restore_site
    exit 1
fi
#
#Restart rapalla's push demo on port 3001, under root's pm2 as before. Why
#HOME and PM2_HOME: sudo may keep the caller's home, which would reach mutall's
#pm2 instead of root's
step "Restart rapalla's push_demo on port 3001 (root's pm2)"
export HOME=/root
export PM2_HOME=/root/.pm2
cd "$rapalla"
pm2 delete push_demo || true
PORT=3001 pm2 start ecosystem.config.cjs --env production
pm2 save
#
#Reload nginx, now that rapalla listens on 3001
step "Reload nginx"
systemctl reload nginx
#
#Keep mutall's old saved pm2 list, from 2023 (archihub and iptest), before it is
#replaced. Why: pm2 save below overwrites it, and pm2 would otherwise bring
#those old apps back at the next boot
step "Keep mutall's old pm2 list as ~/.pm2/dump.pm2.bak_2026_11_27"
if [ -e /home/mutall/.pm2/dump.pm2 ] && [ ! -e /home/mutall/.pm2/dump.pm2.bak_2026_11_27 ]; then
    cp -p /home/mutall/.pm2/dump.pm2 /home/mutall/.pm2/dump.pm2.bak_2026_11_27
fi
#
#Start the mutall application server under the mutall user, now that port 3000
#is free, and save it as the only app pm2 brings back after a reboot
step "Start mutall_server on port 3000 (mutall's pm2)"
export HOME=/home/mutall
export PM2_HOME=/home/mutall/.pm2
sudo -u mutall -H env PM2_HOME=/home/mutall/.pm2 bash -c "cd '$server_dir' && (pm2 describe mutall_server > /dev/null 2>&1 && pm2 restart mutall_server --update-env || pm2 start ecosystem.config.cjs --env production) && pm2 save --force"
#
#Make mutall's pm2 start at boot, as the systemd service pm2-mutall, which
#exists but is disabled
step "Register mutall's pm2 to start at boot"
env PATH="$PATH:/usr/local/bin" pm2 startup systemd -u mutall --hp /home/mutall
#
#Show the result: both pm2 lists, and the ports
step "Done. Check:"
PM2_HOME=/root/.pm2 HOME=/root pm2 list
sudo -u mutall -H env PM2_HOME=/home/mutall/.pm2 pm2 list
ss -ltnp | grep -E ":300[01]\b" || true
