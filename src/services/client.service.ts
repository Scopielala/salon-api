// Purpose: Normalizes client phone identity and manages client sessions and profiles. Connects client controllers to client and refresh-token repositories.
import type { createClientRepository } from '../repositories/client.repository.js';
import type { createRefreshTokenService } from './refreshToken.service.js';
import { AppError } from '../utils/appError.js';
import { normalizePhoneNumber } from '../utils/phoneNormalizer.js';
import { signToken } from '../utils/jwt.js';

type ClientRepository = ReturnType<typeof createClientRepository>;
type RefreshTokenService = ReturnType<typeof createRefreshTokenService>;

export interface ClientLoginInput {
  phone?: string;
  name?: string | null;
}

export function createClientService(
  clientRepository: ClientRepository,
  refreshTokenService: RefreshTokenService
) {
  return {
    async clientLogin(data: ClientLoginInput) {
      const normalizedPhone = normalizePhoneNumber(data.phone);
      if (!normalizedPhone) {
        throw new AppError('A valid phone number is required', 400);
      }

      const name = data.name?.trim();
      const existing = await clientRepository.findByPhone(normalizedPhone);

      if (!existing && !name) {
        throw new AppError('Name is required for first-time registration', 400);
      }

      const client = await clientRepository.upsertByPhone(normalizedPhone, name!);
      const token = signToken(
        { id: client.id, type: 'client' },
        process.env.JWT_CLIENT_SECRET,
        process.env.JWT_CLIENT_EXPIRES_IN
      );
      const refreshToken = await refreshTokenService.issueToken('client', client.id);

      return { token, refreshToken, client };
    },

    async refreshClient(refreshToken: unknown) {
      const refreshed = await refreshTokenService.rotate(refreshToken, 'client');
      const client = await clientRepository.findById(refreshed.subjectId);
      if (!client) {
        await refreshTokenService.revoke(refreshed.token, 'client');
        throw new AppError('Invalid or expired refresh token', 401);
      }

      return {
        token: signToken(
          { id: client.id, type: 'client' },
          process.env.JWT_CLIENT_SECRET,
          process.env.JWT_CLIENT_EXPIRES_IN
        ),
        refreshToken: refreshed.token,
      };
    },

    logoutClient(refreshToken: unknown) {
      return refreshTokenService.revoke(refreshToken, 'client');
    },

    async getProfile(clientId: number) {
      const client = await clientRepository.findById(clientId);
      if (!client) {
        throw new AppError('Client not found', 404);
      }
      return client;
    },
  };
}
