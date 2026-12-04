/* What the AI assistant knows about the portal and each report (format, data sheets, who updates what).
   Edit this file to teach the assistant more. */
window.BCL_KNOW = {
portal: `PORTAL (Brand Concepts Limited internal portal, sudhirbnm.github.io/bcl-enquiry)
- Home page: two paths — "Institutional Enquiry" (public form for bulk/corporate gifting enquiries; saved to the Enquiry Log) and "Report Login" (staff only).
- After login, each person sees only the report tiles they have access to. Access is set by an admin in the Admin tab (ticks per user), otherwise by department + level (L1 highest).
- Admin (L1) can add/edit users and tick which reports each user can open.
- Every report: click a column heading to sort (largest first / A→Z, then reverse, then original). Totals stay fixed. Each report has an ✨ Ask AI button and an AI tab with automatic insights, an "Analyse with AI" write-up and chat. Voice works in Hindi and English (Chrome / Edge). "Talk" = hands-free conversation.
- Data is never changed from the portal: each report reads its source file/sheet; people update the source and the report picks it up when opened or refreshed.
- Tasks: in this portal chat, a user can give a task ("ask Rahul to send the PO list by Friday"); it is saved with an ID, owner and due date. Anyone can ask "has my task been done?"; the person it was given to can say "mark T… done" or add a note.`,

reports: {
factory: `FACTORY DASHBOARD — BCL's own hard-luggage factory, two production lines: PP (polypropylene) and PC (polycarbonate).
Source: "Factory data.xlsx" on the company Dropbox (edited in place by the factory team; read through the Factory Relay each time the page opens or Refresh is pressed).
Data sheets:
- Order: one row per SKU per purchase order — Order No, Order Date, Customer, Customer Type (Retail, Institution, CSD, E-com, OEM), EAN Code, Brand, Style, Colour, Size, PP/PC, Order Qty, Committed (delivery) Date, Remark/Status (short-closed etc.).
- Daily Production: Date, EAN Code, Qty produced.
- Dispatch: Date, Order No, EAN Code, Qty — QC-passed goods shipped against that order (matched by Order No + EAN).
- Order In Discussion: tentative orders not yet confirmed, with a Tentative Delivery Date and status (Converted to PO / Dropped are excluded).
- Lists: dropdown values (customer types etc.).
Views:
- Order Book: open (pending = ordered − dispatched) quantity by delivery month bucket. "Current month order book" = what was due this month; "Remaining this month" = still not dispatched; later months, Later, Unallocated (no date). Split by customer type and by PP/PC → style.
- Production: Remaining to produce in the next 45 days (pending minus finished goods already ready), Last Day and Last 15 Days production, Actual Run Rate per day (ARR, last 15 days), "Late – produce now" (qty whose committed date has passed), Required Run Rate per day (RRR) to meet future committed dates. RRR above ARR = red (falling behind). "Extra N" = produced more than needed.
- Order Fulfillment: one row per Order No + Style + line — total ordered, supplied (dispatched), ready in FG, balance, remark (Delayed / Due within 15 days / Due later / On time), status (Pending / Short closed / Completed), committed date, last dispatch date.
- FG Ready: produced − dispatched by EAN = finished goods lying at the factory; flags "Stock at factory", "Dispatch > Production" (data issue), production not in Order sheet, excess dispatch lines, order lines whose EAN is text.
- Pipeline: Order In Discussion quantity by tentative month, "Tentative date passed".`,

buying: `BUYING INTELLIGENCE — five years of purchase (GRN) history for the retail division.
Source: an Excel/CSV upload or the linked Google Sheet, one row per GRN line: FY, GRN No/Date, PO No/Date, Vendor (Detail Name), Brand, Department, Category, Season, Channel/Buying for, Qty, Gross / Net purchase amount, cost.
Tabs: Executive Summary (yearly value, qty, growth), Brand Analysis, Vendor Performance (value share, lead time PO→GRN), Category Report, Season & Category, Channel Analysis, AI Assistant, Full Data. Values in ₹ crore/lakh.`,

'buying-dbx': `BUYING INTELLIGENCE · DROPBOX — same analysis as Buying Intelligence, but read straight from the GRN files (every GRN since FY 21-22) and the Item Master on Dropbox through the Buying Relay. Tabs: Executive Summary, Brand Analysis, Vendor Performance, Category Report, Season & Category, Channel Analysis, AI Assistant, Full Data.`,

openpo: `OPEN PO — every pending purchase order line not yet received, by expected delivery month; overdue first.
Source: "Pending PO.xlsx" + Item Master on Dropbox (Open PO Relay). Fields: PO No, PO date, Vendor, Brand, Category, Channel / Buying for, EAN/BarCode, Style, Colour, Qty, Landed Rate, Amount, Currency, Delivery Date.
Views: Brand View / Category View tree (brand → category → style), switch Qty or Value (₹ lakh), Month or Quarter buckets; "ND" = no delivery date; checks for amount mismatches.`,

otb: `OTB PLANNER (Open-To-Buy) — how much stock to buy per brand/category for the coming quarters.
Source: Google Sheet with tabs "Data Sheet" (Brand Remark, Brand, Type of Business, Department, Category, Stock Channel, Option, Opening / Sale / Inward for 3 quarters, Budget % per quarter, Ideal Stock Cover), "OTB CALC" and "Budget and Cover days Calc".
Logic: closing stock = opening + inward − sale; stock cover (days/months) vs ideal cover; OTB = stock needed for ideal cover − (opening + planned inward). Tables by brand, by category and per new brand (Superdry, Off-White, Juicy Couture).`,

secondary: `SECONDARY SALES — sell-through at channel partners' stores.
Source: upload with 17 columns: Year, Channel Partner, Store Name, Operational Status, Store Grade, City, Location Type, Month, Brand, Department, Category, Sale Qty, NSV (net sales value), MRP SALE, Season, Event, EOSS (end-of-season sale flag).
Views by channel partner, brand, department, category, with filters.`,

secsale: `SECONDARY SALE — report card of sales at channel partners, by Brand > Party > Department. The page opens on a brand list (cards with NSV, GOLY and POS for each brand the user may see, plus "All brands"); clicking a card opens that brand's report (link secondary-sale.html#brand=NAME, or #brand=all; add &v=pos|cat|style|zone|mg|ana for a tab; "‹ Brands" goes back). The report has tabs, one view at a time, all using the same filters: Summary (tiles + Party > Department table; on All brands, Brand > Party > Department), POS performance, Category, Style, Zone (waiting for the POS master with zones), Margin master (margin used for every Party + Brand + Dept that sold and where it came from: in the file, party's other rate for the brand, EBO flat 32%, or none), and vs Last year (brand only): an analysis vs the same days last year: YTD and MTD NSV growth, like-for-like POS growth, new and lost POS, Disc% change in points, ASP change, NSV by month, party and department growth, and written key takeaways.
Source: Secondary Billing files from Dropbox, one per FY (PARTY, Location, Date, EANCODE, Sale Qty, NSV in ₹ Lakhs), joined by EAN to the Item Master for Brand, Department and MRP; optional stock file (PARTY, EANCODE, Stock Qty).
Columns: GOLY (NSV growth over last year, same months and same days in the latest month). A Stores filter switches the whole report between Overall (all POS), Closed (POS that sold earlier, in last year's YTD or earlier this FY, but have no sale in the last 30 days up to the latest sale date; the view shows their sale this year next to last year's), LTL (POS that also sold in last year's YTD, April to the same day, and are not closed; a POS that started selling partway through last year is LTL from the first full month after its first sale, e.g. first sale Oct LY → Nov onwards, and only those months are compared in both years) and New (POS with no sale in last year's YTD, and not closed). Closed POS are left out of LTL GOLY. Store classes are per POS, brand and department (within the party/dept filters in use): a POS that sold only UCB last year is New for Tommy Hilfiger, and one that sold only TH TG last year is New for TH SLG, so every LTL line has last year's sale in the same brand and department. Active POS (number of stores, i.e. Party + Location, with a net sale in the period), Sale Qty, NSV (₹ Lakhs), Stock Qty (current stock), Disc% = 1 − NSV ÷ MRP value (MRP × Sale Qty; MRP value is not shown as a column), NSV ASP (₹ per piece = NSV ÷ Sale Qty).
GP: COGS = Sale Qty x purchase rate of the EAN, the GRN-qty-weighted average Rate in the Purchase report (Purchase.xlsx on Dropbox: Detail Name, Vendor Name, EANCode, GRN Date, GRN Qty, Rate; until it is added to the Secondary relay as type purchase, the Buying relay's FY GRN files are used); GP = Net Realisation - COGS (no royalty yet); GP% = (Net Realisation - COGS) / Net Realisation. Shown as GP and GP% columns in every tab (Summary, POS performance groups, Category and sub-category, Style and colour rows, the store lists, party and department growth on vs Last year), a GP tile, GP and GP% vs LY tiles on vs Last year, GP% on each brand card, and in every Excel download (COGS itself is not shown); Data Check lists EANs sold with no purchase rate. Party margin and Net Realisation: when the party margin file is loaded (PARTY, BRAND like TH-SLG / JC W-SLG / SD-SLG, CD %), each Party + Brand + Dept gets its CD % as margin and Net Realisation = NSV x (1 - CD %), shown as Margin% and Net Realisation columns and a tile. SD = Superdry, TH = Tommy Hilfiger, JC = Juicy Couture. A dept with no line of its own uses the party's other rate for that brand; EBOs get a flat 32%. Data Check lists Party + Brand + Dept lines with no margin. Filters (on a brand page, Party, Dept and Category list only what that brand sold this year; Category also follows the Dept ticks; nothing ticked = all): financial year, months (tick any months, e.g. Apr and Jun only; none or all = whole year), party, brand, department, category (Item Master CATEGORY, tick any), stores (tick any of LTL / New / Closed, e.g. LTL + New; all three = Overall). Sale / POS (₹ Lakhs per POS per month) = NSV ÷ POS-months, where each POS counts once for every month it sold; with one month picked it is the MTD sale per POS, with several months the average monthly sale per POS; growth vs LY on the same days is shown beside it. Click any Active POS number to see that list of stores (Party, Location, Sale Qty, NSV, LY NSV, GOLY) and download it. Sale Qty is net of returns. A POS performance table (all brands and each brand page) counts POS in growth (above +20%, 0 to +20%) and degrowth (0 to −20%, below −20%) vs last year on the same days, plus New POS and POS not selling now, with NSV, LY NSV, GOLY, share of NSV and Sale / POS for each group; click a count for the store list. A Style performance table (by Item Master STYLE NAME, e.g. PITTSBURG) lists the top 20 styles by NSV with share and cumulative share of NSV, GOLY, Disc%, POS selling and ASP, how many styles make 80% of NSV, and the bottom 20 styles with a sale; click a style to open its colours (Item Master colour column; if the master has none, its style codes). Excel has every style plus a sheet of every style by colour. A Category performance table (Item Master CATEGORY, click for SUB CATEGORY) shows Active POS, Sale Qty, NSV, share of NSV, LY NSV, GOLY, Disc% and ASP per category.`,

inward: `INWARD PLAN — planned inward (purchases arriving) and the payments due.
Source: upload; headers on row 4: EANCODE, FACTORY, Type of Order, Origin, Country, Advance, Payment, Final Cost, Month, Qtr, Qty, Cost Value, Brand…
Tabs: Brand Report (by type/department/brand, drill down), Vendor Wise, Payment Plan (advance and balance payments by month), Payment Master.`,

catalogue: `PRODUCT INTELLIGENCE (Catalogue) — search every SKU with images, colours and prices.
Source: product master Google Sheet (published CSV) + Bagline Shopify store for images (SKU → product handle map). Search by SKU/EAN/style/brand, filter, view product images.`,

lfs: `LFS PERFORMANCE — five years of large-format-store (department store) sales performance.`,
secondary_sales: '',
myntra: `MYNTRA LAUNCH — catalogue, copy and strategy workspace for the Myntra marketplace launch.`,
'enquiry-data': `ENQUIRY LOG — every institutional / bulk enquiry from the public form, with its status.`
}
};
