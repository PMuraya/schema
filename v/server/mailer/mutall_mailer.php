<?php
//
//The mailer of a hosted site, e.g., mutall.co.ke: it sends emails, e.g., a new
//password from the authoriser's "Forgot password" section, through Gmail's
//SMTP server. Copy it to schema/v/code/mutall_mailer.php on the host. Why this
//copy: it holds no login. The login is in mail_login.php beside it, written
//by schema/v/server/set_mail_login.php, which tests it first
namespace mutall;
//
//The PHPMailer classes, installed by composer in schema/v/mailer
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\SMTP;
use PHPMailer\PHPMailer\Exception;
//
//Load PHPMailer, wherever the request runs from, e.g.,
//schema/v/mailer/vendor/autoload.php for schema/v/code/mutall_mailer.php
include_once __DIR__ . '/../mailer/vendor/autoload.php';
//
//The mailer that sends emails to users through an SMTP server, e.g.,
//(new mutall_mailer())->send_email("kamau@gmail.com", "Password recovery", "...")
class mutall_mailer extends PHPMailer {
    //
    //Create the mailer, ready to send. Why true: PHPMailer then throws an
    //exception when sending fails, so send_email() can report it
    function __construct() {
        //
        //Ask PHPMailer to throw exceptions on failure
        parent::__construct(true);
        //
        //Read the login, e.g., ['address' => 'mutalldata@gmail.com',
        //'password' => '...']
        $login = self::read_login();
        //
        //Set up the SMTP server
        $this->server_config($login);
        //
        //Set up who the emails come from
        $this->set_source_addresses($login);
    }
    //
    //The mailer's login, from mail_login.php beside this file, e.g.,
    //['address' => 'mutalldata@gmail.com', 'password' => '...']. Why a .php
    //file: the web server runs it and prints nothing, while a .json file would
    //be served as text
    static function read_login(): array {
        //
        //The file with the login
        $file = __DIR__ . '/mail_login.php';
        //
        //It must exist: set_mail_login.php writes it
        if (!file_exists($file)) {
            throw new \Exception("The mailer has no login; run schema/v/server/set_mail_login.php on the server");
        }
        //
        //Return the login it holds
        return require $file;
    }
    //
    //Set up Gmail's SMTP server with the given login, e.g., smtp.gmail.com:587
    //with TLS. Why an app password: Gmail refuses an account's own password
    //from programs
    private function server_config(array $login): void {
        //
        //No debugging output: it would end up in the page's reply
        $this->SMTPDebug = SMTP::DEBUG_OFF;
        //
        //Send through SMTP, with a login
        $this->isSMTP();
        $this->Host = 'smtp.gmail.com';
        $this->SMTPAuth = true;
        //
        //The login, e.g., "mutalldata@gmail.com" and its app password
        $this->Username = $login['address'];
        $this->Password = $login['password'];
        //
        //Encrypt with STARTTLS, on port 587
        $this->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $this->Port = 587;
    }
    //
    //Set who the emails come from, and where replies go, e.g.,
    //"MUTALL DATA" <mutalldata@gmail.com>
    private function set_source_addresses(array $login): void {
        //
        //The sender
        $this->setFrom($login['address'], "MUTALL DATA");
        //
        //Replies go back to the sender
        $this->addReplyTo($login['address'], "Reply");
    }
    //
    //Send an email to one receiver, returning "ok", or the error otherwise,
    //e.g., send_email("kamau@gmail.com", "Password recovery", "Dear kamau, ...",
    //"Mutall Data") gives "ok". The arguments are those the authoriser passes
    public function send_email(
        //
        //The receiver's address, e.g., "kamau@gmail.com"
        string $receiver,
        //
        //The subject, e.g., "Password recovery"
        string $subject,
        //
        //The body, e.g., "Dear kamau, your new password is ..."
        string $body,
        //
        //The receiver's name, e.g., "Mutall Data"
        string $name = "",
        //
        //A file to attach, if any, e.g., "/tmp/report.pdf"
        ?string $attachment = null,
        //
        //Whether the body is HTML
        bool $is_html = false
    ): string {
        //
        //Catch any failure, so that it is reported rather than hidden
        try {
            //
            //Address, subject and body
            $this->addAddress($receiver, $name);
            $this->isHTML($is_html);
            $this->Subject = $subject;
            $this->Body = $body;
            $this->AltBody = "";
            //
            //The attachment, if there is one
            if (!is_null($attachment)) {
                $this->addAttachment($attachment);
            }
            //
            //Send it. Why check the result: send() may return false without
            //throwing, e.g., when exceptions are switched off
            if (!$this->send()) {
                return "Error sending mail: " . $this->ErrorInfo;
            }
            return "ok";
        } catch (Exception $e) {
            //
            //Report PHPMailer's error, e.g., "SMTP Error: Could not authenticate."
            return "Error sending mail: " . $e->getMessage();
        }
    }
}
