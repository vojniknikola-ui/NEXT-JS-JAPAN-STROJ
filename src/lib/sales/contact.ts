import { z } from 'zod';

export const topics = {
  order:'Narudžba', sourcing:'Posebna nabavka', quote:'Ponuda', stock:'Obavijest o zalihi',
};
export type Topic = keyof typeof topics;
export const credential = /sk-[a-z0-9_-]{8,}|bearer\s+|\b(?:lozinka|password|api[_ -]?key)\b/i;
export function extractContact(text:string, awaitingCode = false) {
  const email = text.match(/[^\s,;<>@]+@[^\s,;<>@]+\.[\p{L}]{2,}/u)?.[0];
  if (email) return email;
  const phone = text.match(/(?:^|[\s:,(])((?:\+|00|0)(?:[\s()./-]*\d){7,14})(?![\dA-Za-z/-])/);
  if (phone && (!awaitingCode || !/^\d+$/.test(text))) return phone[1];
  return text.match(/(?:telefon|broj telefona|kontakt|mobitel|pozovi|zovi|viber|whatsapp)\s*(?:je)?[: ]+(\d(?:[\s()./-]*\d){5,14})\b/i)?.[1];
}

const clean = (max:number) => z.string().trim().min(1).max(max).refine(v => !credential.test(v));
const qty = z.number().int().min(1).max(9999);
export const contactField = clean(150).refine(v => z.email().safeParse(v).success ||
  (/^\+?[\d ()/.-]+$/.test(v) && /^[0-9]{6,15}$/.test(v.replace(/\D/g,''))));
const turn = z.object({
  customer:clean(500), assistant:clean(900),
  products:z.array(clean(320)).max(3),
});
export type Transcript = z.infer<typeof turn>[];
const common = {
  contact:contactField,
  transcript:z.array(turn).min(1).max(24),
};
const id = z.number().int().positive().max(2147483647);
export const salesLead = z.discriminatedUnion('kind',[
  z.object({...common,kind:z.literal('order'),partId:id,quantity:qty,
    unitCents:z.number().int().positive().max(9999999999),code:clean(256),name:clean(512)}),
  z.object({...common,kind:z.literal('sourcing'),partId:id.optional(),quantity:qty,
    part:clean(300),machine:clean(180),notes:clean(350).optional()}),
  z.object({...common,kind:z.literal('quote'),partId:id.optional(),details:clean(600)}),
  z.object({...common,kind:z.literal('stock'),partId:id,details:clean(600)}),
]);
export type SalesLead = z.infer<typeof salesLead>;
