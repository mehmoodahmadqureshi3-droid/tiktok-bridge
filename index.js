const { WebcastPushConnection, SignConfig } = require('tiktok-live-connector');
const WebSocket = require('ws');

if (SignConfig && process.env.SIGN_API_KEY) {
    SignConfig.apiKey = process.env.SIGN_API_KEY;
}

const wss = new WebSocket.Server({ port: process.env.PORT || 8080 });

wss.on('connection', (ws) => {
    let tiktok = null;
    ws.on('message', (msg) => {
        try {
            const data = JSON.parse(msg);
            if (data.action === 'connect' && data.username) {
                if (tiktok) tiktok.disconnect();
                const cleanUser = data.username.replace('@', '').trim();
                
                tiktok = new WebcastPushConnection(cleanUser, {
                    signApiKey: process.env.SIGN_API_KEY,
                    processInitialData: false,
                    enableExtendedGiftInfo: false
                });

                tiktok.connect()
                    .then(() => ws.send(JSON.stringify({ type: 'status', text: 'Connected' })))
                    .catch(err => {
                        console.error('TikTok Error:', err);
                        ws.send(JSON.stringify({ type: 'error', text: err?.message || String(err) }));
                    });

                tiktok.on('chat', c => ws.send(JSON.stringify({ type: 'chat', user: c.nickname, text: c.comment })));
                tiktok.on('gift', g => {
                    if (g.giftType === 1 && !g.repeatEnd) return;
                    ws.send(JSON.stringify({ type: 'gift', user: g.nickname, giftName: g.giftName }));
                });
            }
        } catch (e) {
            ws.send(JSON.stringify({ type: 'error', text: e.message }));
        }
    });
});
