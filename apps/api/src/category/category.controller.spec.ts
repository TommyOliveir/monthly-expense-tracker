import { ExecutionContext, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { JwtAuthGuard } from '@/auth/guards/jwt-auth.guard';
import { IAuthenticatedRequest } from '@/auth/types/user';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';

const USER_ID = 'user-1';

describe('CategoryController', () => {
  let app: INestApplication<App>;
  const categoryService = { remove: jest.fn() };

  beforeEach(async () => {
    jest.resetAllMocks();
    categoryService.remove.mockResolvedValue({ id: 'category-1' });

    const moduleRef = await Test.createTestingModule({
      controllers: [CategoryController],
      providers: [{ provide: CategoryService, useValue: categoryService }],
    })
      // Signs every request in as USER_ID instead of checking a token.
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: ExecutionContext) => {
          const req = context
            .switchToHttp()
            .getRequest<IAuthenticatedRequest>();
          req.user = { id: USER_ID, email: 'juan@example.com' };
          return true;
        },
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('should delete a category at DELETE /category/:id', async () => {
    await request(app.getHttpServer())
      .delete('/category/category-1')
      .expect(200);

    expect(categoryService.remove).toHaveBeenCalledWith(USER_ID, 'category-1');
  });

  it('should still accept the old DELETE /category/delete/:id path', async () => {
    await request(app.getHttpServer())
      .delete('/category/delete/category-1')
      .expect(200);

    expect(categoryService.remove).toHaveBeenCalledWith(USER_ID, 'category-1');
  });
});
