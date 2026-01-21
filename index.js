// const wppconnect = require('@wppconnect-team/wppconnect');

// wppconnect.create({
//   session: 'cat-reminder',
//   catchQR: (base64Qr, asciiQR) => {
//     console.log(asciiQR);
//   },
//   statusFind: (statusSession) => {
//     console.log('Estado:', statusSession);
//   },
//   headless: true,
// })
// .then((client) => start(client))
// .catch(console.error);

// function start(client) {
//   client.sendText(
//     'aabbbbbbbbb@c.us',
//     'MENSAJE ENVIADO DE PRUEBA.'
//   );
// }

const express = require('express');
const wppconnect = require('@wppconnect-team/wppconnect');

const app = express();
app.use(express.json());

let client;

wppconnect.create({
  session: 'cat-reminder',
  headless: true
}).then((c) => client = c);

app.post('/send', async (req, res) => {
  const { phone, message } = req.body;

  try {
    await client.sendText(`${phone}@c.us`, message);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.listen(3000, () => {
  console.log('WPPConnect API en puerto 3000');
});
