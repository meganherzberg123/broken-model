# Broken Model

A six-minute test that shows who can really read a deal model.

A small buyout (LBO) model has seven mistakes hidden in it. The person taking the test clicks through the formulas, flags the wrong ones and says why. A sourcing team gets a ranked list and questions to ask each person on a call.

## Why

Every finance CV says "strong modelling skills". Checking that takes a call with someone senior. This does a first check before the call, and it's enough of a challenge that good people may pass it on to each other.

## How it works

1. **Invite.** The team page has a direct message, a LinkedIn post and a referral request to copy.
2. **Test.** Seven mistakes are picked at random from 14, so people get different versions. The model recalculates from real formulas, so each mistake affects everything after it.
3. **Result.** The person sees what they missed and why, and gets a result code to send back.
4. **Shortlist.** Paste codes into the team page to rank people and get call questions based on what they missed.

Scoring: 2 points for the right cell and reason, 1 for the right cell with the wrong reason, minus 1 for flagging a correct cell.

## Limits

- There is no pass mark. Try it on people you already rate before using it to decide anything.
- It runs entirely in the browser, so the answers can be found in the code, and someone could use AI. The call questions are there to confirm the result.
- It covers buyout modelling only.
- Results are stored in the browser of whoever pastes them in. There is no server, and no data is collected.

## Run it

Open `index.html` in a browser. There is nothing to install.

Run the checks with `node test.js`. They work out the correct model a second time without the formula engine, and confirm that every mistake changes the final return.

## Made with

Plain HTML, CSS and JavaScript, built with Claude (AI). Hosted for free on GitHub Pages. Cost: £0.
