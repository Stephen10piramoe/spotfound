import {
  BadGatewayException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

interface GoogleGeocodingResponse {
  results?: {
    formattedAddress?: string;
    location?: {
      latitude?: number;
      longitude?: number;
    };
  }[];
}

@Injectable()
export class GeocodingService {
  async search(query: string) {
    const apiKey = process.env.GOOGLE_MAPS_GEOCODING_API_KEY;

    if (!apiKey) {
      throw new InternalServerErrorException(
        'Geocoding service is not configured.',
      );
    }

    const address = encodeURIComponent(query.trim());
    const url = `https://geocode.googleapis.com/v4/geocode/address/${address}`;

    let response: Response;

    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': apiKey,
        },
      });
    } catch {
      throw new BadGatewayException(
        'Unable to connect to the geocoding service.',
      );
    }

    if (!response.ok) {
      throw new BadGatewayException(
        'The geocoding service could not process this location.',
      );
    }

    const data =
      (await response.json()) as GoogleGeocodingResponse;

    const result = data.results?.[0];
    const latitude = result?.location?.latitude;
    const longitude = result?.location?.longitude;

    if (
      !result ||
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      throw new NotFoundException(
        'No matching location was found.',
      );
    }

    return {
      formattedAddress: result.formattedAddress ?? query.trim(),
      latitude,
      longitude,
    };
  }
}
