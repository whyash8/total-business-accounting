---
name: gst-tds-rules
description: Use when working out GST (CGST, SGST, IGST, reverse charge, input credit) or TDS (sections, rates, thresholds) on a bill or voucher, or making a GST summary.
---
# GST and TDS rules

**Never invent a rate.** Use the rate printed on the bill. When a bill shows no rate, or the user's own deduction
rate is unknown, mark the entry doubtful and ask. Save rates the user confirms in `TBA/memory.md`.

## GST
- **Same state** (supplier's state = place of supply): CGST + SGST, half the rate each (18% → 9% + 9%).
- **Different states**, imports, supplies to SEZ: IGST at the full rate.
- The state is the first two digits of the GSTIN (27 Maharashtra, 29 Karnataka, 07 Delhi, 24 Gujarat, 33 Tamil Nadu,
  09 Uttar Pradesh, 19 West Bengal, 36 Telangana, 08 Rajasthan, 06 Haryana).
- Rates: since 22-09-2025 the main slabs are 5% and 18%, with 40% on a few luxury and sin goods; 0.25%/3% for
  stones and gold. Bills dated earlier may show 12% or 28%. Always follow the bill.
- Separate ledgers: Input CGST, Input SGST, Input IGST (what we can claim) and Output CGST, Output SGST, Output IGST
  (what we collect), all under Duties & Taxes.
- **Reverse charge (RCM):** when a bill says tax is payable on reverse charge (for example goods transport agencies,
  advocates' fees, security services to a company), we pay the GST ourselves: Dr Input GST (RCM) · Cr Output GST (RCM)
  in a Journal, in addition to booking the bill without tax.
- **No input credit** for blocked items (food and beverages, personal vehicles, club fees, gifts, personal use):
  book the GST into the expense itself. Ask when unsure.
- An unregistered supplier's bill has no GST.

## TDS (deducted by us when we pay)
TDS is booked when the bill is booked: Dr expense (full) · Cr party (less TDS) · Cr TDS payable (section).

| Nature | Income-tax Act 1961 (up to FY 2025-26) | Usual rate |
|---|---|---|
| Contractors, job work, transport | 194C | 1% individual/HUF, 2% others |
| Professional fees | 194J | 10% (2% for technical services) |
| Rent of land, building, furniture | 194-I | 10% |
| Rent of plant and machinery | 194-I | 2% |
| Commission, brokerage | 194H | 2% |
| Purchase of goods above ₹50 lakh a year | 194Q | 0.1% |
| Salary | 192 | slab rates |

- From **01-04-2026 (FY 2026-27)** the Income-tax Act 2025 applies and TDS sections are renumbered (TDS is under
  section 393). Rates are broadly the same, but confirm the section and rate with the user for this period.
- Thresholds apply (deduction only above a yearly or per-bill amount) and change with budgets. If unsure whether
  TDS applies, ask.
- No PAN from the party: 20%.
- Name TDS ledgers by section, e.g. `TDS Payable 194C`, under Duties & Taxes.

## GST summary (report)
Per month or quarter: taxable value and CGST, SGST, IGST for sales (output) and purchases (input), RCM separately,
and the net payable (output − input). Layout in the excel-reports skill.
