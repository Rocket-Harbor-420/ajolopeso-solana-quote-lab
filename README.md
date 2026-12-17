# Ajolopeso Solana Quote Lab

Created by [José Roberto de la Vega Arvizu](https://presencia-online-jr-google.sunsetgull22.chatgpt.site/autor/jose-roberto-de-la-vega-arvizu/).

This demo shows how a merchant can convert a peso order into an estimated SOL amount, create a payment request and compare it with the public transaction record.

For the separate AJOP token project, see the [public launch guide](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/ajop-launch.html) and [contract source](https://github.com/Rocket-Harbor-420/Ajolopeso). AJOP's proposed Base launch is independent of this Solana Devnet demo.

[Open the live demo](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/solana-quote-lab.html) · [Watch the app walkthrough on X](https://x.com/GodHarborx/status/2131867296427635186)

## What the demo does

It uses Solana Devnet, a public practice network, and test SOL with no monetary value. It does not accept real payments or serve as a live checkout.

1. Enter a sample order in MXN and a test recipient’s public address.
2. Load a quote and create a Solana Pay request. The page displays the estimated amount and a new request reference; it does not sign or send a transaction.
3. Check the public transaction record. The request stays unverified until Devnet shows a completed transfer to the expected recipient for at least the expected amount.

Explore more: [Ajolopeso payment tools](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/) · [Merchant payment review service](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/piloto.html) · [Current launch roadmap](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/ruta.html) · [Current product status](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/docs/technical-readiness-2026-12-13-es.html) · [Support Ajolopeso’s development](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/en.html#apoyo).

## Run locally

Serve this directory from localhost (for example, run `python -m http.server 8000` and open http://localhost:8000/solana-quote-lab.html). Use a current browser and allow HTTPS requests to CoinGecko and Solana Devnet. The checked-in demo does not need an API key or environment variables; `.env.example` records this setup.

## How CoinGecko API is used

The demo calls CoinGecko's public /simple/price endpoint to get the current SOL/MXN price and its reported update time from CoinGecko. It divides the order total in pesos by that price and rounds the SOL estimate to six decimal places. If the price request fails, it shows an error instead of inventing a quote.

## How Solana is used

Each request includes a new reference in a Solana Pay link for Devnet. The demo searches confirmed Devnet transactions for that reference, checks the recipient’s public address and SOL balance change, and reports a match only when the recipient received at least the quoted amount. In everyday terms, it compares the order with the public payment record. This example does not establish that a production payment flow is ready.

## Terms in plain language

- **SOL/MXN quote:** an estimate of how much SOL matches a peso amount, based on the displayed market price.
- **Devnet:** Solana’s public practice network; its test SOL has no monetary value.
- **Payment request:** the details a customer can open in a wallet to prepare a transfer.
- **Payment receipt:** the public network record that can be compared with the order.

## Project context

This separate Devnet demo was first published in this repository on 10 December 2026 UTC, during the hackathon. It adds a current SOL/MXN estimate, a unique payment reference and a public-record lookup. It explores a Solana flow alongside Ajolopeso’s Ethereum-compatible (EVM) payment work.

Ajolopeso is a decentralized project. Once a production contract is deployed, anyone can inspect its published code and public transactions, follow activity and share feedback with the community. This Devnet demo is a separate practice project; see the [main project repository](https://github.com/Rocket-Harbor-420/Ajolopeso) for current product and launch information.

## Screenshots

The screenshots show a live quote, a Devnet request and a receipt lookup.

![Live SOL/MXN quote](screens/01-live-quote.jpg)
![Solana Devnet request](screens/02-devnet-request.jpg)
![Receipt lookup](screens/03-receipt-pending.jpg)

## Short explainer

[Watch the 69-second slide overview](media/ajolopeso-solana-quote-lab-explainer-slides.mp4). For the live application flow, use the walkthrough linked at the top of this README.

## Reconciliation SDK

The standalone native SOL verifier, usage limits and tests are in [src/README.md](src/README.md). It never signs or broadcasts transactions.
