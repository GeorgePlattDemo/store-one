# 12 · Evaluate the work a customer selected

Run `python3 12-service-evaluation/study.py` at repository root with Python 3.10 or newer. No packages, credentials, network or Store Zero checkout are needed. [Source](study.py) · [Case](../13-verification/brace.json) · [Verification](../13-verification/README.md)

The script prints four independent studies and one freight worksheet. Do not add their amounts together.

1. A synthetic brace service request is matched against a separate local publication. Exact reviewed lines include targets, variants and quantities. The seller's simulated review and remaining capacity are inputs. A changed line must be checked again. A missing required service makes coverage incomplete even if the known subtotal is positive. An optional exclusion remains visible. Planning selections never belong in a submitted request.
2. Eight board feet of ordinary 4/4 poplar extend to $26.00 at the dated small-order price. The basket checks one SKU and whole purchase units only. Combined sheet tiers and actual board selection remain outside it.
3. Two eligible items with three and two rough transport cuts incur $0.50. Eligibility is an explicit precondition supplied by the example. The helper is never a precision-cut planner.
4. A separate 15-minute modeled shop visit incurs the half-hour minimum of $42.50. Neither shop example is part of the brace result.
5. [Transport](../09-inventory/wood/09.md) uses the editable route file. Replace test legs with documented distances and weights. Set any unknown distance or shared mass to null. The known subtotal remains visible. The total is null if a listed leg is incomplete. Add all relevant missing legs before comparing products.

These are local arithmetic and review checks. The input files are trusted test fixtures. They do not authenticate a reviewer or enforce a commercial protocol. There is no manufacturing Q, controller output, live System adapter, inventory reservation, acceptance, or payment. System must still transmit a reviewed service scope and bind the answer to the current manifest before the customer can use this result.
