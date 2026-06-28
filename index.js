const express = require('express');
const bodyParser = require('body-parser');
const request = require('request');

const app = express();

const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      console.log('WEBHOOK_VERIFIED');
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  }
});

app.post('/webhook', (req, res) => {
  const body = req.body;

  if (body.object === 'page') {
    body.entry.forEach(function(entry) {
      const webhookEvent = entry.messaging[0];
      const senderPsid = webhookEvent.sender.id;

      if (webhookEvent.message) {
        handleMessage(senderPsid, webhookEvent.message);
      } else if (webhookEvent.postback) {
        handlePostback(senderPsid, webhookEvent.postback);
      }
    });
    res.status(200).send('EVENT_RECEIVED');
  } else {
    res.sendStatus(404);
  }
});

function handleMessage(senderPsid, receivedMessage) {
  let response;

  if (receivedMessage.text) {
    const lowerCaseText = receivedMessage.text.toLowerCase();

    if (lowerCaseText.includes('أسعار') || lowerCaseText.includes('اسعار')) {
      response = { 'text': 'يمكنك الاطلاع على قائمة الأسعار الخاصة بنا من خلال زيارة موقعنا الإلكتروني: [رابط موقع الأسعار]' };
    } else if (lowerCaseText.includes('خدمات')) {
      response = { 'text': 'نقدم مجموعة واسعة من الخدمات. يرجى زيارة [رابط الخدمات] لمعرفة المزيد.' };
    } else if (lowerCaseText.includes('تواصل') || lowerCaseText.includes('اتصل')) {
      response = { 'text': 'يمكنك التواصل معنا عبر الهاتف على [رقم الهاتف] أو البريد الإلكتروني على [البريد الإلكتروني].' };
    } else if (lowerCaseText.includes('مواعيد') || lowerCaseText.includes('ميعاد')) {
      response = { 'text': 'مواعيد عملنا من الأحد إلى الخميس، من الساعة 9 صباحًا حتى 5 مساءً.' };
    } else {
      response = { 'text': 'مرحباً بك! كيف يمكنني مساعدتك اليوم؟' };
    }
  }

  callSendAPI(senderPsid, response);
}

function handlePostback(senderPsid, receivedPostback) {
  let response;
  const payload = receivedPostback.payload;

  if (payload === 'GET_STARTED_PAYLOAD') {
    response = { 'text': 'مرحباً بك! كيف يمكنني مساعدتك اليوم؟' };
  } else {
    response = { 'text': 'لا أفهم هذا الطلب.' };
  }
  callSendAPI(senderPsid, response);
}

function callSendAPI(senderPsid, response) {
  const requestBody = {
    'recipient': {
      'id': senderPsid
    },
    'message': response
  };

  request({
    'uri': 'https://graph.facebook.com/v2.6/me/messages',
    'qs': { 'access_token': PAGE_ACCESS_TOKEN },
    'method': 'POST',
    'json': requestBody
  }, (err, res, body) => {
    if (!err) {
      console.log('message sent!');
    } else {
      console.error('Unable to send message:' + err);
    }
  });
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Webhook server is listening on port ${PORT}`));
