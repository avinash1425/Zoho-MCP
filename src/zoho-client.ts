import axios, { AxiosInstance } from 'axios';

export interface ZohoConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  dc: string;
  organizationId?: string;
}

export class ZohoClient {
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;
  private config: ZohoConfig;
  private crmClient: AxiosInstance;
  private booksClient: AxiosInstance;

  constructor(config: ZohoConfig) {
    this.config = config;

    // Initialize API clients
    this.crmClient = axios.create({
      baseURL: `https://www.zohoapis.${config.dc}/crm/v6`,
    });

    this.booksClient = axios.create({
      baseURL: `https://www.zohoapis.${config.dc}/books/v3`,
    });

    // Add request interceptors to automatically add auth headers
    this.crmClient.interceptors.request.use(async (config) => {
      const token = await this.getAccessToken();
      config.headers.Authorization = `Zoho-oauthtoken ${token}`;
      return config;
    });

    this.booksClient.interceptors.request.use(async (config) => {
      const token = await this.getAccessToken();
      config.headers.Authorization = `Zoho-oauthtoken ${token}`;
      if (this.config.organizationId) {
        config.params = { ...config.params, organization_id: this.config.organizationId };
      }
      return config;
    });
  }

  private async getAccessToken(): Promise<string> {
    // Check if we have a valid token
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return this.accessToken;
    }

    // Refresh the token
    try {
      const response = await axios.post(
        `https://accounts.zoho.${this.config.dc}/oauth/v2/token`,
        null,
        {
          params: {
            refresh_token: this.config.refreshToken,
            client_id: this.config.clientId,
            client_secret: this.config.clientSecret,
            grant_type: 'refresh_token',
          },
        }
      );

      this.accessToken = response.data.access_token;
      // Set expiry to 5 minutes before actual expiry
      this.tokenExpiry = Date.now() + (response.data.expires_in - 300) * 1000;

      return this.accessToken;
    } catch (error) {
      throw new Error(`Failed to refresh Zoho access token: ${error}`);
    }
  }

  // Zoho CRM Methods
  async getCRMRecords(module: string, params?: any) {
    const response = await this.crmClient.get(`/${module}`, { params });
    return response.data;
  }

  async getCRMRecordById(module: string, recordId: string) {
    const response = await this.crmClient.get(`/${module}/${recordId}`);
    return response.data;
  }

  async createCRMRecord(module: string, data: any) {
    const response = await this.crmClient.post(`/${module}`, { data: [data] });
    return response.data;
  }

  async updateCRMRecord(module: string, recordId: string, data: any) {
    const response = await this.crmClient.put(`/${module}/${recordId}`, { data: [data] });
    return response.data;
  }

  async deleteCRMRecord(module: string, recordId: string) {
    const response = await this.crmClient.delete(`/${module}/${recordId}`);
    return response.data;
  }

  async searchCRM(module: string, criteria: string) {
    const response = await this.crmClient.get(`/${module}/search`, {
      params: { criteria },
    });
    return response.data;
  }

  // Zoho Books Methods
  async getBooksInvoices(params?: any) {
    const response = await this.booksClient.get('/invoices', { params });
    return response.data;
  }

  async getBooksInvoiceById(invoiceId: string) {
    const response = await this.booksClient.get(`/invoices/${invoiceId}`);
    return response.data;
  }

  async createBooksInvoice(data: any) {
    const response = await this.booksClient.post('/invoices', data);
    return response.data;
  }

  async updateBooksInvoice(invoiceId: string, data: any) {
    const response = await this.booksClient.put(`/invoices/${invoiceId}`, data);
    return response.data;
  }

  async getBooksCustomers(params?: any) {
    const response = await this.booksClient.get('/contacts', { params });
    return response.data;
  }

  async getBooksCustomerById(customerId: string) {
    const response = await this.booksClient.get(`/contacts/${customerId}`);
    return response.data;
  }

  async createBooksCustomer(data: any) {
    const response = await this.booksClient.post('/contacts', data);
    return response.data;
  }

  async updateBooksCustomer(customerId: string, data: any) {
    const response = await this.booksClient.put(`/contacts/${customerId}`, data);
    return response.data;
  }

  async getBooksItems(params?: any) {
    const response = await this.booksClient.get('/items', { params });
    return response.data;
  }

  async createBooksItem(data: any) {
    const response = await this.booksClient.post('/items', data);
    return response.data;
  }

  async getBooksEstimates(params?: any) {
    const response = await this.booksClient.get('/estimates', { params });
    return response.data;
  }

  async createBooksEstimate(data: any) {
    const response = await this.booksClient.post('/estimates', data);
    return response.data;
  }

  async getBooksBills(params?: any) {
    const response = await this.booksClient.get('/bills', { params });
    return response.data;
  }

  async createBooksBill(data: any) {
    const response = await this.booksClient.post('/bills', data);
    return response.data;
  }
}
