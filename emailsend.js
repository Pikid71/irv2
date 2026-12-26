const emailjs = require('@emailjs/nodejs');

async function sendcode(username, vcode, email, callback) {
    try{
        emailjs.send(
            'infrared-otp',
            'ir-beta',
            {
                username: username,
                vcode: vcode,
                email: email.toLowerCase()
            },
            {
                publicKey: process.env.EMAILJS_PUBLIC_KEY,
                privateKey: process.env.EMAILJS_PRIVATE_KEY
            }
        ).then(() => {
            console.log(username, email.toLowerCase(), vcode);
            callback({ status: 2, msg: 'Verification code sent to email' });
        }).catch((e) => {
            console.log('Error sending email:', e);
            callback({ status: 0, msg: 'Error sending email: ' + e.text || 'Unknown error' });
        })
    } catch (error) {
        console.log('Error sending email:', error);
        callback({ status: 0, msg: 'Error sending email: ' + error.message || 'Unknown error' });
    }
}
console.log('Emailer imported successfully');
module.exports = { sendcode };