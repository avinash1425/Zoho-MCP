#!/usr/bin/env node

import * as dotenv from 'dotenv';
import { ZohoClient } from './zoho-client.js';
import { ZohoDataExporter } from './data-export.js';
import * as path from 'path';

// Load environment variables
dotenv.config();

// Validate required environment variables
const requiredEnvVars = ['ZOHO_CLIENT_ID', 'ZOHO_CLIENT_SECRET', 'ZOHO_REFRESH_TOKEN'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`Error: ${envVar} is not set in environment variables`);
    console.error('Please create a .env file with your Zoho credentials');
    process.exit(1);
  }
}

// Initialize Zoho client
const zohoClient = new ZohoClient({
  clientId: process.env.ZOHO_CLIENT_ID!,
  clientSecret: process.env.ZOHO_CLIENT_SECRET!,
  refreshToken: process.env.ZOHO_REFRESH_TOKEN!,
  dc: process.env.ZOHO_DC || 'com',
  organizationId: process.env.ZOHO_ORGANIZATION_ID,
});

async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || 'help';

  switch (command) {
    case 'export':
      await handleExport(args.slice(1));
      break;

    case 'export-crm':
      await handleExportCRM(args.slice(1));
      break;

    case 'export-books':
      await handleExportBooks();
      break;

    case 'list-leads':
      await handleListRecords('Leads');
      break;

    case 'list-contacts':
      await handleListRecords('Contacts');
      break;

    case 'list-accounts':
      await handleListRecords('Accounts');
      break;

    case 'list-deals':
      await handleListRecords('Deals');
      break;

    case 'list-invoices':
      await handleListInvoices();
      break;

    case 'list-customers':
      await handleListCustomers();
      break;

    case 'test':
      await handleTest();
      break;

    case 'help':
    default:
      printHelp();
      break;
  }
}

async function handleExport(args: string[]) {
  const outputDir = args[0] || './zoho-data';

  console.log('🚀 Starting full Zoho data export...\n');

  const exporter = new ZohoDataExporter(zohoClient, {
    outputDir,
    includeModules: {
      crm: ['Leads', 'Contacts', 'Accounts', 'Deals', 'Tasks', 'Calls', 'Meetings'],
      books: {
        invoices: true,
        customers: true,
        items: true,
        estimates: true,
        bills: true,
      },
    },
  });

  await exporter.exportAll();
  await exporter.generateSummary();
}

async function handleExportCRM(args: string[]) {
  const modules = args.length > 0 ? args : ['Leads', 'Contacts', 'Accounts', 'Deals'];
  const outputDir = './zoho-data';

  console.log(`🚀 Exporting CRM modules: ${modules.join(', ')}\n`);

  const exporter = new ZohoDataExporter(zohoClient, {
    outputDir,
    includeModules: {
      crm: modules,
    },
  });

  await exporter.exportAll();
  await exporter.generateSummary();
}

async function handleExportBooks() {
  const outputDir = './zoho-data';

  console.log('🚀 Exporting Zoho Books data...\n');

  const exporter = new ZohoDataExporter(zohoClient, {
    outputDir,
    includeModules: {
      books: {
        invoices: true,
        customers: true,
        items: true,
        estimates: true,
        bills: true,
      },
    },
  });

  await exporter.exportAll();
  await exporter.generateSummary();
}

async function handleListRecords(module: string) {
  try {
    console.log(`📋 Fetching ${module} from Zoho CRM...\n`);

    const response = await zohoClient.getCRMRecords(module, {
      page: 1,
      per_page: 10,
    });

    if (response.data && response.data.length > 0) {
      console.log(`Found ${response.data.length} ${module}:\n`);
      response.data.forEach((record: any, index: number) => {
        console.log(`${index + 1}. ${record.Full_Name || record.Account_Name || record.Deal_Name || record.Subject || 'N/A'}`);
        console.log(`   ID: ${record.id}`);
        console.log(`   Created: ${record.Created_Time}`);
        console.log('');
      });
    } else {
      console.log(`No ${module} found.`);
    }
  } catch (error: any) {
    console.error('Error:', error.message);
    if (error.response?.data) {
      console.error('Details:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

async function handleListInvoices() {
  try {
    console.log('📋 Fetching Invoices from Zoho Books...\n');

    const response = await zohoClient.getBooksInvoices();

    if (response.invoices && response.invoices.length > 0) {
      console.log(`Found ${response.invoices.length} invoices:\n`);
      response.invoices.slice(0, 10).forEach((invoice: any, index: number) => {
        console.log(`${index + 1}. Invoice #${invoice.invoice_number}`);
        console.log(`   Customer: ${invoice.customer_name}`);
        console.log(`   Amount: ${invoice.currency_symbol}${invoice.total}`);
        console.log(`   Status: ${invoice.status}`);
        console.log(`   Date: ${invoice.date}`);
        console.log('');
      });
    } else {
      console.log('No invoices found.');
    }
  } catch (error: any) {
    console.error('Error:', error.message);
    if (error.response?.data) {
      console.error('Details:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

async function handleListCustomers() {
  try {
    console.log('📋 Fetching Customers from Zoho Books...\n');

    const response = await zohoClient.getBooksCustomers();

    if (response.contacts && response.contacts.length > 0) {
      console.log(`Found ${response.contacts.length} customers:\n`);
      response.contacts.slice(0, 10).forEach((customer: any, index: number) => {
        console.log(`${index + 1}. ${customer.contact_name}`);
        console.log(`   Email: ${customer.email || 'N/A'}`);
        console.log(`   Company: ${customer.company_name || 'N/A'}`);
        console.log('');
      });
    } else {
      console.log('No customers found.');
    }
  } catch (error: any) {
    console.error('Error:', error.message);
    if (error.response?.data) {
      console.error('Details:', JSON.stringify(error.response.data, null, 2));
    }
  }
}

async function handleTest() {
  console.log('🧪 Testing Zoho API connection...\n');

  // Test CRM
  try {
    console.log('Testing Zoho CRM...');
    const crmResponse = await zohoClient.getCRMRecords('Leads', { per_page: 1 });
    console.log('✅ Zoho CRM connection successful!');
    console.log(`   Found ${crmResponse.info?.count || 0} leads\n`);
  } catch (error: any) {
    console.error('❌ Zoho CRM connection failed:', error.message, '\n');
  }

  // Test Books
  try {
    console.log('Testing Zoho Books...');
    const booksResponse = await zohoClient.getBooksInvoices();
    console.log('✅ Zoho Books connection successful!');
    console.log(`   Found ${booksResponse.invoices?.length || 0} invoices\n`);
  } catch (error: any) {
    console.error('❌ Zoho Books connection failed:', error.message);
    if (error.message.includes('organization_id')) {
      console.error('   Make sure ZOHO_ORGANIZATION_ID is set in your .env file\n');
    }
  }
}

function printHelp() {
  console.log(`
Zoho Data CLI - Fetch and export data from Zoho CRM and Books

Usage: npm run cli <command> [options]

Commands:
  export [dir]              Export all data (CRM + Books) to directory (default: ./zoho-data)
  export-crm [modules...]   Export CRM data (specific modules or all)
  export-books              Export Zoho Books data only

  list-leads                List recent leads from CRM
  list-contacts             List recent contacts from CRM
  list-accounts             List recent accounts from CRM
  list-deals                List recent deals from CRM

  list-invoices             List recent invoices from Books
  list-customers            List customers from Books

  test                      Test API connection to Zoho CRM and Books
  help                      Show this help message

Examples:
  npm run cli export                          # Export all data
  npm run cli export ./my-backup              # Export to specific directory
  npm run cli export-crm Leads Contacts       # Export only Leads and Contacts
  npm run cli list-leads                      # Show recent leads
  npm run cli test                            # Test connection

Note: Make sure your .env file is configured with Zoho credentials before running commands.
`);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
