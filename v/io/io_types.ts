//
//various variants of an input element
export type Iinput =
    | 'text'
    | 'number'
    | 'date'
    | 'datetime-local'
    | 'time'
    | 'email'
    | 'password'
    | 'checkbox' // multiple choice
    | 'radio' //Single choice
    | 'color' //Defines a color picker
    | 'hidden' //A hidden input field
    | 'button'
    | 'submit'
    | 'tel'
    | 'range'; // slider range control
//
//This infomation  is usefull for informing the io system on what element to be expected for
//data collection
export type io_type = Iinput | 'select' | 'textarea' | 'url';