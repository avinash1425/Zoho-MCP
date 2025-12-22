# Quick Setup Guide

## 1. Install Dependencies
```bash
npm install
```

## 2. Get Zoho Credentials

### Create OAuth Client
1. Visit https://api-console.zoho.com/
2. Click "Add Client" → "Server-based Applications"
3. Enter details and save Client ID & Client Secret

### Generate Refresh Token
1. Create authorization URL (replace YOUR_CLIENT_ID):
```
https://accounts.zoho.com/oauth/v2/auth?scope=ZohoCRM.modules.ALL,ZohoBooks.fullaccess.ALL&client_id=YOUR_CLIENT_ID&response_type=code&access_type=offline&redirect_uri=http://localhost:3000/callback
```

2. Open URL in browser and authorize
3. Copy the `code` from redirect URL
4. Exchange for refresh token:
```bash
curl -X POST https://accounts.zoho.com/oauth/v2/token \
  -d "code=YOUR_CODE" \
  -d "client_id=YOUR_CLIENT_ID" \
  -d "client_secret=YOUR_CLIENT_SECRET" \
  -d "redirect_uri=http://localhost:3000/callback" \
  -d "grant_type=authorization_code"
```

5. Save the `refresh_token`

## 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with your credentials
```

## 4. Build
```bash
npm run build
```

## 5. Configure Claude Desktop

Edit config file:
- **MacOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

Add:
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

## 6. Restart Claude Desktop

You're ready to use Zoho with Claude!

## Test Commands

Try asking Claude:
- "Show me all my CRM leads"
- "Create a new contact"
- "List recent invoices from Zoho Books"
