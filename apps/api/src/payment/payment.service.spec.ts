import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PaymentMethod, Prisma } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service';
import { AttachmentService } from '@/attachment/attachment.service';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';

const USER_ID = 'user-1';

const payment: CreatePaymentDto = {
  amount: 5000,
  paidOn: '2027-03-05',
  method: PaymentMethod.GCASH,
  reference: '1234 567 890',
};

describe('PaymentService', () => {
  let service: PaymentService;
  const tx = {
    $queryRaw: jest.fn(),
    charge: { findFirst: jest.fn() },
    payment: { aggregate: jest.fn(), create: jest.fn() },
  };
  const prisma = {
    payment: { findFirst: jest.fn(), findMany: jest.fn(), delete: jest.fn() },
    $transaction: jest.fn((run: (client: typeof tx) => unknown) => run(tx)),
  };
  const attachments = {
    findKeysForPayment: jest.fn(),
    deleteObjects: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: new Date('2027-03-10T02:00:00Z') });
    tx.charge.findFirst.mockResolvedValue({
      amountDue: new Prisma.Decimal('18000.00'),
    });
    tx.payment.aggregate.mockResolvedValue({
      _sum: { amount: new Prisma.Decimal('15000.00') },
    });
    tx.payment.create.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({
          id: 'payment-1',
          ...data,
          amount: new Prisma.Decimal(String(data.amount)),
        }),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        { provide: PrismaService, useValue: prisma },
        { provide: AttachmentService, useValue: attachments },
      ],
    }).compile();

    service = module.get<PaymentService>(PaymentService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should list the latest payments with who paid them', async () => {
    const tenant = { id: 'tenant-1', fullName: 'Maria Santos' };
    const unit = {
      id: 'unit-1',
      label: '12B',
      property: { id: 'property-1', name: 'Lafayette' },
    };
    prisma.payment.findMany.mockResolvedValue([
      {
        id: 'payment-1',
        amount: new Prisma.Decimal('18000.00'),
        paidOn: new Date('2027-03-05T00:00:00Z'),
        method: PaymentMethod.GCASH,
        charge: {
          id: 'charge-1',
          kind: 'RENT',
          description: null,
          periodYear: 2027,
          periodMonth: 3,
          lease: {
            id: 'lease-1',
            startDate: new Date('2027-01-01T00:00:00Z'),
            endDate: null,
            endedOn: null,
            tenant,
            unit,
          },
          stay: null,
        },
      },
    ]);

    const [recent] = await service.findRecent(USER_ID);

    expect(prisma.payment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: USER_ID },
        orderBy: [{ paidOn: 'desc' }, { createdAt: 'desc' }],
        take: 10,
      }),
    );
    expect(recent).toMatchObject({
      id: 'payment-1',
      amount: 18000,
      charge: {
        kind: 'RENT',
        booking: { kind: 'LEASE', id: 'lease-1', tenant, unit },
      },
    });
  });

  it('should lock the charge before reading what is paid', async () => {
    await service.create(USER_ID, 'charge-1', { ...payment, amount: 3000 });

    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.payment.aggregate.mock.invocationCallOrder[0],
    );
  });

  it('should record a payment up to the balance as a number', async () => {
    const result = await service.create(USER_ID, 'charge-1', {
      ...payment,
      amount: 3000,
    });

    expect(result.amount).toBe(3000);
  });

  it('should refuse more than the balance', async () => {
    await expect(
      service.create(USER_ID, 'charge-1', { ...payment, amount: 3000.01 }),
    ).rejects.toThrow("That's more than the ₱3,000.00 balance.");
    expect(tx.payment.create).not.toHaveBeenCalled();
  });

  it('should refuse a payment dated after today in Manila', async () => {
    await expect(
      service.create(USER_ID, 'charge-1', { ...payment, paidOn: '2027-03-11' }),
    ).rejects.toThrow(BadRequestException);
  });

  it("should return 404 for another user's charge", async () => {
    tx.charge.findFirst.mockResolvedValue(null);

    await expect(service.create(USER_ID, 'charge-1', payment)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('should delete the receipts from R2 after the payment', async () => {
    prisma.payment.findFirst.mockResolvedValue({ id: 'payment-1' });
    attachments.findKeysForPayment.mockResolvedValue(['users/user-1/a.jpg']);

    await service.remove(USER_ID, 'payment-1');

    expect(prisma.payment.delete).toHaveBeenCalledWith({
      where: { id: 'payment-1' },
    });
    expect(attachments.deleteObjects).toHaveBeenCalledWith([
      'users/user-1/a.jpg',
    ]);
  });
});
