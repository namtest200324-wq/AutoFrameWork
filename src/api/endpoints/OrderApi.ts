/**
 * OrderApi: every /orders call in one place.
 * Same pattern as UserApi: status + schema checked inside, typed data out.
 */
import { z } from 'zod';
import type { ApiClient, ApiResponse } from '../ApiClient';
import { IdSchema, type Id } from './UserApi';

// -----------------------------------------------------------------------------
// Schemas & types
// -----------------------------------------------------------------------------

export const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'] as const;
export const OrderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof OrderStatusSchema>;

export const OrderItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
  unitPrice: z.number().nonnegative(),
});
export type OrderItem = z.infer<typeof OrderItemSchema>;

export const OrderSchema = z.object({
  id: IdSchema,
  userId: IdSchema,
  items: z.array(OrderItemSchema).min(1),
  status: OrderStatusSchema,
  total: z.number().nonnegative(),
  createdAt: z.string().optional(),
});
export type Order = z.infer<typeof OrderSchema>;

export const OrderListSchema = z.array(OrderSchema);

export interface CreateOrderPayload {
  userId: Id;
  items: OrderItem[];
  status?: OrderStatus;
}

export type ReplaceOrderPayload = Required<CreateOrderPayload>;

// -----------------------------------------------------------------------------
// Endpoint class
// -----------------------------------------------------------------------------

export class OrderApi {
  static readonly basePath = '/orders';

  constructor(private readonly client: ApiClient) {}

  private itemPath(id: Id): string {
    return `${OrderApi.basePath}/${encodeURIComponent(String(id))}`;
  }

  async create(payload: CreateOrderPayload): Promise<Order> {
    const response = await this.client.post(OrderApi.basePath, payload, {
      expectedStatus: [200, 201],
      schema: OrderSchema,
    });
    return response.body;
  }

  async getById(id: Id): Promise<Order> {
    const response = await this.client.get(this.itemPath(id), {
      expectedStatus: 200,
      schema: OrderSchema,
    });
    return response.body;
  }

  async listByUser(userId: Id): Promise<Order[]> {
    const response = await this.client.get(OrderApi.basePath, {
      params: { userId: String(userId) },
      expectedStatus: 200,
      schema: OrderListSchema,
    });
    return response.body;
  }

  async replace(id: Id, payload: ReplaceOrderPayload): Promise<Order> {
    const response = await this.client.put(this.itemPath(id), payload, {
      expectedStatus: 200,
      schema: OrderSchema,
    });
    return response.body;
  }

  async updateStatus(id: Id, status: OrderStatus): Promise<Order> {
    const response = await this.client.patch(
      this.itemPath(id),
      { status },
      { expectedStatus: 200, schema: OrderSchema },
    );
    return response.body;
  }

  async delete(id: Id): Promise<void> {
    await this.client.delete(this.itemPath(id), { expectedStatus: [200, 202, 204] });
  }

  async deleteIfExists(id: Id): Promise<void> {
    await this.client.delete(this.itemPath(id), { expectedStatus: [200, 202, 204, 404] });
  }

  /** Raw GET without assertions, for negative tests. */
  findById(id: Id): Promise<ApiResponse<unknown>> {
    return this.client.get(this.itemPath(id));
  }
}
