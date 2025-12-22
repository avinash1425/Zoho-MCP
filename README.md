# Zoho MCP Server

A Model Context Protocol (MCP) server that integrates Claude with Zoho CRM, Zoho Books, and other Zoho applications. This allows Claude to interact with your Zoho data through natural language.

## Features

### Zoho CRM Integration
- **Get Records**: Retrieve leads, contacts, accounts, deals, and other CRM records
- **Search Records**: Search for specific records using criteria
- **Create Records**: Add new leads, contacts, accounts, deals, etc.
- **Update Records**: Modify existing CRM records
- **Delete Records**: Remove records from CRM

### Zoho Books Integration
- **Invoices**: List, create, and manage invoices
- **Customers**: Manage customer contacts
- **Items**: Handle products and services
- **Estimates**: Create and manage quotes
- **Bills**: Track vendor bills

## Prerequisites

1. **Zoho Account**: You need a Zoho account with access to CRM and/or Books
2. **API Credentials**: OAuth 2.0 credentials from Zoho API Console
3. **Node.js**: Version 18 or higher

## Setup Instructions

### Step 1: Get Zoho API Credentials

1. Go to [Zoho API Console](https://api-console.zoho.com/)
2. Click "Add Client" → "Server-based Applications"
3. Fill in the details:
   - Client Name: Any name (e.g., "MCP Server")
   - Homepage URL: http://localhost
   - Authorized Redirect URIs: http://localhost:3000/callback
4. Note down your **Client ID** and **Client Secret**

### Step 2: Generate Refresh Token

1. Create the authorization URL (replace CLIENT_ID and SCOPE):
   ```
   https://accounts.zoho.com/oauth/v2/auth?scope=ZohoCRM.modules.ALL,ZohoBooks.fullaccess.ALL&client_id=CLIENT_ID&response_type=code&access_type=offline&redirect_uri=http://localhost:3000/callback
   ```

2. Open the URL in your browser and authorize the application
3. You'll be redirected to a URL with a `code` parameter - copy this code
4. Exchange the code for a refresh token using curl:
   ```bash
   curl -X POST https://accounts.zoho.com/oauth/v2/token \
     -d "code=YOUR_CODE" \
     -d "client_id=YOUR_CLIENT_ID" \
     -d "client_secret=YOUR_CLIENT_SECRET" \
     -d "redirect_uri=http://localhost:3000/callback" \
     -d "grant_type=authorization_code"
   ```
5. Save the `refresh_token` from the response

### Step 3: Get Organization ID (for Zoho Books)

1. Log in to Zoho Books
2. Go to Settings → Organization Profile
3. The Organization ID is in the URL or can be found in the profile

### Step 4: Configure the MCP Server

1. Clone this repository:
   ```bash
   git clone <repository-url>
   cd Zoho-MCP
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```

4. Edit `.env` and add your credentials:
   ```env
   ZOHO_CLIENT_ID=your_client_id_here
   ZOHO_CLIENT_SECRET=your_client_secret_here
   ZOHO_REFRESH_TOKEN=your_refresh_token_here
   ZOHO_DC=com  # or eu, in, com.au, jp, com.cn
   ZOHO_ORGANIZATION_ID=your_organization_id_here
   ```

5. Build the server:
   ```bash
   npm run build
   ```

### Step 5: Configure Claude Desktop

Add this to your Claude Desktop config file:

**MacOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
**Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "zoho": {
      "command": "node",
      "args": ["/absolute/path/to/Zoho-MCP/dist/index.js"],
      "env": {
        "ZOHO_CLIENT_ID": "your_client_id",
        "ZOHO_CLIENT_SECRET": "your_client_secret",
        "ZOHO_REFRESH_TOKEN": "your_refresh_token",
        "ZOHO_DC": "com",
        "ZOHO_ORGANIZATION_ID": "your_organization_id"
      }
    }
  }
}
```

6. Restart Claude Desktop

## Available Tools

### Zoho CRM Tools

#### zoho_crm_get_records
Get records from a CRM module.
```
Parameters:
- module: The module name (Leads, Contacts, Accounts, Deals, Tasks, etc.)
- page: Page number (optional)
- per_page: Records per page (optional, max 200)
```

#### zoho_crm_get_record
Get a specific record by ID.
```
Parameters:
- module: The module name
- record_id: The record ID
```

#### zoho_crm_search
Search for records using criteria.
```
Parameters:
- module: The module name
- criteria: Search criteria (e.g., "(Email:equals:john@example.com)")
```

#### zoho_crm_create_record
Create a new record.
```
Parameters:
- module: The module name
- data: Record data as JSON object
```

#### zoho_crm_update_record
Update an existing record.
```
Parameters:
- module: The module name
- record_id: The record ID
- data: Updated data as JSON object
```

#### zoho_crm_delete_record
Delete a record.
```
Parameters:
- module: The module name
- record_id: The record ID
```

### Zoho Books Tools

#### zoho_books_get_invoices
Get invoices with optional filters.

#### zoho_books_get_invoice
Get a specific invoice by ID.

#### zoho_books_create_invoice
Create a new invoice.

#### zoho_books_get_customers
Get all customers/contacts.

#### zoho_books_create_customer
Create a new customer.

#### zoho_books_get_items
Get all items/products.

#### zoho_books_create_item
Create a new item/product.

#### zoho_books_get_estimates
Get estimates/quotes.

#### zoho_books_create_estimate
Create a new estimate.

#### zoho_books_get_bills
Get vendor bills.

## Usage Examples

Once configured, you can interact with Zoho through Claude:

**"Show me all leads from Zoho CRM"**
Claude will use `zoho_crm_get_records` with module="Leads"

**"Create a new contact named John Doe with email john@example.com"**
Claude will use `zoho_crm_create_record` with appropriate data

**"Find all invoices for customer ID 12345"**
Claude will use `zoho_books_get_invoices` with customer filter

**"Create a new item called 'Web Development' priced at $150/hour"**
Claude will use `zoho_books_create_item` with the data

## Development

Run in development mode:
```bash
npm run dev
```

Watch for changes:
```bash
npm run watch
```

## Data Centers

Zoho operates in different data centers. Set the `ZOHO_DC` environment variable according to your account:

- `com` - United States (default)
- `eu` - Europe
- `in` - India
- `com.au` - Australia
- `jp` - Japan
- `com.cn` - China

## Security Notes

- Never commit your `.env` file or expose your credentials
- The refresh token provides long-term access - keep it secure
- Regularly rotate your OAuth credentials
- Use environment-specific credentials (dev/staging/production)

## Troubleshooting

### "Failed to refresh Zoho access token"
- Verify your client ID and secret are correct
- Check that your refresh token is valid and not expired
- Ensure you're using the correct data center (ZOHO_DC)

### "Organization ID required"
- For Zoho Books operations, you must set ZOHO_ORGANIZATION_ID
- Find it in Zoho Books Settings → Organization Profile

### "Invalid scope"
- Make sure you authorized all required scopes when generating the refresh token
- Required scopes: `ZohoCRM.modules.ALL,ZohoBooks.fullaccess.ALL`

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT

## Support

For issues and questions:
- Check the [Zoho API Documentation](https://www.zoho.com/crm/developer/docs/api/)
- Review the [MCP Documentation](https://modelcontextprotocol.io/)
- Open an issue in this repository