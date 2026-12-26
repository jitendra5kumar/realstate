import { site } from "@/data/site";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: site.currency, maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-US", { style: "currency", currency: site.currency, notation: "compact", maximumFractionDigits: 2 });
const num = new Intl.NumberFormat("en-US");

export const formatPrice = (v: number) => money.format(v);
export const formatPriceShort = (v: number) => compact.format(v);
export const formatArea = (v: number) => `${num.format(v)} m²`;
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
