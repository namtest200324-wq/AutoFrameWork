/**
 * SauceDemo test data, straight from the test cases (TC01-TC05).
 *
 * SauceDemo is a public demo site and these are its published demo
 * accounts, so they live here as fixed data. Keep real credentials in .env.
 */

export interface SauceUser {
  username: string;
  password: string;
}

export interface SauceProduct {
  name: string;
  /** Price as shown on the site, without the $ sign. */
  price: number;
  /** Suffix of the button ids: add-to-cart-<slug> / remove-<slug>. */
  slug: string;
}

export interface CheckoutInfo {
  firstName: string;
  lastName: string;
  postalCode: string;
}

const DEMO_PASSWORD = 'secret_sauce';

export const users = {
  standard: { username: 'standard_user', password: DEMO_PASSWORD },
  lockedOut: { username: 'locked_out_user', password: DEMO_PASSWORD },
  /** Real username, wrong password (TC07). */
  wrongPassword: { username: 'standard_user', password: 'wrong_password123' },
} as const satisfies Record<string, SauceUser>;

export const products = {
  backpack: { name: 'Sauce Labs Backpack', price: 29.99, slug: 'sauce-labs-backpack' },
  bikeLight: { name: 'Sauce Labs Bike Light', price: 9.99, slug: 'sauce-labs-bike-light' },
  boltTShirt: { name: 'Sauce Labs Bolt T-Shirt', price: 15.99, slug: 'sauce-labs-bolt-t-shirt' },
  fleeceJacket: {
    name: 'Sauce Labs Fleece Jacket',
    price: 49.99,
    slug: 'sauce-labs-fleece-jacket',
  },
  onesie: { name: 'Sauce Labs Onesie', price: 7.99, slug: 'sauce-labs-onesie' },
  redTShirt: {
    name: 'Test.allTheThings() T-Shirt (Red)',
    price: 15.99,
    slug: 'test.allthethings()-t-shirt-(red)',
  },
} as const satisfies Record<string, SauceProduct>;

/** Number of products on the inventory page. */
export const INVENTORY_SIZE = Object.keys(products).length;

export const checkoutInfo: CheckoutInfo = {
  firstName: 'Nam',
  lastName: 'Nguyen',
  postalCode: '84096',
};

/** Expected order after "Price (low to high)" (TC04). */
export const priceLowToHighOrder: readonly SauceProduct[] = [
  products.onesie,
  products.bikeLight,
  products.boltTShirt,
  products.redTShirt,
  products.backpack,
  products.fleeceJacket,
];

export const messages = {
  lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
  // The site shows this WITHOUT a trailing full stop (TC07 spec has one: typo).
  wrongCredentials: 'Epic sadface: Username and password do not match any user in this service',
  usernameRequired: 'Epic sadface: Username is required',
  passwordRequired: 'Epic sadface: Password is required',
  inventoryRequiresLogin:
    "Epic sadface: You can only access '/inventory.html' when you are logged in.",
  firstNameRequired: 'Error: First Name is required',
  orderCompleteHeader: 'Thank you for your order!',
  orderCompleteText: 'Your order has been dispatched',
  paymentInfo: 'SauceCard #31337',
  shippingInfo: 'Free Pony Express Delivery!',
} as const;

/** SauceDemo charges 8% tax, rounded to cents. */
export const TAX_RATE = 0.08;
