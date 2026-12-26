const socket = io();

const regusrinp = document.getElementById('regusrinp');
const regusrerr = document.getElementById('regusrerr');
const regemailinp = document.getElementById('regemailinp');
const regemailerr = document.getElementById('regemailerr');
const regpassinp = document.getElementById('regpassinp');
const regpasserr = document.getElementById('regpasserr');
const regpassinp2 = document.getElementById('regpass2inp');
const regpass2err = document.getElementById('regpass2err');
let emailsent = false;
let currentroom = '';

const vcodeinp = document.getElementById('vcodeinp');
const vcodeerr = document.getElementById('vcodeerr');

const loginusrinp = document.getElementById('loginusrinp');
const loginusrerr = document.getElementById('loginusrerr');
const loginpassinp = document.getElementById('loginpassinp');
const loginpasserr = document.getElementById('loginpasserr');

function allert(message, color = 'gray'){
    if (!message){
        console.log('allert() requires a message');
        return;
    }
    document.querySelectorAll('.allert').forEach(allertt => {
        allertt.remove();
    });
    const allertcont = document.createElement('div');
    allertcont.innerText = message;
    allertcont.className = 'allert';
    allertcont.style.border = "2px solid " + color;
    document.body.appendChild(allertcont);
    allertcont.onclick = () => {
        allertcont.classList.add('r');
        setTimeout(() => {
            allertcont.remove()
        }, 300);
    }
    setTimeout(() => {
        allertcont.classList.add('r');
        setTimeout(() => {
            allertcont.remove()
        }, 300);
    }, 5000);
}

function openpage(page){
    const pages = document.querySelectorAll('.home, .dashboard, .login, .register, .settings, .profile, .chat, .notifications, .partners, .vcode');
    pages.forEach(p => {
        p.classList.remove('s');
    });
    const pagee = document.getElementById(page);
    if (pagee){
        pagee.classList.add('s');
        window.history.pushState({}, '', '/c/' + page);
        if (page == 'home'){
            return;
        }
        if (page == 'register'){
            regusrinp.focus();
            return;
        }
        if (page == 'vcode'){
            vcodeinp.focus();
            return;
        }
        if (page == 'login'){
            loginusrinp.focus();
            return;
        }
        if (page.startsWith('chat')){
            verifykey();
            openchatroom(page.split('chat/')[1] || 'announcements');
            return;
        }
        verifykey();
    } else {
        allert('Page not found: ' + page, 'red');
    }
}

function getcookie(name){
    const cookies = document.cookie.split(';');
    for (const cookie of cookies){
        const [cookiename, cookievalue] = cookie.trim().split('=');
        if (cookiename === name){
            return cookievalue;
        }
    }
    return '';
}

regusrinp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter'){
        register();
    }
});

regemailinp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter'){
        register();
    }
});

regpassinp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter'){
        register();
    }
});

regpassinp2.addEventListener('keydown', (e) => {
    if (e.key === 'Enter'){
        register();
    }
});

function register(){
    const username = regusrinp.value;
    if (!username){
        regusrerr.innerText = 'Username is required';
        regusrerr.style.display = 'block';
        regusrinp.focus();
        allert('Fill in all required fields', 'red');
        return;
    } else {
        regusrerr.innerText = '';
        regusrerr.style.display = 'none';
    }
    const email = regemailinp.value;
    if (!email){
        regemailerr.innerText = 'Email is required';
        regemailerr.style.display = 'block';
        regemailinp.focus();
        allert('Fill in all required fields', 'red');
        return;
    } else {
        regemailerr.innerText = '';
        regemailerr.style.display = 'none';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)){
        regemailerr.innerText = 'Invalid email format';
        regemailerr.style.display = 'block';
        regemailinp.focus();
        allert('Invalid email format', 'red');
        return;
    } else {
        regemailerr.innerText = '';
        regemailerr.style.display = 'none';
    }
    const password = regpassinp.value;
    if (!password){
        regpasserr.innerText = 'Password is required';
        regpasserr.style.display = 'block';
        regpassinp.focus();
        allert('Fill in all required fields', 'red');
        return;
    } else {
        regpasserr.innerText = '';
        regpasserr.style.display = 'none';
    }
    if (password.length < 8){
        regpasserr.innerText = 'Password must be at least 8 characters';
        regpasserr.style.display = 'block';
        regpassinp.focus();
        allert('Password must be at least 8 characters', 'red');
        return;
    } else {
        regpasserr.innerText = '';
        regpasserr.style.display = 'none';
    }
    const password2 = regpassinp2.value;
    if (password !== password2){
        regpass2err.innerText = 'Passwords do not match';
        regpass2err.style.display = 'block';
        regpassinp2.focus();
        allert('Passwords do not match', 'red');
        return;
    } else {
        regpass2err.innerText = '';
        regpass2err.style.display = 'none';
    }
    emailsent = true;
    socket.emit('register', username, email, password, (callback) => {
        if (callback.status === 0){
            allert(callback.msg, 'red');
            emailsent = false;
        } else if (callback.status === 1){
            allert(callback.msg, 'yellow');
        } else if (callback.status === 2){
            allert(callback.msg, 'green');
            openpage('vcode');
        }
    });
}

vcodeinp.oninput = () => {
    vcodeerr.innerText = '';
    vcodeerr.style.display = 'none';
    vcodeinp.value = vcodeinp.value.toUpperCase();
}

vcodeinp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter'){
        vcode();
    }
});
function vcode(){
    const vcode = vcodeinp.value;
    if (!vcode){
        vcodeerr.innerText = 'Enter code to continue';
        vcodeerr.style.display = 'block';
        vcodeinp.focus();
        allert('Fill in all required fields', 'red');
        return;
    } else {
        vcodeerr.innerText = '';
        vcodeerr.style.display = 'none';
    }
    socket.emit('vcode', vcode, (callback) => {
        if (callback.status === 0){
            allert(callback.msg, 'red');
        } else if (callback.status === 1){
            allert(callback.msg, 'yellow');
        } else if (callback.status === 2){
            document.cookie = `sessionkey=${callback.key}; Max-Age=864000`; // 10 days
            allert(callback.msg, 'green');
            openpage('dashboard');
        }
    });
}

loginusrinp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter'){
        loginpassinp.focus();
    }
});

loginpassinp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter'){
        login();
    }
});

function login(){
    const username = loginusrinp.value;
    if (!username){
        loginusrerr.innerText = 'Username is required';
        loginusrerr.style.display = 'block';
        loginusrinp.focus();
        allert('Fill in all required fields', 'red');
        return;
    } else {
        loginusrerr.innerText = '';
        loginusrerr.style.display = 'none';
    }
    const password = loginpassinp.value;
    if (!password){
        loginpasserr.innerText = 'Password is required';
        loginpasserr.style.display = 'block';
        loginpassinp.focus();
        allert('Fill in all required fields', 'red');
        return;
    } else {
        loginpasserr.innerText = '';
        loginpasserr.style.display = 'none';
    }
    socket.emit('login', username, password, (callback) => {
        if (callback.status === 0){
            allert(callback.msg, 'red');
        } else if (callback.status === 1){
            allert(callback.msg, 'yellow');
        } else if (callback.status === 2){
            document.cookie = `sessionkey=${callback.key}; Max-Age=864000`; // 10 days
            allert(callback.msg, 'green');
            openpage('dashboard');
        }
    });
}

function verifykey(redirect = true){
    return new Promise((resolve, reject) => {
        const key = getcookie('sessionkey');
        if (!key){
            allert('No session key found', 'red');
            if (redirect){
                openpage('login');
            }
            resolve(false);
            return;
        }
        socket.emit('verifykey', key, (callback) => {
            if (callback.status === 0){
                allert(callback.msg, 'red');
                if (redirect){
                    openpage('login');
                }
                resolve(false);
                return;
            } else if (callback.status === 1){
                allert(callback.msg, 'yellow');
                document.cookie = `sessionkey=; Max-Age=0`;
                if (redirect){
                    openpage('login');
                }
                resolve(false);
                return;
            } else if (callback.status === 2){
                document.cookie = `sessionkey=${key}; Max-Age=864000`; // 10 days
                resolve(true);
            }
        });
    });
}

async function openchatroom(room){
    await verifykey();
    if (!room){
        allert('No room specified', 'red');
        return;
    }
    const chatcont = document.getElementById('chatcont');
    chatcont.innerHTML = '';
    allert('Joining room: ' + room, 'yellow');
    if (currentroom){
        allert('Leaving room: ' + currentroom, 'yellow');
        socket.emit('leaveroom', currentroom, (callback) => {
            if (callback.status === 0){
                allert(callback.msg, 'red');
            } else if (callback.status === 1){
                allert(callback.msg, 'yellow');
            } else if (callback.status === 2){
                allert(callback.msg, 'green');
            }
        });
    }
    socket.emit('joinroom', room, (callback) => {
        if (callback.status === 0){
            allert(callback.msg, 'red');
        } else if (callback.status === 1){
            allert(callback.msg, 'yellow');
        } else if (callback.status === 2){
            allert(callback.msg, 'green');
            getchatmessages(room);
            window.history.pushState({}, '', '/c/chat/' + room);
            currentroom = room;
        }
    });

}

function getchatmessages(room){
    socket.emit('get-msgs', room, (callback) => {
        if (callback.status === 0){
            allert(callback.msg, 'red');
        } else if (callback.status === 1){
            allert(callback.msg, 'yellow');
        } else if (callback.status === 2){
            const chatcont = document.getElementById('chatcont');
            chatcont.classList.add('s');
            chatcont.innerHTML = '';
            for (const message of callback.messages) {
                addmessage(message);
            }
        }
    });
}

socket.on('chat-msg', (message) => {
    addmessage(message);
});

function addmessage(message){
    const chatcont = document.getElementById('chatcont');
    if (chatcont){
        if (message){
            const is_bottom = chatcont.scrollHeight - chatcont.scrollTop === chatcont.clientHeight;
            const { sender, rank, fromdiscord, timestamp, content, level,  } = message;
            const msgcont = document.createElement('div');
            msgcont.className = 'chat-msg-cont';
            chatcont.appendChild(msgcont);
            const chatsendercont = document.createElement('div');
            chatsendercont.className = 'chat-sender-cont';
            msgcont.appendChild(chatsendercont);
            const chatsender = document.createElement('div');
            chatsender.className = 'chat-msg-sender';
            chatsender.innerText = `[${senderrank || 'RANK'}][LVL ${level || 0}]${sender || 'UNKNOWN SENDER'} ${ fromdiscord ? '<img src="/fromdiscord.png" width=10px height=10px>' : ''}`;
            chatsendercont.appendChild(chatsender);
            const chattimestamp = document.createElement('div');
            chattimestamp.className = 'chat-timestamp';
            chattimestamp.innerText = new Date(timestamp).toLocaleTimeString() || new Date().toLocaleTimeString();
            chatsendercont.appendChild(chattimestamp);
            const chatcontentcont = document.createElement('div');
            chatcontentcont.className = 'chat-sender-cont';
            msgcont.appendChild(chatcontentcont);
            const chatcontenttimestamp = document.createElement('div');
            chatcontenttimestamp.className = 'chat-timestamp';
            chatcontenttimestamp.innerText = '|-';
            chatcontentcont.appendChild(chatcontenttimestamp);
            const chatcontent = document.createElement('div');
            chatcontent.className = 'chat-msg-content';
            chatcontent.innerText = content;
            chatcontentcont.appendChild(chatcontent);
            if (is_bottom){
                chatcont.scrollTop = chatcont.scrollHeight;
            }
        }
    }
}

socket.on('connect', () => {
    console.log('socket connected');
    allert('socket connected', 'green');
})

socket.on('disconnect', () => {
    console.log('socket disconnected');
    allert('socket disconnected', 'red');
})

const url = new URL(window.location.href);
verifykey(false);

socket.on('connect', () => {
    const path = url.pathname;
    allert('Path: ' + path, 'gray');
    if (path.startsWith('/c/')){
        const page = path.split('/c/')[1];
        if (page.startsWith('chat')){
            const room = page.split('chat/')[1] || 'announcements';
            openchatroom(room);
            return;
        }
        if (page){
            openpage(page);
        }
    } else {
        openpage('home');
    }
});