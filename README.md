# OpenCartGuard

Catch the **50 ml price with the 20 ml photo** before your customers see it.

OpenCartGuard clicks product options in Chromium and checks the visible price, loaded image filename and horizontal overflow at **390 px** and **1440 px**. A small JSON file describes what each option should show. Works with any storefront that exposes those elements through CSS selectors.

## Try the offline demo

Install Node.js 22 or newer, then run:

```sh
git clone https://github.com/2xtrader/OpenCartGuard.git
cd OpenCartGuard
npm ci
npx playwright install chromium
npm run demo
```

The included Juniper product page runs locally. Expect four passes. To reproduce a mismatch, change the second expected price in [the example](examples/variants.json) to `₹499`, then run `node cli.js --demo --out reports`. Inspect the two screenshots and report, then restore the price to `₹999`.

## Check a product you control

Save a plan as `variants.local.json` using your product's selectors and expected values.

```json
{
  "price": "#price",
  "image": "#hero",
  "variants": [
    {
      "click": "#small",
      "price": "₹499",
      "image": "20ml.svg"
    },
    {
      "click": "#large",
      "price": "₹999",
      "image": "50ml.svg"
    }
  ]
}
```

```sh
node cli.js https://shop.example/product/juniper --config variants.local.json --out reports
```

Use only trusted plans and pages you have permission to test. **Every click is real.** Point selectors only at variant controls. Keep reports private because screenshots can include page content.

| Finding | What to check |
| --- | --- |
| control | Can the option be clicked within three seconds? |
| price | Does exactly one visible element match the expected text, including currency and formatting? |
| image | Is there one visible, loaded img with the expected URL filename, ignoring query parameters? |
| overflow | Is the document wider than the viewport by more than one pixel? |

Options run in order in a fresh browser context per width. After each click, checks retry together for up to three seconds. A passing sample ends the wait. This checks the displayed state, not a later cart or checkout step. For image CDNs that encode the source in a query string, filename checks may be insufficient.

## Automation

Use `--json` for machine-readable stdout. With `--out reports`, each run writes `report.json` and a PNG for each failed row. Use a new directory per run to avoid stale screenshots.

| Exit | Meaning |
| --- | --- |
| 0 | All checks passed |
| 1 | At least one storefront check failed |
| 2 | Configuration, navigation or execution error |

## Contributing

Run `npm test` before opening a pull request. Set `OCG_CHANNEL=chrome` to use installed Chrome instead of bundled Chromium. For bugs, include a minimal fictional product page, your plan and the expected result. Please omit credentials and customer data.

Next priorities are accurate image matching for CDN transforms and optional cart assertions in staging.

[MIT license](LICENSE)
