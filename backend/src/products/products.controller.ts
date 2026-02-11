import {
  Controller,
  Get,
  Post,
  Delete,
  Query,
  Param,
  UploadedFile,
  UseInterceptors,
  HttpException,
  HttpStatus,
  Sse,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody, ApiResponse } from '@nestjs/swagger';
import { Observable, interval, map, takeWhile } from 'rxjs';
import { ProductsService } from './products.service';
import { GetProductsDto } from './dto';
import { UploadStatus } from './entities';

@ApiTags('products')
@Controller('api/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload a CSV file with products' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Upload started successfully' })
  @ApiResponse({ status: 400, description: 'Invalid file' })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB limit
      },
      fileFilter: (req, file, callback) => {
        if (!file.originalname.match(/\.csv$/)) {
          return callback(
            new HttpException('Only CSV files are allowed', HttpStatus.BAD_REQUEST),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  async uploadCsv(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new HttpException('File is required', HttpStatus.BAD_REQUEST);
    }

    return this.productsService.uploadCsv(file);
  }

  @Get('upload/:uploadId/progress')
  @ApiOperation({ summary: 'Get upload progress via polling' })
  async getUploadProgress(@Param('uploadId') uploadId: string) {
    const progress = this.productsService.getUploadProgress(uploadId);
    const upload = await this.productsService.getUploadStatus(uploadId);

    if (!upload) {
      throw new HttpException('Upload not found', HttpStatus.NOT_FOUND);
    }

    return {
      uploadId,
      status: upload.status,
      totalRows: upload.totalRows,
      processedRows: upload.processedRows,
      failedRows: upload.failedRows,
      progress: progress || {
        totalRows: upload.totalRows,
        processedRows: upload.processedRows,
        failedRows: upload.failedRows,
        status: upload.status,
      },
      completedAt: upload.completedAt,
      errorMessage: upload.errorMessage,
    };
  }

  @Sse('upload/:uploadId/progress-stream')
  @ApiOperation({ summary: 'Get real-time upload progress via SSE' })
  progressStream(@Param('uploadId') uploadId: string): Observable<MessageEvent> {
    return interval(500).pipe(
      map(() => {
        const progress = this.productsService.getUploadProgress(uploadId);
        return {
          data: JSON.stringify(progress || { status: 'unknown' }),
        } as MessageEvent;
      }),
      takeWhile((event) => {
        const data = JSON.parse(event.data);
        return (
          data.status !== UploadStatus.COMPLETED &&
          data.status !== UploadStatus.FAILED &&
          data.status !== 'unknown'
        );
      }, true),
    );
  }

  @Get()
  @ApiOperation({ summary: 'Get all products with filtering and sorting' })
  @ApiResponse({ status: 200, description: 'Products retrieved successfully' })
  async getProducts(@Query() filters: GetProductsDto) {
    return this.productsService.getProducts(filters);
  }

  @Get('uploads')
  @ApiOperation({ summary: 'Get all uploads' })
  async getAllUploads() {
    return this.productsService.getAllUploads();
  }

  @Get('upload/:uploadId')
  @ApiOperation({ summary: 'Get upload details' })
  async getUpload(@Param('uploadId') uploadId: string) {
    const upload = await this.productsService.getUploadStatus(uploadId);
    if (!upload) {
      throw new HttpException('Upload not found', HttpStatus.NOT_FOUND);
    }
    return upload;
  }

  @Delete(':productId')
  @ApiOperation({ summary: 'Delete a product by id' })
  async deleteProduct(@Param('productId') productId: string) {
    await this.productsService.deleteProduct(productId);
    return { message: 'Product deleted successfully' };
  }

  @Delete('upload/:uploadId')
  @ApiOperation({ summary: 'Delete an upload and its products' })
  async deleteUpload(@Param('uploadId') uploadId: string) {
    await this.productsService.deleteUpload(uploadId);
    return { message: 'Upload deleted successfully' };
  }
}
