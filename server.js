// path: /ir-beta/server.js

require('./addons');
const emailjs = require('./emailsend');

require('dotenv').config({ quiet: true });
const PORT = process.env.PORT;
const MONGODB_URI = process.env.MONGODB_URI;

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const bcrypt = require('bcrypt');

const crypto = require('crypto');

const { MongoClient } = require('mongodb');
const mgclient = new MongoClient(MONGODB_URI);

async function cn() {
  try {
    await mgclient.connect();
    console.log('Database connected');
  } catch (err) {
    console.log('Error connecting to Database:', err);
  }
}

async function getkey() {
  return crypto.randomBytes(32).toString('hex');
}

async function createuser(usersdb, username, pass_hash, email, sessionkey) {
  await usersdb.insertOne({
    username: username.toLowerCase(),
    pass_hash: pass_hash,
    email: email.toLowerCase(),
    rank: 'new-user',
    level: 0,
    keys: [ `${await bcrypt.hash(sessionkey, 10)}.expires:${Date.now() + 864000}` ], //10 days expire
    created_at: new Date()
  })
}

async function send_msg_sys(io, msg, timestamp, room) {
  if (!msg) {
    return;
  }
  if (room) {
    io.to(room).emit('chat-msg', { sender: 'System', content: msg, timestamp: timestamp || new Date() });
    console.log(`System message sent to room ${room}: ${msg}`);
  } else {
    io.emit('chat-msg', { sender: 'System', content: msg, timestamp: timestamp || new Date() });
    console.log(`System message sent to all rooms: ${msg}`);
  }
}

async function send_msg(io, socket, room, sender, msg, timestamp) {
  if (!socket.username) {
    send_msg_sys(socket, 'You must be logged in to send messages', timestamp);
    return;
  }
  const user = await mgclient.db('ir-beta').collection('users').findOne({ username: socket.username });
  if (!user) {
    send_msg_sys(socket, 'User not found', timestamp);
    return;
  }
  if (!msg) {
    send_msg_sys(socket, 'Message cannot be empty', timestamp);
    return;
  }
  io.to(room || 'general').emit('chat-msg', { sender: user.username, rank: user.rank, level: user.level, content: msg || 'empty message', timestamp: timestamp || new Date() });
  console.log(`Message sent to room ${room || 'general'} by ${user.username}: ${msg || 'empty message'}`);
}

async function main() {
  await cn()
  const database = mgclient.db('ir-beta');
  const users = database.collection('users')
  const pendingusers = database.collection('pendingusers')

  app.use(express.static(path.join(__dirname, 'public')));


  const online = []

  io.on('connection', (socket) => {
    online.push(socket.id);
    console.log('connected:', socket.id, ' || total:', online.length);

    socket.on('register', async (username, email, password, callback) => {
      const exists = await users.findOne({ username: username.toLowerCase() });
      if (exists) {
        callback({ status: 0, msg: 'Username already exists' });
        return;
      }
      const emailexists = await users.findOne({ email: email.toLowerCase() });
      if (emailexists) {
        callback({ status: 0, msg: 'Email already exists' });
        return;
      }

      const pendemail = await pendingusers.findOne({ email: email.toLowerCase() });
      if (pendemail) {
        if (pendemail.username === username.toLowerCase()) {
          if (pendemail.expires < Date.now()) {
            await pendingusers.deleteOne({ email: email.toLowerCase() });
          } else {
            callback({ status: 1, msg: 'Verification email was already sent. Check your inbox and spam. You can retry in ' + (pendemail.expires - Date.now())/1000 + ' seconds' });
            return;
          }
        } else {
          if (pendemail.expires < Date.now()) {
            await pendingusers.deleteOne({ email: email.toLowerCase() });
          } else {
            callback({ status: 1, msg: 'Email is regestering to another Username. If that was you, the email will be unlocked in ' + (pendemail.expires - Date.now())/1000 + 'seconds' });
            return;
          }
        }
      }
      if (!password || password.length < 8) {
        callback({ status: 0, msg: 'Password must be at least 8 characters long' });
        return;
      }

      const passhash = await bcrypt.hash(password, 10);
      const vcode = crypto.randomBytes(3).toString('hex').toUpperCase();
      const expires = Date.now() + 600000; // 10 minutes

      await pendingusers.insertOne({ username: username.toLowerCase(), email: email.toLowerCase(), pass_hash: passhash, vcode: vcode, expires: expires });
      await emailjs.sendcode(username, vcode, email, callback);
    });

    socket.on('vcode', async (vcode, callback) => {
      const pendinguser = await pendingusers.findOne({ vcode: vcode.toUpperCase() });
      if (!pendinguser) {
        callback({ status: 0, msg: 'Invalid verification code' });
        return;
      }
      if (pendinguser.expires < Date.now()) {
        await pendingusers.deleteOne({ vcode: vcode.toUpperCase() });
        callback({ status: 0, msg: 'Verification code has expired' });
        return;
      }
      const key = await getkey();
      await createuser(users, pendinguser.username, pendinguser.pass_hash, pendinguser.email, key);
      await pendingusers.deleteMany({ vcode: vcode.toUpperCase() });
      callback({ status: 2, msg: 'Account created successfully', key: key });
    });

    socket.on('login', async (username, password, callback) => {
      const user = await users.findOne({ username: username.toLowerCase() });
      if (!user) {
        callback({ status: 0, msg: 'Invalid Username' });
        return;
      }
      const passmatch = await bcrypt.compare(password, user.pass_hash);
      if (!passmatch) {
        callback({ status: 0, msg: 'Invalid Password' });
        return;
      }
      if (!Array.isArray(user.keys)) {
        await users.updateOne({ username: username.toLowerCase() }, { $set: { keys: [] } });
      }
      const key = await getkey();
      await users.updateOne({ username: username.toLowerCase() }, { $set: { socketid: socket.id } });
      callback({ status: 2, msg: 'Login successful', key: key });
      await users.updateOne({ username: username.toLowerCase() }, { $push: { keys: `${await bcrypt.hash(key, 10)}.expires:${Date.now() + 864000}` } });
      if (user.keys.length > 10) {
        await users.updateOne({ username: username.toLowerCase() }, { $pop: { keys: -1 } });
      }
    });

    socket.on('verifykey', async (key, callback) => {
      const allusers = await users.find({}).toArray();
      for (const user of allusers) {
        if (!Array.isArray(user.keys)) {
          await users.updateOne({ username: user.username }, { $set: { keys: [] } });
        }
        try {
          for (const userkey of (user.keys)) {
            const [usrkey, expires] = userkey.split('.expires:');
            if (Date.now() > parseInt(expires)) {
              await users.updateOne({ username: user.username }, { $pull: { keys: userkey } });
              continue;
            }
            const keymatch = await bcrypt.compare(key, usrkey);
            if (keymatch) {
              callback({ status: 2, msg: 'Key verified' });
              socket.username = user.username;
              await users.updateOne({ username: user.username }, { $set: { socketid: socket.id } });
              return;
            }
          }
        } catch (err) {
          console.log('Error verifying key for user', user.username, ':', err);
          await users.updateOne({ username: user.username }, { $set: { keys: [] } });
        }
      }
      callback({ status: 0, msg: 'Invalid key' });
    });

    socket.on('joinroom', async (room, callback) => {
      console.log('Joining room:', room, ' || user:', socket.username);
      if (!socket.username) {
        callback({ status: 0, msg: 'You must be logged in to join a room' });
        return;
      }
      socket.join(room);
      console.log('Joined room:', room, ' || user:', socket.username);
      callback({ status: 2, msg: 'Joined room ' + room });
    });

    socket.on('leaveroom', async (room, callback) => {
      console.log('Leaving room:', room, ' || user:', socket.username);
      if (!socket.username) {
        callback({ status: 0, msg: 'You must be logged in to leave a room' });
        return;
      }
      socket.leave(room);
      console.log('Left room:', room, ' || user:', socket.username);
      callback({ status: 2, msg: 'Left room ' + room });
    });

    setInterval(async () => {
      send_msg_sys(io, 'Test message from server', new Date());
    }, 5000);

    socket.on('disconnect', async () => {
      online.splice(online.indexOf(socket.id), 1);
      await users.updateOne({ socketid: socket.id }, { $set: { socketid: null } });
      console.log('disconnected:', socket.id, ' || total:', online.length);
    })
  })

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

app.get('/dev/ping', (req, res) => {
  res.status(200).send('pong');
});

app.get('/', (req, res) => {
  res.redirect('/c/home');
});

app.get('/c{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

main()