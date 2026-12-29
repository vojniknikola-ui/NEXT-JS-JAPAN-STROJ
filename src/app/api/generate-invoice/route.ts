import { NextRequest, NextResponse } from "next/server";
import type { CartItem } from "@/types";
import { ensureInvoiceColumns } from "@/lib/invoices/ensureInvoiceColumns";
import {
  generateProformaPdf,
  type InvoiceCompanyDetails,
} from "@/lib/invoices/generateProformaPdf";
import {
  formatCustomerContactSummary,
  isValidEmail,
} from "@/lib/invoices/contactDetails";
import { checkCart, CartError, samePrices } from "@/lib/checkout";
import { unitPrice } from "@/lib/pricing";
import { db, withRetry } from "@/db";
import { sql } from "drizzle-orm";
import { limiter } from "@/lib/sales/limits";

export const runtime = "nodejs";
const allowed = limiter(6);

type GenerateInvoicePayload = {
  cartItems?: unknown;
  cartTotal?: unknown;
  companyDetails?: Partial<InvoiceCompanyDetails> | null;
};

function normalizeText(value: unknown) {
  if (typeof value !== "string") return "";
  return value.trim();
}

function hasValidPhone(value: string) {
  const digits = value.replace(/\D+/g, "");
  return digits.length >= 6;
}

export async function POST(request: NextRequest) {
  if (!allowed(request)) {
    return NextResponse.json({ error: "Previše zahtjeva. Pokušajte ponovo za minutu." }, { status: 429 });
  }
  try {
    const payload = (await request.json().catch(() => ({}))) as GenerateInvoicePayload;

    const submitted = Array.isArray(payload.cartItems)
      ? (payload.cartItems as CartItem[])
      : [];
    const submittedTotal =
      typeof payload.cartTotal === "number"
        ? payload.cartTotal
        : Number(payload.cartTotal ?? 0);

    const normalizedCompanyDetails: InvoiceCompanyDetails = {
      companyName: normalizeText(payload.companyDetails?.companyName),
      idNumber: normalizeText(payload.companyDetails?.idNumber),
      pdvNumber: normalizeText(payload.companyDetails?.pdvNumber),
      name: normalizeText(payload.companyDetails?.name),
      phone: normalizeText(payload.companyDetails?.phone),
      email: normalizeText(payload.companyDetails?.email),
      address: normalizeText(payload.companyDetails?.address),
    };

    if (!submitted.length) {
      return NextResponse.json(
        { error: "Košarica je prazna. Dodajte artikle prije generisanja predračuna." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(submittedTotal) || submittedTotal <= 0) {
      return NextResponse.json(
        { error: "Ukupan iznos predračuna nije ispravan." },
        { status: 400 }
      );
    }
    if (!normalizedCompanyDetails.companyName) {
      return NextResponse.json(
        { error: "Naziv firme je obavezan." },
        { status: 400 }
      );
    }
    if (!normalizedCompanyDetails.idNumber) {
      return NextResponse.json(
        { error: "ID broj je obavezan." },
        { status: 400 }
      );
    }
    if (!normalizedCompanyDetails.pdvNumber) {
      return NextResponse.json(
        { error: "PDV broj je obavezan." },
        { status: 400 }
      );
    }
    if (!normalizedCompanyDetails.name) {
      return NextResponse.json(
        { error: "Ime i prezime kontakt osobe su obavezni." },
        { status: 400 }
      );
    }
    if (!normalizedCompanyDetails.address) {
      return NextResponse.json(
        { error: "Adresa firme je obavezna." },
        { status: 400 }
      );
    }

    const hasPhone = Boolean(normalizedCompanyDetails.phone);
    const hasEmail = Boolean(normalizedCompanyDetails.email);
    if (!hasPhone && !hasEmail) {
      return NextResponse.json(
        { error: "Unesite barem broj telefona ili email." },
        { status: 400 }
      );
    }
    if (hasPhone && !hasValidPhone(normalizedCompanyDetails.phone || "")) {
      return NextResponse.json(
        { error: "Broj telefona nije ispravan." },
        { status: 400 }
      );
    }
    if (hasEmail && !isValidEmail(normalizedCompanyDetails.email || "")) {
      return NextResponse.json(
        { error: "Email nije ispravan." },
        { status: 400 }
      );
    }

    const checked = await checkCart(submitted);
    if (!samePrices(submitted, checked.cartItems) || submittedTotal !== checked.cartTotal) {
      throw new CartError("Cijene su se promijenile. Osvježite košaricu i provjerite iznos.");
    }
    const cartTotal = checked.cartTotal;
    const cartItems = checked.cartItems.map(({part, quantity}) => ({
      quantity, quotedPriceWithVAT: unitPrice(part), part: { ...part, imageUrl: "", thumbUrl: undefined },
    }));
    const invoiceColumns = await ensureInvoiceColumns();
    if (!invoiceColumns.hasTable) throw new Error("Invoice storage unavailable");

    // Reserve the existing serial ID once. Concurrent requests cannot receive the same number.
    const allocation = await withRetry(() => db.execute(sql`
      select nextval(pg_get_serial_sequence('invoices', 'id')) as id
    `), 2, 150);
    const id = Number(allocation.rows[0]?.id);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error("Invalid invoice sequence");
    const invoiceNumber = `PR-${new Date().getFullYear()}-${String(id).padStart(5, "0")}`;
    const issuedAt = new Date();
    const pdfBuffer = await generateProformaPdf({
      invoiceNumber,
      cartItems,
      cartTotal,
      companyDetails: normalizedCompanyDetails,
      issuedAt,
    });

    const values = {
      id, invoiceNumber,
      customerName: normalizedCompanyDetails.companyName,
      customerId: normalizedCompanyDetails.idNumber,
      customerPdv: normalizedCompanyDetails.pdvNumber,
      customerContact: formatCustomerContactSummary(normalizedCompanyDetails),
      customerAddress: normalizedCompanyDetails.address,
      cartData: JSON.stringify(cartItems),
      totalAmount: cartTotal.toFixed(2),
      createdAt: issuedAt,
      updatedAt: issuedAt,
    };
    // Retry the exact same write on a temporary failure, including a lost response.
    await withRetry(async () => {
      const saved = await db.execute(sql`
        INSERT INTO invoices (id, invoice_number, customer_name, customer_id, customer_pdv,
          customer_contact, customer_address, cart_data, total_amount, created_at, updated_at)
        VALUES (${id}, ${invoiceNumber}, ${values.customerName}, ${values.customerId},
          ${values.customerPdv}, ${values.customerContact}, ${values.customerAddress},
          ${values.cartData}, ${values.totalAmount}, ${issuedAt.toISOString()}, ${issuedAt.toISOString()})
        ON CONFLICT (id) DO NOTHING RETURNING id`);
      if (!saved.rows.length) {
        const found = await db.execute(sql`select id from invoices where id = ${id}
          and invoice_number = ${invoiceNumber} and cart_data = ${values.cartData}
          and customer_name = ${values.customerName} and customer_contact = ${values.customerContact}
          and customer_id = ${values.customerId} and customer_pdv = ${values.customerPdv}
          and customer_address = ${values.customerAddress}`);
        if (!found.rows.length) throw new Error("Invoice write not confirmed");
      }
    }, 3, 150);

    return new NextResponse(Buffer.from(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="predracun-${invoiceNumber}.pdf"`,
        "X-Invoice-Number": invoiceNumber,
        "X-DB-Saved": "true",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof CartError) return NextResponse.json({ error: error.message }, { status: 409 });
    return NextResponse.json(
      { error: "Spremanje predračuna nije potvrđeno. Podaci su ostali u obrascu. Pokušajte ponovo." },
      { status: 503 }
    );
  }
}
