# Data model

The demo repository stores a versioned company snapshot in IndexedDB. A separate object store keeps original file bytes under stable document IDs, with record and file changes committed in one transaction when uploading. Entity IDs are UUIDs for user-created records. Seed records use deterministic keys. Dates use ISO calendar days. AMD is stored as whole drams and quantity math uses thousandths of a unit. Rates use basis points.

| Entity | Relationships |
| --- | --- |
| Company, user, membership | Company and user are joined through membership |
| Project | Company-scoped project with status, location and budget |
| Category, material, requirement | Company catalogue and normalized categories. Requirements join a project and material |
| Supplier | Company directory with contact details |
| Purchase and purchase line | Project and supplier with one or more material lines and captured unit prices |
| Delivery and delivery line | Purchase with one or more quantities linked to original purchase lines |
| Invoice and invoice line | Supplier invoice with optional purchase and material references on each line. Multiple purchases are possible |
| Payment and allocation | Supplier payment with one or more allocations to invoices |
| Document and relationship | One file linked to projects, suppliers, materials, purchases, invoices or payments |
| Activity | Company-scoped event with contextual record references |

Line totals are rounded in AMD. Purchase discount applies to subtotal, then tax applies to the discounted amount. Committed costs include all recorded purchases. Invoice amounts are summed from invoice lines. Paid amounts reflect allocations, and outstanding is the invoiced amount less allocations. Uncommitted budget is planned budget less committed costs and can be negative. Invoice and payment values are never added to commitments.

For Supabase, use composite company and record foreign keys and checked numeric columns, transaction RPCs for multi-record operations, uniqueness on supplier invoice numbers, and member-scoped RLS on every business relation and private storage bucket. See the schema for the migration foundation. Production should move confirmation and allocation validation into database transactions and add an authenticated integration suite.
