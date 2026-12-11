import {
  BadRequestException,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '@/prisma/prisma.service';
import { StorageService } from '@/storage/storage.service';
import { AttachmentService } from './attachment.service';
import { PresignAttachmentDto } from './dto/presign-attachment.dto';

const USER_ID = 'user-1';
const PROPERTY_ID = '6f1c1c2e-8a0e-4f43-9d8e-2b7d0c4f1a11';

const photo: PresignAttachmentDto = {
  kind: 'PROPERTY_PHOTO',
  parentType: 'PROPERTY',
  parentId: PROPERTY_ID,
  fileName: 'Living room (1).jpg',
  contentType: 'image/jpeg',
  sizeBytes: 2_000_000,
};

describe('AttachmentService', () => {
  let service: AttachmentService;
  const prisma = {
    property: { findFirst: jest.fn() },
    unit: { findFirst: jest.fn() },
    attachment: {
      count: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };
  const storage = {
    assertEnabled: jest.fn(),
    presignPut: jest.fn(),
    presignGet: jest.fn(),
    head: jest.fn(),
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    prisma.property.findFirst.mockResolvedValue({ id: PROPERTY_ID });
    prisma.attachment.count.mockResolvedValue(0);
    prisma.attachment.create.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({ ...data, caption: null, createdAt: new Date() }),
    );
    storage.presignPut.mockResolvedValue('https://r2.example/upload');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttachmentService,
        { provide: PrismaService, useValue: prisma },
        { provide: StorageService, useValue: storage },
      ],
    }).compile();

    service = module.get<AttachmentService>(AttachmentService);
  });

  describe('presign', () => {
    it('should save nothing while file storage is off', async () => {
      storage.assertEnabled.mockImplementation(() => {
        throw new ServiceUnavailableException();
      });

      await expect(service.presign(USER_ID, photo)).rejects.toThrow(
        ServiceUnavailableException,
      );
      expect(prisma.attachment.create).not.toHaveBeenCalled();
    });

    it('should reject a file over the size limit', async () => {
      await expect(
        service.presign(USER_ID, { ...photo, sizeBytes: 11 * 1024 * 1024 }),
      ).rejects.toThrow(PayloadTooLargeException);
      expect(prisma.attachment.create).not.toHaveBeenCalled();
    });

    it("should reject a kind that doesn't match the parent", async () => {
      await expect(
        service.presign(USER_ID, { ...photo, kind: 'LEASE_DOCUMENT' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject a file type the kind does not allow', async () => {
      await expect(
        service.presign(USER_ID, { ...photo, contentType: 'application/pdf' }),
      ).rejects.toThrow(BadRequestException);
    });

    it("should return 404 for another user's property", async () => {
      prisma.property.findFirst.mockResolvedValue(null);

      await expect(service.presign(USER_ID, photo)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.property.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: PROPERTY_ID, userId: USER_ID },
        }),
      );
    });

    it('should build the key under users/<userId>', async () => {
      const result = await service.presign(USER_ID, photo);

      const [key, contentType, size] = storage.presignPut.mock
        .calls[0] as unknown[];
      expect(key).toMatch(
        new RegExp(
          `^users/${USER_ID}/property_photo/${PROPERTY_ID}/[0-9a-f-]{36}-Living-room-1-\\.jpg$`,
        ),
      );
      expect(contentType).toBe('image/jpeg');
      expect(size).toBe(2_000_000);
      const [{ data }] = prisma.attachment.create.mock.calls[0] as [
        { data: Record<string, unknown> },
      ];
      expect(data).toMatchObject({ propertyId: PROPERTY_ID, key });
      expect(result.uploadUrl).toBe('https://r2.example/upload');
      expect(result.attachment).not.toHaveProperty('key');
    });
  });

  describe('complete', () => {
    it('should not mark the file ready when R2 has no object', async () => {
      prisma.attachment.findFirst.mockResolvedValue({
        id: 'attachment-1',
        key: 'users/user-1/x',
        status: 'PENDING',
      });
      storage.head.mockResolvedValue(null);

      await expect(service.complete(USER_ID, 'attachment-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.attachment.update).not.toHaveBeenCalled();
    });
  });
});
