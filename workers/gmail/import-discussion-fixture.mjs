// Explicit, one-shot test utility. It only imports fabricated mail into the
// configured company mailbox; it never sends a message to external inboxes.
import { OAuth2Client } from 'google-auth-library';
import { randomUUID } from 'node:crypto';

const mailbox = (process.env.GOOGLE_GMAIL_WATCHED_ADDRESS || 'contact@fretgone.com').toLowerCase();
if (mailbox !== 'contact@fretgone.com') throw new Error('Unexpected test mailbox');
const oauth = new OAuth2Client(process.env.GOOGLE_GMAIL_CLIENT_ID, process.env.GOOGLE_GMAIL_CLIENT_SECRET);
oauth.setCredentials({ refresh_token: process.env.GOOGLE_GMAIL_REFRESH_TOKEN });
const {token} = await oauth.getAccessToken();
if (!token) throw new Error('Gmail token unavailable');
const reference = randomUUID();
const subject = `Homeowner discussion of HOA expenses [FG-${reference}]`;
const fixtures = [
  {from:'contact+fixture-owner@fretgone.com', to:'contact+fixture-board@fretgone.com', body:`TEST ONLY. Dear HOA Board, please forward to homeowners. Discuss the proposed $500 lighting cost. Discussion reference: FG-${reference}`},
  {from:'contact+fixture-alice@fretgone.com', to:mailbox, body:`TEST ONLY. I support improved lighting for safety. Discussion reference: FG-${reference}`},
  {from:'contact+fixture-bob@fretgone.com', to:mailbox, body:`TEST ONLY. I think $500 is too much; please compare another quote. Discussion reference: FG-${reference}`},
];
for (const [index, fixture] of fixtures.entries()) {
  const raw = [`From: ${fixture.from}`, `To: ${fixture.to}`, `Cc: ${mailbox}`,
    `Subject: ${index ? 'Re: ' : ''}${subject}`, 'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8', '', fixture.body].join('\r\n');
  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/import', {
    method:'POST', headers:{authorization:`Bearer ${token}`, 'content-type':'application/json'},
    body:JSON.stringify({raw:Buffer.from(raw).toString('base64url'), labelIds:['INBOX','UNREAD']}),
    signal:AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Gmail import ${index + 1} failed: HTTP ${response.status}`);
  const message = await response.json();
  console.log(JSON.stringify({fixture:index + 1, id:message.id, threadId:message.threadId, reference}));
}
