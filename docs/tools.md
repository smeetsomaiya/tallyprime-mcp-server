# Tool reference

The server has 24 tools in 8 groups. Every tool returns Tally's raw XML answer, and the AI reads and explains it for you. You never call these yourself: ask your question in plain English and the AI picks the tool.

Dates use the format shown for each tool. YYYYMMDD means `20240401` for 1 April 2024; DD-MMM-YYYY means `01-Apr-2024`. Names (companies, ledgers, stock items, employees) must match Tally exactly.

### System

| Tool | Description | Parameters |
|------|-------------|------------|
| `check_tally_status` | Pings Tally to confirm it is running. Call this first to verify connectivity before using any other tool. | None |
| `get_license_info` | Returns license details: plan type (Silver/Gold/Educational), serial number, account ID, admin email, data path. | None |

### Company & Context

| Tool | Description | Parameters |
|------|-------------|------------|
| `check_current_company` | Returns the name of the company currently active in Tally. | None |
| `list_companies` | Lists all companies available in TallyPrime. Use this to discover valid company names before any company-specific query. | None |
| `create_company` | **Write operation.** Creates a new company in TallyPrime. | `companyName`, `startingFrom` (YYYYMMDD), `booksFrom` (YYYYMMDD) |

### Master Data

| Tool | Description | Parameters |
|------|-------------|------------|
| `list_groups` | Returns all account groups (e.g. "Sundry Debtors", "Fixed Assets") with their parent group. Use to understand the chart-of-accounts hierarchy. | None |
| `list_accounts` | Returns the full chart of accounts: all groups and ledgers in hierarchy. The date range sets the reporting period but does not filter the list. | `fromDate` (YYYYMMDD), `toDate` (YYYYMMDD) |
| `list_ledgers` | Returns all ledgers for a company including MasterID, parent group, and address. | `company` |
| `get_ledger` | Returns the master record for a single named ledger. Exact name match required. | `ledgerName` |
| `list_stock_items` | Returns all stock items with name, MasterID, and GUID. | None |

### Ledger Queries

| Tool | Description | Parameters |
|------|-------------|------------|
| `get_ledger_balance` | Returns balance and details for a named ledger over a date range. Use this for the balance over a period, not the static ledger record. | `ledgerName`, `fromDate` (YYYYMMDD), `toDate` (YYYYMMDD) |
| `fetch_bills_receivable` | Returns the Bills Receivable report: all outstanding customer invoices including bill reference, party, amount, and due date. | `company`, `fromDate` (DD-MMM-YYYY), `toDate` (DD-MMM-YYYY) |

### Vouchers: collections

| Tool | Description | Parameters |
|------|-------------|------------|
| `fetch_sales_report` | Returns all Sales vouchers from the Voucher Register (equivalent to Sales Register in Tally). Includes buyer, line items, amounts, and tax entries. | `company`, `fromDate` (YYYYMMDD), `toDate` (YYYYMMDD) |
| `fetch_sales_group_vouchers` | Returns raw voucher collection data for all vouchers under the "Sales" account group. Use `fetch_sales_report` for the formatted register; use this for raw collection access. | `fromDate` (YYYYMMDD), `toDate` (YYYYMMDD) |
| `fetch_group_vouchers` | Returns all vouchers under the "Sales Accounts" parent group for a date range. | `fromDate` (YYYYMMDD), `toDate` (YYYYMMDD) |
| `fetch_vouchers_by_group` | Returns all vouchers whose parent account matches any group or ledger name you specify. The most flexible voucher tool: pass any account group name. | `accountGroup`, `fromDate` (YYYYMMDD), `toDate` (YYYYMMDD) |
| `fetch_vouchers_by_type` | Returns all vouchers of a specific type (e.g. "Sales", "Purchase", "Payment", "Receipt", "Journal"). Each row includes MasterID, voucher number, and date. | `company`, `voucherType`, `fromDate` (YYYYMMDD), `toDate` (YYYYMMDD) |

### Vouchers: lookup

| Tool | Description | Parameters |
|------|-------------|------------|
| `get_voucher_by_master_id` | Fetches a single voucher by its internal MasterID. Returns all fields including ledger entries and narration. | `id`, `company` |
| `get_voucher_by_number` | Fetches a single voucher by its voucher number and date (e.g. "Sal/001", "01-Apr-2024"). | `voucherNumber`, `date` (DD-MMM-YYYY), `company` |
| `get_master_by_id` | Fetches any master record (stock item, ledger, group or cost centre) by numeric MasterID. | `masterId` |

### Inventory

| Tool | Description | Parameters |
|------|-------------|------------|
| `fetch_stock_vouchers_summary` | Returns all vouchers (purchases, sales, journals, etc.) for a specific stock item by name. Shows full movement history of one item. | `stockItemName` |
| `fetch_stock_ageing` | Returns the Stock Ageing Analysis for a stock group and date range. Shows how long inventory batches have been held. | `stockGroupName`, `stockAgeFrom` (YYYYMMDD), `stockAgeTo` (YYYYMMDD) |

### HR & Payroll

| Tool | Description | Parameters |
|------|-------------|------------|
| `fetch_payslip` | Exports a payslip PDF for a named employee (Cost Centre) for a pay period. Employee name must match the Cost Centre name exactly as configured in Tally. | `employeeName`, `fromDate` (YYYYMMDD), `toDate` (YYYYMMDD) |
| `export_tally_report_pdf` | Exports any named TallyPrime report as PDF for a date range, for one cost centre, or blank for the whole company. Report name must be a valid Tally report identifier. | `reportName`, `fromDate` (YYYYMMDD), `toDate` (YYYYMMDD), `costCentreName` (can be blank) |
