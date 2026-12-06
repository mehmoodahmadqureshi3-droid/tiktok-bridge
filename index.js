const { WebcastPushConnection } = require('tiktok-live-connector');
const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

wss.on('connection', (ws) => {
    let tiktok = null;
    ws.on('message', (msg) => {
        const data = JSON.parse(msg);
        if (data.action === 'connect' && data.username) {
            if (tiktok) tiktok.disconnect();
            tiktok = new WebcastPushConnection(data.username);
            tiktok.connect()
                .then(() => ws.send(JSON.stringify({ type: 'status', text: 'Connected' })))
                .catch(err => ws.send(JSON.stringify({ type: 'error', text: err.message })));

            tiktok.on('chat', c => ws.send(JSON.stringify({ type: 'chat', user: c.nickname, text: c.comment })));
            tiktok.on('gift', g => {
                if (g.giftType === 1 && !g.repeatEnd) return;
                ws.send(JSON.stringify({ type: 'gift', user: g.nickname, giftName: g.giftName }));
            });
        }
    });
});
