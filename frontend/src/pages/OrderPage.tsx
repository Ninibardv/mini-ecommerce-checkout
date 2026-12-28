import { useEffect, useRef } from 'react';
import { useParams } from 'react-router';
import { isRejected, type Order, useOrder } from '../api/orders';
import { useProducts } from '../api/products';
import { countUnits } from '../cart/build-cart';
import { Button } from '../components/Button';
import { CancelOrder } from '../components/CancelOrder';
import { LinkButton } from '../components/LinkButton';
import { OrderLine } from '../components/OrderLine';
import { CartSkeleton } from '../components/Skeleton';
import { StatusMessage } from '../components/StatusMessage';
import { SummaryPanel } from '../components/SummaryPanel';
import { TextLink } from '../components/TextLink';
import { formatDate } from '../lib/date';
import { readOrderToken } from '../orders/order-storage';

export function OrderPage() {
  const { id = '' } = useParams();
  const token = readOrderToken(id);

  return (
    <>
      <title>Your order | Deskform</title>
      {token ? (
        <OrderLoader key={id} id={id} token={token} />
      ) : (
        <OrderUnavailable />
      )}
    </>
  );
}

function OrderUnavailable() {
  return (
    <StatusMessage
      title={<h1>This order cannot be opened</h1>}
      description="An order opens only in the browser that placed it."
      action={<LinkButton to="/">Browse products</LinkButton>}
    />
  );
}

interface OrderAccess {
  id: string;
  token: string;
}

function OrderLoader({ id, token }: OrderAccess) {
  const { data: order, error, isPending, refetch } = useOrder(id, token);

  if (order) {
    return <OrderDetails order={order} token={token} />;
  }
  if (isPending) {
    return <CartSkeleton label="Loading your order" />;
  }
  if (isRejected(error)) {
    return <OrderUnavailable />;
  }
  return (
    <StatusMessage
      role="alert"
      title={<h1>Your order could not be loaded</h1>}
      description="Check your connection, then try again."
      action={<Button onClick={() => void refetch()}>Try again</Button>}
    />
  );
}

interface OrderDetailsProps {
  order: Order;
  token: string;
}

function OrderDetails({ order, token }: OrderDetailsProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { data: products } = useProducts();
  const isCancelled = order.status === 'CANCELLED';

  // Announces the result of placing or cancelling the order.
  useEffect(() => {
    headingRef.current?.focus();
  }, [order.status]);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_26rem] xl:gap-8">
      <section className="min-w-0 rounded-3xl sm:border sm:border-line sm:p-8">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-3xl font-medium tracking-tight outline-none"
        >
          {isCancelled ? 'Order cancelled' : 'Order confirmed'}
        </h1>
        <p className="mt-2 text-muted">
          {isCancelled
            ? 'This order was cancelled and its products are back in stock.'
            : 'Thank you. Your products are reserved.'}
        </p>
        <dl className="my-6 grid gap-x-10 gap-y-4 border-y border-line py-5 text-sm sm:my-8 sm:grid-cols-[1fr_auto_auto]">
          <div>
            <dt className="text-muted">Order number</dt>
            <dd className="mt-1 font-medium break-all">{order.id}</dd>
          </div>
          <div>
            <dt className="text-muted">Placed</dt>
            <dd className="mt-1 font-medium">{formatDate(order.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-muted">Status</dt>
            <dd className="mt-1 font-medium">
              {isCancelled ? 'Cancelled' : 'Confirmed'}
            </dd>
          </div>
        </dl>
        <ul aria-label="Order items" className="space-y-4">
          {order.items.map((item) => (
            <OrderLine
              key={item.productId}
              product={products?.find(({ id }) => id === item.productId)}
              name={item.productName}
              quantity={item.quantity}
              price={{
                unitCents: item.unitPriceCents,
                lineTotalCents: item.lineTotalCents,
              }}
            />
          ))}
        </ul>
      </section>
      <SummaryPanel
        itemCount={countUnits(order.items)}
        subtotalCents={order.subtotalCents}
        totalCents={order.totalCents}
      >
        {!isCancelled && <CancelOrder orderId={order.id} token={token} />}
        <TextLink to="/">Continue shopping</TextLink>
        <p className="mt-2 text-center text-sm text-muted">
          Save this page's address to return to your order. It opens only in
          this browser.
        </p>
      </SummaryPanel>
    </div>
  );
}
