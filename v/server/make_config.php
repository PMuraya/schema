<?php
//
//Write config.json, the application server's database settings, from schema's
//config.php, so that the credentials are kept in one place and never typed.
//Run it again after the password in config.php changes, e.g.,
//  php make_config.php
require __DIR__ . '/../code/config.php';
//
//Collect the settings the Node server needs
$settings = [
    'host' => 'localhost',
    'user' => \mutall\config::username,
    'password' => \mutall\config::password,
    'database' => 'mutall_users'
];
//
//Write them next to this script, and report without showing them
file_put_contents(__DIR__ . '/config.json', json_encode($settings, JSON_PRETTY_PRINT));
echo "config.json written\n";
