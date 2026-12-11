import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { type Attachment, AttachmentStatus } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import {
  StorageService,
  UPLOAD_URL_TTL_SECONDS,
} from '@/storage/storage.service';
import {
  ATTACHMENT_RULES,
  type AttachmentParentType,
  MAX_FILES_PER_PARENT,
  buildAttachmentKey,
} from './attachment-rules';
import { PresignAttachmentDto } from './dto/presign-attachment.dto';
import { ListAttachmentsQueryDto } from './dto/list-attachments-query.dto';
import { UpdateAttachmentDto } from './dto/update-attachment.dto';

const ATTACHMENT_NOT_FOUND = 'File not found.';

const PARENT_NOT_FOUND: Record<AttachmentParentType, string> = {
  PROPERTY: 'Property not found.',
  UNIT: 'Unit not found.',
  LEASE: 'Lease not found.',
  PAYMENT: 'Payment not found.',
  MAINTENANCE_REQUEST: 'Maintenance request not found.',
};

const PARENT_COLUMN = {
  PROPERTY: 'propertyId',
  UNIT: 'unitId',
  LEASE: 'leaseId',
  PAYMENT: 'paymentId',
  MAINTENANCE_REQUEST: 'maintenanceRequestId',
} as const satisfies Record<AttachmentParentType, keyof Attachment>;

// The R2 key and the owner stay on the server; the browser gets a signed URL.
function toAttachmentResponse(attachment: Attachment, url?: string) {
  return {
    id: attachment.id,
    kind: attachment.kind,
    fileName: attachment.fileName,
    contentType: attachment.contentType,
    sizeBytes: attachment.sizeBytes,
    caption: attachment.caption,
    createdAt: attachment.createdAt,
    url,
  };
}

@Injectable()
export class AttachmentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  private async findParent(
    userId: string,
    parentType: AttachmentParentType,
    parentId: string,
  ) {
    const where = { id: parentId, userId };
    const select = { id: true };
    switch (parentType) {
      case 'PROPERTY':
        return this.prisma.property.findFirst({ where, select });
      case 'UNIT':
        return this.prisma.unit.findFirst({ where, select });
      case 'LEASE':
        return this.prisma.lease.findFirst({ where, select });
      case 'PAYMENT':
        return this.prisma.payment.findFirst({ where, select });
      case 'MAINTENANCE_REQUEST':
        return this.prisma.maintenanceRequest.findFirst({ where, select });
    }
  }

  private async assertParentOwned(
    userId: string,
    parentType: AttachmentParentType,
    parentId: string,
  ) {
    const parent = await this.findParent(userId, parentType, parentId);
    if (!parent) {
      throw new NotFoundException(PARENT_NOT_FOUND[parentType]);
    }
  }

  private async findOwned(userId: string, id: string) {
    const attachment = await this.prisma.attachment.findFirst({
      where: { id, userId },
    });
    if (!attachment) {
      throw new NotFoundException(ATTACHMENT_NOT_FOUND);
    }
    return attachment;
  }

  // Step 1 of an upload: checks the file, saves a PENDING row and returns a
  // URL the browser PUTs the file to.
  async presign(userId: string, dto: PresignAttachmentDto) {
    // Before the row is saved, so a missing bucket leaves nothing PENDING.
    this.storage.assertEnabled();
    const rule = ATTACHMENT_RULES[dto.kind];

    if (!rule.parentTypes.includes(dto.parentType)) {
      throw new BadRequestException(
        `A ${dto.kind} file can't be attached to a ${dto.parentType.toLowerCase()}.`,
      );
    }
    if (!rule.contentTypes.includes(dto.contentType)) {
      throw new BadRequestException(
        `Unsupported file type. Allowed: ${rule.contentTypes.join(', ')}.`,
      );
    }
    if (dto.sizeBytes > rule.maxBytes) {
      throw new PayloadTooLargeException(
        `The file is larger than ${rule.maxBytes / (1024 * 1024)} MB.`,
      );
    }

    await this.assertParentOwned(userId, dto.parentType, dto.parentId);

    const parentColumn = PARENT_COLUMN[dto.parentType];
    const existing = await this.prisma.attachment.count({
      where: { [parentColumn]: dto.parentId, status: AttachmentStatus.READY },
    });
    if (existing >= MAX_FILES_PER_PARENT) {
      throw new ConflictException(
        `You can attach up to ${MAX_FILES_PER_PARENT} files here.`,
      );
    }

    const id = randomUUID();
    const key = buildAttachmentKey({
      userId,
      kind: dto.kind,
      parentId: dto.parentId,
      attachmentId: id,
      fileName: dto.fileName,
    });

    const attachment = await this.prisma.attachment.create({
      data: {
        id,
        key,
        userId,
        kind: dto.kind,
        fileName: dto.fileName,
        contentType: dto.contentType,
        sizeBytes: dto.sizeBytes,
        caption: dto.caption,
        [parentColumn]: dto.parentId,
      },
    });

    const uploadUrl = await this.storage.presignPut(
      key,
      dto.contentType,
      dto.sizeBytes,
    );

    return {
      attachment: toAttachmentResponse(attachment),
      uploadUrl,
      expiresIn: UPLOAD_URL_TTL_SECONDS,
    };
  }

  // Step 2: the browser reports the PUT finished; the object must exist.
  async complete(userId: string, id: string) {
    const attachment = await this.findOwned(userId, id);

    if (attachment.status !== AttachmentStatus.READY) {
      const stored = await this.storage.head(attachment.key);
      if (!stored) {
        throw new BadRequestException('The upload has not finished.');
      }
    }

    const ready = await this.prisma.attachment.update({
      where: { id },
      data: { status: AttachmentStatus.READY },
    });
    return toAttachmentResponse(
      ready,
      await this.storage.presignGet(ready.key),
    );
  }

  async findAll(userId: string, query: ListAttachmentsQueryDto) {
    const attachments = await this.prisma.attachment.findMany({
      where: {
        userId,
        kind: query.kind,
        status: AttachmentStatus.READY,
        [PARENT_COLUMN[query.parentType]]: query.parentId,
      },
      orderBy: { createdAt: 'asc' },
    });

    return Promise.all(
      attachments.map(async (attachment) =>
        toAttachmentResponse(
          attachment,
          await this.storage.presignGet(attachment.key),
        ),
      ),
    );
  }

  async update(userId: string, id: string, dto: UpdateAttachmentDto) {
    await this.findOwned(userId, id);
    const updated = await this.prisma.attachment.update({
      where: { id },
      data: { caption: dto.caption },
    });
    return toAttachmentResponse(updated);
  }

  async remove(userId: string, id: string) {
    const attachment = await this.findOwned(userId, id);
    await this.prisma.attachment.delete({ where: { id } });
    await this.storage.deleteKeys([attachment.key]);
    return { id };
  }

  // Used before a property or unit is deleted: the database cascade removes
  // the rows, and the caller then removes these objects from R2.
  async findKeysForProperty(propertyId: string) {
    const attachments = await this.prisma.attachment.findMany({
      where: {
        OR: [
          { propertyId },
          { unit: { propertyId } },
          { maintenanceRequest: { unit: { propertyId } } },
        ],
      },
      select: { key: true },
    });
    return attachments.map((attachment) => attachment.key);
  }

  async findKeysForLease(leaseId: string) {
    const attachments = await this.prisma.attachment.findMany({
      where: { leaseId },
      select: { key: true },
    });
    return attachments.map((attachment) => attachment.key);
  }

  async findKeysForUnit(unitId: string) {
    const attachments = await this.prisma.attachment.findMany({
      where: { OR: [{ unitId }, { maintenanceRequest: { unitId } }] },
      select: { key: true },
    });
    return attachments.map((attachment) => attachment.key);
  }

  async findKeysForPayment(paymentId: string) {
    const attachments = await this.prisma.attachment.findMany({
      where: { paymentId },
      select: { key: true },
    });
    return attachments.map((attachment) => attachment.key);
  }

  async findKeysForMaintenanceRequest(maintenanceRequestId: string) {
    const attachments = await this.prisma.attachment.findMany({
      where: { maintenanceRequestId },
      select: { key: true },
    });
    return attachments.map((attachment) => attachment.key);
  }

  deleteObjects(keys: string[]) {
    return this.storage.deleteKeys(keys);
  }
}
