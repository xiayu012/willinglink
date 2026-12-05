import assert from 'node:assert/strict';
import { contributionText, discussionMessage, discussionReference, homeownerContributions, isDiscussionRequest, summarizeDiscussion } from './financial-discussion.mjs';

assert.equal(isDiscussionRequest('Changed subject', 'Dear HOA Board, please forward this to homeowners. Discussion reference: FG-12345678-1234-4123-8123-123456789abc'), true);
assert.equal(isDiscussionRequest('Re: Changed subject [FG-12345678-1234-4123-8123-123456789abc]', 'I support it.\n\nOn Monday someone wrote:\n> Dear HOA Board, please forward this to homeowners.'), false);
assert.equal(discussionReference('Re: Fwd: Homeowner discussion of HOA expenses [FG-12345678-1234-4123-8123-123456789abc]'), '12345678-1234-4123-8123-123456789abc');
assert.equal(discussionReference('Re: Lighting', 'Discussion reference: FG-12345678-1234-4123-8123-123456789abc'), '12345678-1234-4123-8123-123456789abc');
assert.equal(isDiscussionRequest('Re: Homeowner discussion of HOA expenses', 'Please forward this to homeowners.'), false);
assert.equal(isDiscussionRequest('Homeowner discussion of HOA expenses', 'Please send the financial records.'), false);
assert.deepEqual(discussionMessage({id:'m1',threadId:'t1',payload:{headers:[{name:'From',value:'Owner <owner@example.test>'}]},bodyText:'I support it.'}, 'contact@fretgone.com'), {messageId:'m1',threadId:'t1',sender:'owner@example.test',subject:'',body:'I support it.'});
assert.equal(discussionMessage({id:'m2',threadId:'t1',payload:{headers:[{name:'From',value:'contact@fretgone.com'}]}}, 'contact@fretgone.com'), null);
assert.equal(contributionText('I disagree.\n\nOn Monday Alice wrote:\n> I agree.'), 'I disagree.');
assert.deepEqual(homeownerContributions([
  {gmail_message_id:'origin',sender_email:'owner@example.test'},
  {gmail_message_id:'owner-reply',sender_email:'owner@example.test'},
  {gmail_message_id:'board-reply',sender_email:'board@example.test'},
], 'origin', 'Board <board@example.test>').map(message => message.gmail_message_id), ['owner-reply']);
let sent;
const result = await summarizeDiscussion({topic:'Lighting',messages:[{body:'I support it.'},{body:'Too expensive.'}],apiKey:'test',request:async (_url,options)=>{ sent=JSON.parse(options.body); return {ok:true,json:async()=>({choices:[{message:{content:'Views differ.'}}]})}; }});
assert.equal(result.summary, 'Views differ.');
assert.equal(result.contributions, 2);
assert.match(sent.messages[1].content, /Too expensive/);
await summarizeDiscussion({topic:'Lighting',messages:[{sender_email:'owner@example.test',body:'I support it.'},{sender_email:'owner@example.test',body:'I changed my mind.'},{sender_email:'other@example.test',body:'I disagree.'}],apiKey:'test',request:async (_url,options)=>{ sent=JSON.parse(options.body); return {ok:true,json:async()=>({choices:[{message:{content:'Views differ.'}}]})}; }});
const contributions = JSON.parse(sent.messages[1].content).contributions;
assert.equal(contributions[0].participant, contributions[1].participant);
assert.notEqual(contributions[1].participant, contributions[2].participant);
assert.doesNotMatch(sent.messages[1].content, /owner@example/);
assert.equal((await summarizeDiscussion({messages:[],apiKey:'test'})).contributions, 0);
console.log('Financial discussion identification checks passed.');
