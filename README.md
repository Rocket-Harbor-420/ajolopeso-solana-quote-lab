# Ajolopeso Solana Quote Lab

Created by [José Roberto de la Vega Arvizu](https://presencia-online-jr-google.sunsetgull22.chatgpt.site/autor/jose-roberto-de-la-vega-arvizu/).

This demo helps a merchant turn an order in Mexican pesos into a live SOL estimate, create a Solana Pay request, and check whether a public transaction record matches that request.

[Open the live demo](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/solana-quote-lab.html) · [Watch the app walkthrough on X](https://x.com/GodHarborx/status/2131867296427635186)

## What the demo does

It uses Solana Devnet, a public practice network, and test SOL with no monetary value. It does not accept real payments or operate as a production checkout.

1. Enter a sample order in MXN and a test recipient's public address.
2. Load a quote and create a Solana Pay request. The page displays the amount and a fresh request reference; it does not sign or send a transaction.
3. Check the network record. The request stays unverified until the network shows a finalized transfer with the expected recipient and amount.

Related: [Ajolopeso payment tools](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/) · [Project roadmap](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/ruta.html).

## Run locally

Serve this directory from localhost (for example, run `python -m http.server 8000` and open http://localhost:8000/solana-quote-lab.html). Use a current browser and allow HTTPS requests to CoinGecko and Solana Devnet. The checked-in demo does not need an API key or environment variables; `.env.example` records this setup.

## How the quote works

CoinGecko's simple price endpoint provides the current SOL/MXN price and its reported update time. The page divides the MXN order amount by that price and rounds the SOL estimate to six decimal places. It credits CoinGecko and does not invent a quote when the request fails.

## How the receipt check works

Each request contains a new reference in a Solana Pay URI on Devnet. The demo looks for finalized Devnet transactions with that reference, checks the recipient's public address and the increase in the recipient's SOL balance, and reports a match only when the amount received covers the quote. This demonstrates how a merchant could compare an order with a public network record; it is not a guarantee for production payments.

## Project context

This separate Devnet demo was built during the hackathon. It adds SOL/MXN pricing, request references and receipt lookup; the existing Ajolopeso EVM work is not part of the feature.

Ajolopeso is a decentralized project. Once a production contract is deployed, anyone can inspect its published code and public transactions. That visibility supports open community review; it does not guarantee price, security or results. See the [main project repository](https://github.com/Rocket-Harbor-420/Ajolopeso) for current product and launch information.

## Screenshots

The screenshots show a live quote, a Devnet request, and a receipt lookup.

![Live SOL/MXN quote](screens/01-live-quote.jpg)
![Solana Devnet request](screens/02-devnet-request.jpg)
![Receipt lookup](screens/03-receipt-pending.jpg)

## Short explainer

[Watch the 69-second slide overview](media/ajolopeso-solana-quote-lab-explainer-slides.mp4). For the live application flow, use the walkthrough linked at the top of this README.
