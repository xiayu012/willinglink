FROM node:24-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY poller.mjs ./
COPY settlement.mjs ./
COPY mail-parts.mjs ./
COPY financial-records.mjs ./
COPY financial-discussion.mjs ./
COPY import-discussion-fixture.mjs ./
COPY reply.mjs ./
COPY gmail-send.mjs ./
COPY apps-script.mjs ./
COPY sender-names.mjs ./
COPY board-review.mjs ./
COPY board-meeting.mjs ./
COPY court-records.mjs ./
COPY fine-dispute-states.mjs ./
COPY fine-dispute.mjs ./
COPY escalation.mjs ./
COPY group-tally.mjs ./
COPY matter-link.mjs ./
COPY thread-tags.mjs ./
COPY special-meeting-states.mjs ./
COPY special-meeting.mjs ./
COPY account-dispute.mjs ./
COPY emergency-repair.mjs ./
COPY emergency-intake.mjs ./
COPY brain.mjs ./
COPY email-ai.mjs ./
COPY memory.mjs ./
COPY ai-call.mjs ./
COPY follow-up.mjs ./
COPY ev-charger.mjs ./
COPY repair.mjs ./
COPY self-serve.mjs ./
COPY feature-pipeline.mjs ./
COPY dropoff.mjs ./
COPY people.mjs ./
COPY intake.mjs ./
COPY financial-obligations.mjs ./
COPY injunctive-relief.mjs ./
COPY owner-powers.mjs ./
COPY binding-order.mjs ./
COPY court-forms.mjs ./
COPY forms/ ./forms/
USER node
CMD ["node", "poller.mjs"]
