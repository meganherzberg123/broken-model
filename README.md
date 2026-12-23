# Broken Model

A test that shows who can really read a deal model. It gets harder as you go.

A small buyout (LBO) model has three mistakes hidden in it. The person taking the test clicks through the formulas, flags the wrong ones and says why. Find two and the next round begins, with three harder ones. A sourcing team gets a ranked list and questions to ask each person on a call.

## Why

Every finance CV says "strong modelling skills". Checking that takes a call with someone senior. This does a first check before the call, and it's enough of a challenge that good people may pass it on to each other.

## How it works

1. **Invite.** The team page has a direct message, a LinkedIn post and a referral request to copy.
2. **Test.** Each round picks three mistakes at random from its own set, 26 in all, so people get different versions. The model recalculates from real formulas, so each mistake affects everything after it.
3. **Result.** The person sees what they missed and why, and gets a result code to send back.
4. **Shortlist.** Paste codes into the team page to rank people and get call questions based on what they missed.

| Round | Time | What it's like | Points per mistake |
|---|---|---|---|
| 1 | 2 minutes | The number looks odd | 2 |
| 2 | 3 minutes | The number looks possible, so you have to read the formula | 4 |
| 3 | 4 minutes | The number looks normal and the formula looks reasonable | 6 |

The right cell with the wrong reason earns half. Flagging a correct cell loses half. Everyone starts at round 1, and rounds they don't reach score nothing, so every total is out of 36 and can be compared.

## Limits

- There is no pass mark. Try it on people you already rate before using it to decide anything.
- It runs entirely in the browser, so the answers can be found in the code, and someone could use AI. The call questions are there to confirm the result.
- It covers buyout modelling only.
- Results are stored in the browser of whoever pastes them in. There is no server, and no data is collected.

## Run it

Open `index.html` in a browser. There is nothing to install.

Run the checks with `node test.js`. They work out the correct model a second time without the formula engine, and confirm that every mistake changes the final return. One is excluded on purpose: a typed number that matches the right answer.

## Made with

Plain HTML, CSS and JavaScript, built with Claude (AI). Hosted for free on GitHub Pages. Cost: £0.
