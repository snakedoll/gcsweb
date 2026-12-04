import { requestSellerApi, withOperationalStore } from './seller-api-client';
import type { OrdersResult, OrdersService, SalesOrder } from './orders-service';

export function createOrdersApiService(storeSlug?: string): OrdersService {
  return {
    listOrders(query) {
      const params = new URLSearchParams({
        date: query.date, channel: query.channel, q: query.search, page: String(query.page),
      });
      if (query.refundedOnly) params.set('refundedOnly', 'true');
      return requestSellerApi<OrdersResult>(withOperationalStore(`/orders?${params}`, storeSlug));
    },
    refundOrder(orderId, restoreStock) {
      const path = withOperationalStore(`/orders/${encodeURIComponent(orderId)}/refund`, storeSlug);
      return requestSellerApi<SalesOrder>(path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restoreStock }),
      });
    },
  };
}
