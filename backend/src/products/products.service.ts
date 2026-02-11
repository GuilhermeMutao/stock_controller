import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Readable } from 'stream';
import { parse } from 'csv-parse';
import { Product, Upload, UploadStatus } from './entities';
import { GetProductsDto } from './dto';
import { ExchangeRateService } from '../exchange-rate/exchange-rate.service';

interface CsvRow {
  name: string;
  price: string;
  expiration: string;
}

export interface ProcessingProgress {
  uploadId: string;
  totalRows: number;
  processedRows: number;
  failedRows: number;
  status: UploadStatus;
}

@Injectable()
export class ProductsService {
  private processingProgress: Map<string, ProcessingProgress> = new Map();

  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Upload)
    private readonly uploadRepository: Repository<Upload>,
    private readonly exchangeRateService: ExchangeRateService,
  ) {}

  async uploadCsv(file: Express.Multer.File): Promise<{ uploadId: string }> {
    // Create upload record
    const upload = this.uploadRepository.create({
      filename: file.originalname,
      status: UploadStatus.PROCESSING,
    });
    await this.uploadRepository.save(upload);

    // Initialize progress tracking
    this.processingProgress.set(upload.id, {
      uploadId: upload.id,
      totalRows: 0,
      processedRows: 0,
      failedRows: 0,
      status: UploadStatus.PROCESSING,
    });

    // Process CSV in background
    this.processCsvFile(upload.id, file.buffer).catch((error) => {
      console.error('CSV processing failed:', error);
    });

    return { uploadId: upload.id };
  }

  private async processCsvFile(uploadId: string, buffer: Buffer): Promise<void> {
    const upload = await this.uploadRepository.findOne({ where: { id: uploadId } });
    if (!upload) return;

    try {
      // Fetch exchange rates at the time of upload
      const exchangeRates = await this.exchangeRateService.getExchangeRates();
      upload.exchangeRatesSnapshot = exchangeRates;

      // Count total rows first
      const rows = await this.parseCsvBuffer(buffer);
      const totalRows = rows.length;
      
      upload.totalRows = totalRows;
      await this.uploadRepository.save(upload);

      this.updateProgress(uploadId, { totalRows });

      // Process in batches for better performance
      const batchSize = 1000;
      let processedRows = 0;
      let failedRows = 0;
      const products: Partial<Product>[] = [];

      for (const row of rows) {
        try {
          const product = this.parseProductRow(row, uploadId, exchangeRates);
          if (product) {
            products.push(product);
          } else {
            failedRows++;
          }
        } catch (error) {
          failedRows++;
        }
        processedRows++;

        // Update progress periodically
        if (processedRows % 100 === 0) {
          this.updateProgress(uploadId, { processedRows, failedRows });
        }

        // Insert in batches
        if (products.length >= batchSize) {
          await this.productRepository
            .createQueryBuilder()
            .insert()
            .into(Product)
            .values(products)
            .execute();
          products.length = 0;
        }
      }

      // Insert remaining products
      if (products.length > 0) {
        await this.productRepository
          .createQueryBuilder()
          .insert()
          .into(Product)
          .values(products)
          .execute();
      }

      // Update upload status
      upload.status = UploadStatus.COMPLETED;
      upload.processedRows = processedRows;
      upload.failedRows = failedRows;
      upload.completedAt = new Date();
      await this.uploadRepository.save(upload);

      this.updateProgress(uploadId, {
        processedRows,
        failedRows,
        status: UploadStatus.COMPLETED,
      });
    } catch (error) {
      upload.status = UploadStatus.FAILED;
      upload.errorMessage = error instanceof Error ? error.message : 'Unknown error';
      await this.uploadRepository.save(upload);

      this.updateProgress(uploadId, { status: UploadStatus.FAILED });
      throw error;
    }
  }

  private async parseCsvBuffer(buffer: Buffer): Promise<CsvRow[]> {
    return new Promise((resolve, reject) => {
      const rows: CsvRow[] = [];
      const parser = parse({
        delimiter: ';',
        columns: true,
        skip_empty_lines: true,
        trim: true,
        relax_quotes: true,
        relax_column_count: true,
      });

      parser.on('readable', () => {
        let record;
        while ((record = parser.read()) !== null) {
          rows.push(record);
        }
      });

      parser.on('error', (err) => reject(err));
      parser.on('end', () => resolve(rows));

      const stream = Readable.from(buffer);
      stream.pipe(parser);
    });
  }

  private parseProductRow(
    row: CsvRow,
    uploadId: string,
    exchangeRates: Record<string, number>,
  ): Partial<Product> | null {
    const { name, price, expiration } = row;

    // Validate required fields
    if (!name || !price || !expiration) {
      return null;
    }

    // Sanitize name (remove potential XSS)
    const sanitizedName = this.sanitizeString(name);

    // Parse price (remove $ and convert to number)
    const priceValue = parseFloat(price.replace(/[$,]/g, ''));
    if (isNaN(priceValue)) {
      return null;
    }

    // Parse expiration date
    const expirationDate = this.parseDate(expiration);
    if (!expirationDate) {
      return null;
    }

    // Calculate prices in different currencies
    const pricesInCurrencies: Record<string, number> = {};
    for (const [currency, rate] of Object.entries(exchangeRates)) {
      pricesInCurrencies[currency] = Math.round(priceValue * rate * 100) / 100;
    }

    return {
      name: sanitizedName,
      price: priceValue,
      currency: 'USD',
      expiration: expirationDate,
      exchangeRates,
      pricesInCurrencies,
      uploadId,
    };
  }

  private sanitizeString(str: string): string {
    return str
      .replace(/<[^>]*>/g, '') // Remove HTML tags
      .replace(/[<>]/g, '') // Remove any remaining < or >
      .trim();
  }

  private parseDate(dateStr: string): Date | null {
    // Handle format: M/D/YYYY
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      const month = parseInt(parts[0], 10);
      const day = parseInt(parts[1], 10);
      const year = parseInt(parts[2], 10);
      
      if (!isNaN(month) && !isNaN(day) && !isNaN(year)) {
        return new Date(year, month - 1, day);
      }
    }
    return null;
  }

  private updateProgress(
    uploadId: string,
    update: Partial<ProcessingProgress>,
  ): void {
    const current = this.processingProgress.get(uploadId);
    if (current) {
      this.processingProgress.set(uploadId, { ...current, ...update });
    }
  }

  getUploadProgress(uploadId: string): ProcessingProgress | null {
    return this.processingProgress.get(uploadId) || null;
  }

  async getUploadStatus(uploadId: string): Promise<Upload | null> {
    return this.uploadRepository.findOne({ where: { id: uploadId } });
  }

  async getProducts(filters: GetProductsDto) {
    const {
      name,
      minPrice,
      maxPrice,
      expirationFrom,
      expirationTo,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      page = 1,
      limit = 20,
      uploadId,
    } = filters;

    const queryBuilder = this.productRepository.createQueryBuilder('product');

    // Apply filters
    if (name) {
      queryBuilder.andWhere('product.name ILIKE :name', { name: `%${name}%` });
    }

    if (minPrice !== undefined) {
      queryBuilder.andWhere('product.price >= :minPrice', { minPrice });
    }

    if (maxPrice !== undefined) {
      queryBuilder.andWhere('product.price <= :maxPrice', { maxPrice });
    }

    if (expirationFrom) {
      queryBuilder.andWhere('product.expiration::date >= :expirationFrom', {
        expirationFrom,
      });
    }

    if (expirationTo) {
      queryBuilder.andWhere('product.expiration::date <= :expirationTo', {
        expirationTo,
      });
    }

    if (uploadId) {
      queryBuilder.andWhere('product.uploadId = :uploadId', { uploadId });
    }

    // Apply sorting
    const sortField = sortBy === 'expiration' ? 'product.expiration' : `product.${sortBy}`;
    queryBuilder.orderBy(sortField, sortOrder);

    // Apply pagination
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [products, total] = await queryBuilder.getManyAndCount();

    return {
      data: products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getAllUploads() {
    return this.uploadRepository.find({
      order: { createdAt: 'DESC' },
      select: [
        'id',
        'filename',
        'status',
        'totalRows',
        'processedRows',
        'failedRows',
        'createdAt',
        'completedAt',
      ],
    });
  }

  async deleteProduct(productId: string): Promise<void> {
    const result = await this.productRepository.delete(productId);
    if (result.affected === 0) {
      throw new NotFoundException('Product not found');
    }
  }

  async deleteUpload(uploadId: string): Promise<void> {
    await this.uploadRepository.delete(uploadId);
  }
}
