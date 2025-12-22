import * as fs from 'fs';
import * as path from 'path';
import { ZohoClient } from './zoho-client.js';

export interface ExportConfig {
  outputDir: string;
  includeModules: {
    crm?: string[];
    books?: {
      invoices?: boolean;
      customers?: boolean;
      items?: boolean;
      estimates?: boolean;
      bills?: boolean;
    };
  };
  format?: 'json' | 'csv';
}

export class ZohoDataExporter {
  private client: ZohoClient;
  private config: ExportConfig;

  constructor(client: ZohoClient, config: ExportConfig) {
    this.client = client;
    this.config = config;

    // Ensure output directory exists
    if (!fs.existsSync(config.outputDir)) {
      fs.mkdirSync(config.outputDir, { recursive: true });
    }
  }

  async exportAll(): Promise<void> {
    console.log('Starting Zoho data export...\n');

    // Export CRM data
    if (this.config.includeModules.crm && this.config.includeModules.crm.length > 0) {
      await this.exportCRMData();
    }

    // Export Books data
    if (this.config.includeModules.books) {
      await this.exportBooksData();
    }

    console.log('\n✅ Export completed successfully!');
    console.log(`📁 Data saved to: ${path.resolve(this.config.outputDir)}`);
  }

  private async exportCRMData(): Promise<void> {
    console.log('📊 Exporting Zoho CRM data...');
    const crmDir = path.join(this.config.outputDir, 'crm');
    if (!fs.existsSync(crmDir)) {
      fs.mkdirSync(crmDir, { recursive: true });
    }

    for (const module of this.config.includeModules.crm!) {
      try {
        console.log(`  - Fetching ${module}...`);

        let allRecords: any[] = [];
        let page = 1;
        let hasMore = true;

        while (hasMore) {
          const response = await this.client.getCRMRecords(module, {
            page,
            per_page: 200,
          });

          if (response.data && response.data.length > 0) {
            allRecords = allRecords.concat(response.data);
            console.log(`    Fetched ${response.data.length} records (page ${page})`);
            page++;

            // Check if there are more records
            if (!response.info?.more_records) {
              hasMore = false;
            }
          } else {
            hasMore = false;
          }
        }

        // Save to file
        const filePath = path.join(crmDir, `${module.toLowerCase()}.json`);
        fs.writeFileSync(filePath, JSON.stringify(allRecords, null, 2));
        console.log(`    ✅ Saved ${allRecords.length} ${module} records`);

        // Add a small delay to avoid rate limiting
        await this.delay(500);
      } catch (error: any) {
        console.error(`    ❌ Error exporting ${module}:`, error.message);
      }
    }
  }

  private async exportBooksData(): Promise<void> {
    console.log('📚 Exporting Zoho Books data...');
    const booksDir = path.join(this.config.outputDir, 'books');
    if (!fs.existsSync(booksDir)) {
      fs.mkdirSync(booksDir, { recursive: true });
    }

    const booksConfig = this.config.includeModules.books!;

    // Export Invoices
    if (booksConfig.invoices) {
      await this.exportBooksResource('Invoices', async () => {
        const response = await this.client.getBooksInvoices();
        return response.invoices || [];
      });
    }

    // Export Customers
    if (booksConfig.customers) {
      await this.exportBooksResource('Customers', async () => {
        const response = await this.client.getBooksCustomers();
        return response.contacts || [];
      });
    }

    // Export Items
    if (booksConfig.items) {
      await this.exportBooksResource('Items', async () => {
        const response = await this.client.getBooksItems();
        return response.items || [];
      });
    }

    // Export Estimates
    if (booksConfig.estimates) {
      await this.exportBooksResource('Estimates', async () => {
        const response = await this.client.getBooksEstimates();
        return response.estimates || [];
      });
    }

    // Export Bills
    if (booksConfig.bills) {
      await this.exportBooksResource('Bills', async () => {
        const response = await this.client.getBooksBills();
        return response.bills || [];
      });
    }
  }

  private async exportBooksResource(
    name: string,
    fetchFn: () => Promise<any[]>
  ): Promise<void> {
    try {
      console.log(`  - Fetching ${name}...`);
      const data = await fetchFn();

      const filePath = path.join(
        this.config.outputDir,
        'books',
        `${name.toLowerCase()}.json`
      );
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
      console.log(`    ✅ Saved ${data.length} ${name}`);

      await this.delay(500);
    } catch (error: any) {
      console.error(`    ❌ Error exporting ${name}:`, error.message);
    }
  }

  async exportCRMModule(moduleName: string): Promise<any[]> {
    console.log(`Exporting ${moduleName}...`);

    let allRecords: any[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const response = await this.client.getCRMRecords(moduleName, {
        page,
        per_page: 200,
      });

      if (response.data && response.data.length > 0) {
        allRecords = allRecords.concat(response.data);
        console.log(`  Fetched ${response.data.length} records (page ${page})`);
        page++;

        if (!response.info?.more_records) {
          hasMore = false;
        }
      } else {
        hasMore = false;
      }

      await this.delay(500);
    }

    return allRecords;
  }

  async exportToCSV(data: any[], filename: string): Promise<void> {
    if (data.length === 0) {
      console.log('No data to export');
      return;
    }

    // Get all unique keys from the data
    const keys = new Set<string>();
    data.forEach((item) => {
      Object.keys(item).forEach((key) => keys.add(key));
    });

    const headers = Array.from(keys);
    const csvLines: string[] = [];

    // Add headers
    csvLines.push(headers.join(','));

    // Add data rows
    data.forEach((item) => {
      const row = headers.map((header) => {
        const value = item[header];
        if (value === null || value === undefined) {
          return '';
        }
        // Escape commas and quotes
        const stringValue = String(value);
        if (stringValue.includes(',') || stringValue.includes('"')) {
          return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
      });
      csvLines.push(row.join(','));
    });

    const filePath = path.join(this.config.outputDir, filename);
    fs.writeFileSync(filePath, csvLines.join('\n'));
    console.log(`✅ Exported to ${filePath}`);
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async generateSummary(): Promise<void> {
    const summary: any = {
      exportDate: new Date().toISOString(),
      files: [],
    };

    const readDir = (dir: string) => {
      if (!fs.existsSync(dir)) return;

      const files = fs.readdirSync(dir);
      files.forEach((file) => {
        const filePath = path.join(dir, file);
        const stats = fs.statSync(filePath);

        if (stats.isFile() && file.endsWith('.json')) {
          const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
          summary.files.push({
            file: path.relative(this.config.outputDir, filePath),
            recordCount: Array.isArray(content) ? content.length : 0,
            size: stats.size,
          });
        } else if (stats.isDirectory()) {
          readDir(filePath);
        }
      });
    };

    readDir(this.config.outputDir);

    const summaryPath = path.join(this.config.outputDir, 'export-summary.json');
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
    console.log('\n📋 Export summary:');
    console.log(JSON.stringify(summary, null, 2));
  }
}
