import { expect, test } from "@playwright/test";
import { toDarnaOrder } from "../convex/darnaOrders";

// Pure-function test of the order body sent to Electro Darna (no browser, no network).
const order = {
  _creationTime: 1798250000000.25,
  number: "EL261226-AB12",
  fullName: "Client Test",
  phone: "0600000000",
  city: "Fès",
  address: "1 rue de test",
  subtotal: 408990,
  shippingFee: 4000,
  total: 412990,
  items: [
    { name: "Réfrigérateur", sku: "REF-1", unitPrice: 199000, quantity: 2, lineTotal: 398000 },
    { name: "Bouilloire", sku: "BOU-1", unitPrice: 10990, quantity: 1, lineTotal: 10990 },
  ],
};

test("an order is mapped to Electro Darna's format, in MAD", () => {
  expect(toDarnaOrder(order)).toStrictEqual({
    number: "EL261226-AB12",
    createdAt: 1798250000000,
    customer: { name: "Client Test", phone: "0600000000", city: "Fès", address: "1 rue de test" },
    items: [
      { name: "Réfrigérateur", sku: "REF-1", quantity: 2, unitPrice: 1990, lineTotal: 3980 },
      { name: "Bouilloire", sku: "BOU-1", quantity: 1, unitPrice: 109.9, lineTotal: 109.9 },
    ],
    subtotal: 4089.9,
    discount: 0,
    deliveryFee: 40,
    total: 4129.9,
    paymentMethod: "cod",
  });
});

test("email and customer note are sent only when the order has them", () => {
  const { customer } = toDarnaOrder({ ...order, email: "client@example.com", customerNote: "Appeler avant" });
  expect(customer).toMatchObject({ email: "client@example.com", note: "Appeler avant" });
});
