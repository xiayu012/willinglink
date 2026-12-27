// 四份招里其实是同一招的几行（2026-12-27 实测：留置、罚款听证、充电桩等在前五里占两个位子）。同一行里的只占一个位子。
export const SAME_LEVERS: string[] = `
late-notice-before-fees sweep:notice-before-collection
pay-under-protest b-ca-pay-under-protest c-20
damage-charge-needs-hearing sweep:no-charge-without-hearing
late-fee-cap c-18
fines-only-lien b-lien-for-fines-only c-06 sweep:fines-cannot-foreclose
foreclosure-threshold sweep:foreclosure-preconditions
certificate-blocks-old-debt sweep:resale-certificate-binds
request-deemed-approved sweep:approval-by-silence
solar-no-answer sweep:solar-approval-by-silence
b-ev-deemed-approved b-ev-may-not-prohibit sweep:ev-charger-deadline
c-15 sweep:work-vehicle-allowed
c-17 sweep:security-camera-allowed
c-46 sweep:inside-your-home
fair-housing c-38 sweep:disability-accommodation
pet-ban-waived c-37
c-36 sweep:keep-existing-pet
rule-never-filed c-11 sweep:unrecorded-rule
amendment-not-recorded c-12 sweep:unrecorded-amendment
too-late-to-force-removal b-too-late-to-enforce c-13 sweep:too-late-to-force-removal
fine-needs-hearing b-fine-without-hearing c-09 sweep:demand-fine-hearing
c-42 sweep:tenant-must-be-heard
c-08 sweep:cured-so-no-fine
b-fine-over-legal-cap c-07
b-no-power-to-fine c-10 sweep:no-fining-power
no-lockout-for-dues c-47 sweep:cannot-block-home-access
certified-inquiry c-04 sweep:certified-questions
no-retaliation sweep:no-retaliation
director-conflict sweep:director-conflict
silence-counts-as-assent sweep:record-your-dissent
removal-petition-ignored c-33 sweep:recall-deemed-done
owners-notice-own-meeting c-27 sweep:call-meeting-yourselves
court-orders-meeting b-court-orders-meeting c-26 sweep:court-or-members-call-meeting
owners-run-election-texas b-tx-owners-run-election
receiver-for-empty-board c-34 sweep:court-receiver
expired-seats-election sweep:overdue-election
voting-right-kept sweep:keep-right-to-run
void-a-bad-election b-ca-void-election
owners-vote-down-assessment c-29 sweep:vote-down-budget
owners-reverse-rule c-28
state-agency-order c-32 sweep:complain-to-state-office
court-ordered-audit b-ct-force-audit c-30
records-deadline-penalty b-records-deadline c-01 sweep:records-daily-penalty
c-02 sweep:records-court-order
force-lien-suit-or-void c-22 sweep:force-lien-suit
b-access-to-fix-leak c-44 sweep:right-of-entry-for-leak
b-certificate-from-insurer sweep:certificate-from-insurer
b-tell-fidelity-insurer sweep:fidelity-bond-claim
b-no-director-left sweep:elect-when-no-directors
b-protective-order sweep:harassment-order
c-25 sweep:emergency-court-order
c-23 sweep:towing-rules-check
c-16 sweep:public-street-not-theirs
b-selective-enforcement c-14 sweep:equal-enforcement
c-45 sweep:enforce-it-yourself
b-fl-force-onto-agenda sweep:force-onto-agenda
b-ca-meet-and-confer c-19 sweep:internal-dispute-process
c-24 sweep:presuit-offer
c-48 sweep:report-water-sewage
`.trim().split("\n");
