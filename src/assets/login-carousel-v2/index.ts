import legal1 from "./legal-1";
import legal2 from "./legal-2";
import legal3 from "./legal-3";
import legal4 from "./legal-4";
import legal5 from "./legal-5";
import legal6 from "./legal-6";
import legal7 from "./legal-7";

import bank1 from "./bank-1";
import bank2 from "./bank-2";
import bank3 from "./bank-3";
import bank4 from "./bank-4";
import bank5 from "./bank-5";
import bank6 from "./bank-6";
import bank7 from "./bank-7";

import health1 from "./health-1";
import health2 from "./health-2";
import health3 from "./health-3";
import health4 from "./health-4";
import health5 from "./health-5";
import health6 from "./health-6";
import health7 from "./health-7";
import health8 from "./health-8";
import health9 from "./health-9";
import health10 from "./health-10";

import delivery1 from "./delivery-1";
import delivery2 from "./delivery-2";
import delivery3 from "./delivery-3";
import delivery4 from "./delivery-4";
import delivery5 from "./delivery-5";
import delivery6 from "./delivery-6";
import delivery7 from "./delivery-7";
import delivery8 from "./delivery-8";
import delivery9 from "./delivery-9";
import delivery10 from "./delivery-10";
import delivery11 from "./delivery-11";
import delivery12 from "./delivery-12";

const asAvifDataUrl = (chunks: readonly string[]) =>
  `data:image/avif;base64,${chunks.join("")}`;

export const loginHeroLegal = asAvifDataUrl([
  legal1,
  legal2,
  legal3,
  legal4,
  legal5,
  legal6,
  legal7,
]);

export const loginHeroBank = asAvifDataUrl([
  bank1,
  bank2,
  bank3,
  bank4,
  bank5,
  bank6,
  bank7,
]);

export const loginHeroHealthcare = asAvifDataUrl([
  health1,
  health2,
  health3,
  health4,
  health5,
  health6,
  health7,
  health8,
  health9,
  health10,
]);

export const loginHeroDelivery = asAvifDataUrl([
  delivery1,
  delivery2,
  delivery3,
  delivery4,
  delivery5,
  delivery6,
  delivery7,
  delivery8,
  delivery9,
  delivery10,
  delivery11,
  delivery12,
]);
