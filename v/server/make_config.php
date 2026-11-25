<?php
//
//Write config.json, the application server's database settings, from schema's
//config.php, so that the credentials are kept in one place and never typed.
//Run it again after the password in config.php changes, e.g.,
//  php make_config.php
//Other settings already in config.json, e.g., "origins" or "port", are kept
require __DIR__ . '/../code/config.php';
//
//Read the existing settings, if any, so that only the database ones change
$file = __DIR__ . '/config.json';
$settings = file_exists($file) ? (json_decode(file_get_contents($file), true) ?? []) : [];
//
//Refresh the settings the Node server needs for the database
$settings['host'] = 'localhost';
$settings['user'] = \mutall\config::username;
$settings['password'] = \mutall\config::password;
$settings['database'] = 'mutall_users';
//
//Write them next to this script, and report without showing them
file_put_contents($file, json_encode($settings, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
echo "config.json written\n";
