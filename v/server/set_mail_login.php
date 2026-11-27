<?php
//
//Set the Gmail login of the site's mailer, e.g., the "MUTALL DATA" account
//that sends the authoriser's password emails. Run it in a terminal on the
//server, e.g.,
//  php /home/mutall/projects/pmuraya/schema/v/server/set_mail_login.php
//It asks for the address and the app password (not shown as you type), tests
//the login with Gmail, sending nothing, and only then writes
//schema/v/code/mail_login.php. Why a script: the password is typed once, by
//its owner, and never appears in a chat, a command line or a log
//
//Refuse to run from the web: this folder is denied, but be sure
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit;
}
//
//The mailer's folder, e.g., /home/mutall/projects/pmuraya/schema/v/code
$code_dir = realpath(__DIR__ . '/../code');
//
//Load PHPMailer, as the mailer does
require $code_dir . '/../mailer/vendor/autoload.php';
//
//Ask for a line of text, showing it as typed, e.g., the Gmail address
function ask(string $prompt): string {
    echo $prompt;
    return trim((string) fgets(STDIN));
}
//
//Ask for a secret, without showing it as typed, e.g., the app password. Why
//stty: it turns the terminal's echo off, and back on afterwards
function ask_hidden(string $prompt): string {
    echo $prompt;
    shell_exec('stty -echo');
    $answer = trim((string) fgets(STDIN));
    shell_exec('stty echo');
    echo "\n";
    return $answer;
}
//
//Test a Gmail login, sending nothing, e.g., test_login("mutalldata@gmail.com",
//"abcd efgh ijkl mnop") gives "ok", or the error otherwise
function test_login(string $address, string $password): string {
    $mail = new PHPMailer\PHPMailer\PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = 'smtp.gmail.com';
    $mail->SMTPAuth = true;
    $mail->Username = $address;
    $mail->Password = $password;
    $mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
    $mail->Port = 587;
    $mail->Timeout = 20;
    try {
        $mail->smtpConnect();
        $mail->smtpClose();
        return "ok";
    } catch (Throwable $e) {
        return $e->getMessage();
    }
}
//
//Ask for the login. Why remove spaces: Google shows an app password in groups
//of four, e.g., "abcd efgh ijkl mnop"
$address = ask("Gmail address that sends the emails, e.g., mutalldata@gmail.com: ");
$password = str_replace(' ', '', ask_hidden("Its app password (not shown as you type): "));
//
//Check the answers look right
if (!filter_var($address, FILTER_VALIDATE_EMAIL) || $password === '') {
    echo "An email address and a password are both needed; nothing was changed\n";
    exit(1);
}
//
//Test the login with Gmail before saving anything
echo "Testing the login with Gmail...\n";
$result = test_login($address, $password);
if ($result !== "ok") {
    echo "Gmail refused the login: $result\nNothing was changed. Check the address, and that the password is an App Password\n";
    exit(1);
}
//
//Write the login for the mailer, readable by the web server, which runs it
$file = $code_dir . '/mail_login.php';
$content = "<?php\n//\n//The mailer's Gmail login, written by schema/v/server/set_mail_login.php.\n//Not in git; never copy it into a chat\nreturn " . var_export(['address' => $address, 'password' => $password], true) . ";\n";
file_put_contents($file, $content);
chmod($file, 0644);
echo "The login works and is saved in $file\n";
