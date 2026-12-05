# Kark

Kark is a credential-free construction operations demo for Armenian contractors and developers. It starts in Armenian and includes a complete English interface. The fictional Arev Construction workspace begins with 3 active projects, 1 historical project, 30 materials, 8 suppliers, 24 purchases, deliveries, invoices, payments and source documents.

## Run locally

Requires Node.js 20.9 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build` and `npm start`. No environment variables are needed.

## Demo walkthrough

1. Open the overview and drill into an overdue delivery or a material price change. The company totals update from project and purchasing records.
2. Use **Add new → Create project** with a name, or open **Projects → Import sample estimate** to confirm three editable catalogue requirements into a new workspace.
3. In the project’s **Materials** tab, add a catalogue requirement. Open **Cement M500** to see price history, supplier fulfillment, sample size and the proposed order date for a required-on date.
4. Record a purchase with a supplier and multiple lines. From its detail, record a partial delivery, enter an invoice with an attachment, then allocate a partial payment. Compare committed, invoiced, paid and outstanding amounts.
5. In **Documents → Smart upload**, choose the sample invoice. Check the suggested Arabkir project, Arma Cement supplier, PO-1018, amount and material before confirming. Open the linked purchase and verify that the invoice is visible. Find and download the original from Documents.
6. In **Project → Reports**, choose a report and print or export CSV. Switch languages from the header.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

With the app running, `npm run test:browser` runs a desktop and mobile workflow against Chromium. Set `CHROMIUM_PATH` if the binary is elsewhere and `KARK_URL` to override the local URL.

## Demo limits and production path

- IndexedDB persists changes and file bytes per browser profile and origin. There is one seeded workspace and no authentication, shared user state, or server backup. The repository adapter is in `lib/repository.ts`.
- The five sample PDFs use explicitly labeled, prepared extraction values. Arbitrary uploaded files use manual classification and linking. Image and PDF previews are supported, and other originals can be downloaded. Advanced Excel estimate import and real OCR remain future work.
- This demo supports AMD. Purchase discounts and taxes use basis points. Invoiced and paid amounts remain separate from commitments. When an invoice covers several projects, the invoice's payment allocations are proportionally assigned to lines using cumulative integer rounding.
- The Supabase migration provides tenant-scoped foreign keys, member-scoped reads and private file storage policies. Before a shared pilot, connect Supabase Auth, PostgreSQL and Storage, add authorized transaction RPCs and test membership, allocation and delivery boundaries against a real database. Add audited extraction with review for genuine supplier documents.

See [product spec](PRODUCT_SPEC.md), [data model](DATA_MODEL.md), and [implementation plan](IMPLEMENTATION_PLAN.md).
