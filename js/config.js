/* ==========================================================================
   Portfolio configuration
   --------------------------------------------------------------------------
   Contact form + freelance inquiry form — Web3Forms (https://web3forms.com)
     Both forms send messages through Web3Forms, which emails them to the
     address that owns the access key (use nnandhana96@gmail.com).

     contactAccessKey:
       REQUIRED. Create a free access key at https://web3forms.com/#start
       with nnandhana96@gmail.com. Web3Forms emails the key to that inbox.
       Copy the key here. The key is meant to be public, so it is safe in
       this file.

     contactEndpoint:
       Web3Forms submit URL. Keep the default unless you switch services.

     While contactAccessKey is empty, the form validates input and offers a
     real "Open in email app" (mailto) button. It never shows a fake success.

     The form sends:
       POST https://api.web3forms.com/submit
       Content-Type: application/json
       Accept: application/json
       {
         "access_key": "...",
         "name": "...", "email": "...", "subject": "...", "message": "...",
         "from_name": "Nandhana R Portfolio", "replyto": "...",
         "botcheck": false
       }
     Web3Forms replies with JSON {"success": true|false, "message": "..."}.
     The site shows success only when the reply has success: true.
   ========================================================================== */

window.PORTFOLIO_CONFIG = {
  contactEndpoint: "https://api.web3forms.com/submit",
  contactAccessKey: "efb01a25-26b4-4ecc-acf0-d1958a527daa"
};
