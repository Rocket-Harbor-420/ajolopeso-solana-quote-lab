# Ajolopeso Solana Quote Lab

Created by [José Roberto de la Vega Arvizu](https://presencia-online-jr-google.sunsetgull22.chatgpt.site/autor/jose-roberto-de-la-vega-arvizu/).

Ajolopeso Solana Quote Lab lets Mexican merchants price a sample order in pesos, request an equivalent amount in SOL on Devnet, and look for the associated receipt. Devnet assets have no monetary value. This is not a production checkout.

[Live demo](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/solana-quote-lab.html)

Related: [Ajolopeso payment tools](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/) · [Project roadmap](https://ajolopeso-proyecto.sunsetgull22.chatgpt.site/ruta.html).

## Run locally

Serve this directory from localhost (for example, run "python -m http.server 8000" and open http://localhost:8000/solana-quote-lab.html). Use a current browser and allow HTTPS requests to CoinGecko and Solana Devnet. No API key or environment variables are needed for the checked-in demo. The empty .env.example records that setup.

1. Set a sample order in MXN and provide a test recipient's public address.
2. Load a quote and build the Solana Pay request. The demo displays an amount and creates a fresh request reference; it does not sign or send a transaction.
3. Check the receipt. A reference with no finalized match must remain unverified. Quotes and the request can be demonstrated without connecting a wallet.

## How CoinGecko is used

CoinGecko's simple price endpoint provides the current SOL/MXN price and its reported update time. The quote is the MXN order amount divided by that market price, rounded to six decimal places. The UI credits CoinGecko. When the price request fails, the demo does not substitute an invented quote.

## How Solana is used

Each request uses a new reference included in a Solana Pay URI on Devnet. The demo queries Solana Devnet for finalized transactions containing the reference, checks for the recipient's public address and the increase in that account's SOL balance, and shows a match only when the received amount covers the quote. The checks illustrate a demo; they are not a production payment guarantee.

## What was built from 1 December

The pre-existing Ajolopeso EVM work is not part of the entry. This separate Devnet page was added on 4 December 2026 (source commit fcf657c), including SOL/MXN pricing, request references and receipt lookup. The rest of the Ajolopeso site is not needed to run the page.
## Screenshots

Captured in the live demo. The screenshots show a quote, the Devnet request and the receipt lookup with no finalized payment. No funds were sent.

![Live SOL/MXN quote](screens/01-live-quote.jpg)
![Solana Devnet request](screens/02-devnet-request.jpg)
![Receipt still unverified](screens/03-receipt-pending.jpg)

## Short explainer video

[Watch the 69-second slide explainer](media/ajolopeso-solana-quote-lab-explainer-slides.mp4). It introduces the quote, Devnet request, and pending receipt flow. It is a slide-based overview, not a continuous recording of the app, and it does not show a successful payment. The live demo remains available at the link above.
