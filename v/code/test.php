<?php
namespace mutall;
//
//Catch all errors, including warnings.
\set_error_handler(function($errno, $errstr, $errfile, $errline /*, $errcontext*/) {
    throw new \ErrorException($errstr, 0, $errno, $errfile, $errline);
});
//
//The schema is the base of all our applications; it is primarily used for
//supporting the database class. 
include_once $_SERVER['DOCUMENT_ROOT'].'/schema/v/code/schema.php';
include_once $_SERVER['DOCUMENT_ROOT'].'/schema/v/code/questionnaire.php';
include_once $_SERVER['DOCUMENT_ROOT'].'/schema/v/code/path.php';
//
//Define the location of the post file
$post = $_SERVER['DOCUMENT_ROOT'].'/schema/v/code/post.json';

$db = new database('school');
echo "<pre>".json_encode($db->entities['school'], JSON_PRETTY_PRINT)."</pre>";
//
