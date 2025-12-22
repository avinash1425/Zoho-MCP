#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import * as dotenv from 'dotenv';
import { ZohoClient } from './zoho-client.js';

// Load environment variables
dotenv.config();

// Validate required environment variables
const requiredEnvVars = ['ZOHO_CLIENT_ID', 'ZOHO_CLIENT_SECRET', 'ZOHO_REFRESH_TOKEN'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`Error: ${envVar} is not set in environment variables`);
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

// Define MCP tools
const tools: Tool[] = [
  // Zoho CRM Tools
  {
    name: 'zoho_crm_get_records',
    description:
      'Get records from Zoho CRM. Supports modules like Leads, Contacts, Accounts, Deals, Tasks, etc.',
    inputSchema: {
      type: 'object',
      properties: {
        module: {
          type: 'string',
          description: 'The CRM module name (e.g., Leads, Contacts, Accounts, Deals)',
        },
        page: {
          type: 'number',
          description: 'Page number for pagination (default: 1)',
        },
        per_page: {
          type: 'number',
          description: 'Records per page (default: 200, max: 200)',
        },
      },
      required: ['module'],
    },
  },
  {
    name: 'zoho_crm_get_record',
    description: 'Get a specific record from Zoho CRM by ID',
    inputSchema: {
      type: 'object',
      properties: {
        module: {
          type: 'string',
          description: 'The CRM module name (e.g., Leads, Contacts, Accounts, Deals)',
        },
        record_id: {
          type: 'string',
          description: 'The record ID',
        },
      },
      required: ['module', 'record_id'],
    },
  },
  {
    name: 'zoho_crm_search',
    description: 'Search for records in Zoho CRM using criteria',
    inputSchema: {
      type: 'object',
      properties: {
        module: {
          type: 'string',
          description: 'The CRM module name (e.g., Leads, Contacts, Accounts, Deals)',
        },
        criteria: {
          type: 'string',
          description: 'Search criteria (e.g., (Email:equals:john@example.com))',
        },
      },
      required: ['module', 'criteria'],
    },
  },
  {
    name: 'zoho_crm_create_record',
    description: 'Create a new record in Zoho CRM',
    inputSchema: {
      type: 'object',
      properties: {
        module: {
          type: 'string',
          description: 'The CRM module name (e.g., Leads, Contacts, Accounts, Deals)',
        },
        data: {
          type: 'object',
          description: 'The record data as a JSON object',
        },
      },
      required: ['module', 'data'],
    },
  },
  {
    name: 'zoho_crm_update_record',
    description: 'Update an existing record in Zoho CRM',
    inputSchema: {
      type: 'object',
      properties: {
        module: {
          type: 'string',
          description: 'The CRM module name (e.g., Leads, Contacts, Accounts, Deals)',
        },
        record_id: {
          type: 'string',
          description: 'The record ID to update',
        },
        data: {
          type: 'object',
          description: 'The updated record data as a JSON object',
        },
      },
      required: ['module', 'record_id', 'data'],
    },
  },
  {
    name: 'zoho_crm_delete_record',
    description: 'Delete a record from Zoho CRM',
    inputSchema: {
      type: 'object',
      properties: {
        module: {
          type: 'string',
          description: 'The CRM module name (e.g., Leads, Contacts, Accounts, Deals)',
        },
        record_id: {
          type: 'string',
          description: 'The record ID to delete',
        },
      },
      required: ['module', 'record_id'],
    },
  },

  // Zoho Books Tools
  {
    name: 'zoho_books_get_invoices',
    description: 'Get invoices from Zoho Books',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          description: 'Filter by status (draft, sent, viewed, etc.)',
        },
        customer_id: {
          type: 'string',
          description: 'Filter by customer ID',
        },
      },
    },
  },
  {
    name: 'zoho_books_get_invoice',
    description: 'Get a specific invoice from Zoho Books by ID',
    inputSchema: {
      type: 'object',
      properties: {
        invoice_id: {
          type: 'string',
          description: 'The invoice ID',
        },
      },
      required: ['invoice_id'],
    },
  },
  {
    name: 'zoho_books_create_invoice',
    description: 'Create a new invoice in Zoho Books',
    inputSchema: {
      type: 'object',
      properties: {
        customer_id: {
          type: 'string',
          description: 'The customer ID',
        },
        line_items: {
          type: 'array',
          description: 'Array of line items with item_id, rate, and quantity',
        },
        data: {
          type: 'object',
          description: 'Additional invoice data (dates, notes, etc.)',
        },
      },
      required: ['customer_id', 'line_items'],
    },
  },
  {
    name: 'zoho_books_get_customers',
    description: 'Get customers (contacts) from Zoho Books',
    inputSchema: {
      type: 'object',
      properties: {
        contact_type: {
          type: 'string',
          description: 'Filter by contact type (customer, vendor)',
        },
      },
    },
  },
  {
    name: 'zoho_books_get_customer',
    description: 'Get a specific customer from Zoho Books by ID',
    inputSchema: {
      type: 'object',
      properties: {
        customer_id: {
          type: 'string',
          description: 'The customer ID',
        },
      },
      required: ['customer_id'],
    },
  },
  {
    name: 'zoho_books_create_customer',
    description: 'Create a new customer in Zoho Books',
    inputSchema: {
      type: 'object',
      properties: {
        contact_name: {
          type: 'string',
          description: 'The customer name',
        },
        email: {
          type: 'string',
          description: 'Customer email',
        },
        data: {
          type: 'object',
          description: 'Additional customer data (phone, address, etc.)',
        },
      },
      required: ['contact_name'],
    },
  },
  {
    name: 'zoho_books_get_items',
    description: 'Get items/products from Zoho Books',
    inputSchema: {
      type: 'object',
      properties: {
        filter_by: {
          type: 'string',
          description: 'Filter items (Status.Active, Status.Inactive)',
        },
      },
    },
  },
  {
    name: 'zoho_books_create_item',
    description: 'Create a new item/product in Zoho Books',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Item name',
        },
        rate: {
          type: 'number',
          description: 'Item rate/price',
        },
        data: {
          type: 'object',
          description: 'Additional item data (description, tax, etc.)',
        },
      },
      required: ['name', 'rate'],
    },
  },
  {
    name: 'zoho_books_get_estimates',
    description: 'Get estimates/quotes from Zoho Books',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          description: 'Filter by status (draft, sent, accepted, declined)',
        },
      },
    },
  },
  {
    name: 'zoho_books_create_estimate',
    description: 'Create a new estimate/quote in Zoho Books',
    inputSchema: {
      type: 'object',
      properties: {
        customer_id: {
          type: 'string',
          description: 'The customer ID',
        },
        line_items: {
          type: 'array',
          description: 'Array of line items',
        },
        data: {
          type: 'object',
          description: 'Additional estimate data',
        },
      },
      required: ['customer_id', 'line_items'],
    },
  },
  {
    name: 'zoho_books_get_bills',
    description: 'Get bills from Zoho Books',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          description: 'Filter by status (draft, open, paid)',
        },
      },
    },
  },
];

// Create MCP server
const server = new Server(
  {
    name: 'zoho-mcp-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle list tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: args } = request.params;

    switch (name) {
      // Zoho CRM Handlers
      case 'zoho_crm_get_records': {
        const result = await zohoClient.getCRMRecords(args.module, {
          page: args.page || 1,
          per_page: args.per_page || 200,
        });
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_crm_get_record': {
        const result = await zohoClient.getCRMRecordById(args.module, args.record_id);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_crm_search': {
        const result = await zohoClient.searchCRM(args.module, args.criteria);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_crm_create_record': {
        const result = await zohoClient.createCRMRecord(args.module, args.data);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_crm_update_record': {
        const result = await zohoClient.updateCRMRecord(
          args.module,
          args.record_id,
          args.data
        );
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_crm_delete_record': {
        const result = await zohoClient.deleteCRMRecord(args.module, args.record_id);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      // Zoho Books Handlers
      case 'zoho_books_get_invoices': {
        const result = await zohoClient.getBooksInvoices(args);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_books_get_invoice': {
        const result = await zohoClient.getBooksInvoiceById(args.invoice_id);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_books_create_invoice': {
        const invoiceData = {
          customer_id: args.customer_id,
          line_items: args.line_items,
          ...args.data,
        };
        const result = await zohoClient.createBooksInvoice(invoiceData);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_books_get_customers': {
        const result = await zohoClient.getBooksCustomers(args);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_books_get_customer': {
        const result = await zohoClient.getBooksCustomerById(args.customer_id);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_books_create_customer': {
        const customerData = {
          contact_name: args.contact_name,
          email: args.email,
          ...args.data,
        };
        const result = await zohoClient.createBooksCustomer(customerData);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_books_get_items': {
        const result = await zohoClient.getBooksItems(args);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_books_create_item': {
        const itemData = {
          name: args.name,
          rate: args.rate,
          ...args.data,
        };
        const result = await zohoClient.createBooksItem(itemData);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_books_get_estimates': {
        const result = await zohoClient.getBooksEstimates(args);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_books_create_estimate': {
        const estimateData = {
          customer_id: args.customer_id,
          line_items: args.line_items,
          ...args.data,
        };
        const result = await zohoClient.createBooksEstimate(estimateData);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      case 'zoho_books_get_bills': {
        const result = await zohoClient.getBooksBills(args);
        return {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
        };
      }

      default:
        return {
          content: [{ type: 'text', text: `Unknown tool: ${name}` }],
          isError: true,
        };
    }
  } catch (error: any) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}\n${error.response?.data ? JSON.stringify(error.response.data, null, 2) : ''}`,
        },
      ],
      isError: true,
    };
  }
});

// Start server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Zoho MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error in main():', error);
  process.exit(1);
});
