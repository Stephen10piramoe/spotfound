import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { randomUUID } from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';

const ALLOWED_IMAGE_FORMATS = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'avif',
];

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

@Injectable()
export class CloudinaryService {
  private readonly cloudName: string;
  private readonly apiKey: string;
  private readonly apiSecret: string;

  constructor() {
    this.cloudName = process.env.CLOUDINARY_CLOUD_NAME ?? '';
    this.apiKey = process.env.CLOUDINARY_API_KEY ?? '';
    this.apiSecret = process.env.CLOUDINARY_API_SECRET ?? '';

    if (!this.cloudName || !this.apiKey || !this.apiSecret) {
      throw new InternalServerErrorException(
        'Cloudinary credentials are not configured.',
      );
    }

    cloudinary.config({
      cloud_name: this.cloudName,
      api_key: this.apiKey,
      api_secret: this.apiSecret,
      secure: true,
    });
  }

  createPropertyImageUploadSignature(propertyId: string) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `spotfound/properties/${propertyId}`;
    const publicId = `${folder}/${randomUUID()}`;

    const parametersToSign = {
      public_id: publicId,
      timestamp,
    };

    const signature = cloudinary.utils.api_sign_request(
      parametersToSign,
      this.apiSecret,
    );

    return {
      cloudName: this.cloudName,
      apiKey: this.apiKey,
      timestamp,
      folder,
      publicId,
      signature,
      uploadUrl: `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`,
    };
  }

  async verifyPropertyImage(propertyId: string, publicId: string) {
    const expectedFolder = `spotfound/properties/${propertyId}/`;

    if (
      !publicId.startsWith(expectedFolder) ||
      !/^[0-9a-f-]{36}$/i.test(publicId.slice(expectedFolder.length))
    ) {
      throw new BadRequestException(
        'Invalid Cloudinary image identifier for this property.',
      );
    }

    let asset: Awaited<ReturnType<typeof cloudinary.api.resource>>;

    try {
      asset = await cloudinary.api.resource(publicId, {
        resource_type: 'image',
      });
    } catch {
      throw new BadRequestException(
        'The uploaded image could not be verified in Cloudinary.',
      );
    }

    if (
      asset.public_id !== publicId ||
      asset.resource_type !== 'image' ||
      !asset.secure_url?.startsWith('https://')
    ) {
      throw new BadRequestException(
        'The Cloudinary asset is not a valid property image.',
      );
    }

    if (!ALLOWED_IMAGE_FORMATS.includes(asset.format)) {
      await this.deletePropertyImage(publicId);

      throw new BadRequestException(
        'Unsupported image format. Use JPG, PNG, WebP or AVIF.',
      );
    }

    if (asset.bytes > MAX_IMAGE_SIZE_BYTES) {
      await this.deletePropertyImage(publicId);

      throw new BadRequestException(
        'Property images must not exceed 10 MB.',
      );
    }

    return {
      publicId: asset.public_id,
      imageUrl: asset.secure_url,
      format: asset.format,
      bytes: asset.bytes,
      width: asset.width,
      height: asset.height,
    };
  }

  async deletePropertyImage(publicId: string): Promise<void> {
    try {
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true,
      });

      if (result.result !== 'ok' && result.result !== 'not found') {
        throw new Error('Cloudinary image deletion was unsuccessful.');
      }
    } catch {
      throw new InternalServerErrorException(
        'Unable to delete the image from Cloudinary.',
      );
    }
  }
}
